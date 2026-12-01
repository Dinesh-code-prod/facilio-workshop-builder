/* Jira work through Otto (user, 1 Dec 2026; plan docs/plans/OTTO-JIRA-NUDGES-PLAN-2026-12-01.md; tests tests/jira_hook.mjs). The Studio never calls Jira (no API token):
   a Jira admin adds ONE system webhook that sends issue events to the app's webhook address (work.json "webhooks": jira, signed with the plain secret jira-webhook).
   Each event is stored as a read-only record of kind "jira" in the Studio project whose "Jira project key" matches; a newly assigned issue is told to its assignee once
   (Otto and the bell, through notify()), and the daily sweep tells each team member which of their Jira issues are due within 3 days or overdue.
   People are matched to team members by the project's own table (Jira account to e-mail), else by the e-mail Jira sends, else by the exact display name. Nobody outside the project team is told.
   The rules (parse, personFor, assignNotice, dueFor) are pure and exported; installJira() adds the routes and returns dueNotices() for the sweep. */
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const cut = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const lc = s => String(s || '').trim().toLowerCase();
export const KEY_RE = /^[A-Z][A-Z0-9_]{1,19}$/;   // a Jira project key
const ISSUE_RE = /^[A-Z][A-Z0-9_]{1,19}-\d{1,9}$/;
const DONE_CAT = 'done';
const addDays = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

/** one Jira webhook body -> { event, deleted, rec } or null when it is not an issue event. rec is the stored record (its fields match the other record kinds: title, status, due, owner). */
export function parse(body) {
  const b = body || {}; const i = b.issue || {}; const f = i.fields || {}; const key = cut(i.key, 40).toUpperCase();
  if (!ISSUE_RE.test(key) || !/^jira:issue_(created|updated|deleted)$/.test(String(b.webhookEvent || ''))) return null;
  let site = ''; try { site = new URL(String(i.self || '')).origin; } catch (e) { /* no link then */ }
  const a = f.assignee || null; const st = f.status || {};
  const rec = { key, project: key.split('-')[0], title: cut(f.summary, 200) || key, type: cut(f.issuetype && f.issuetype.name, 40), status: cut(st.name, 40) || 'Open',
    done: lc(st.statusCategory && st.statusCategory.key) === DONE_CAT, priority: cut(f.priority && f.priority.name, 30), due: DAY.test(f.duedate || '') ? f.duedate : '',
    assigneeId: cut(a && a.accountId, 80), assignee: cut(a && a.displayName, 80), assigneeEmail: lc(a && a.emailAddress).slice(0, 120),
    url: /^https:\/\/[a-z0-9.-]+$/i.test(site) ? site + '/browse/' + key : '', updated: cut(f.updated || (b.timestamp ? new Date(Number(b.timestamp)).toISOString() : ''), 40) };
  return { event: b.webhookEvent.slice(11), deleted: b.webhookEvent === 'jira:issue_deleted', rec };
}
/** the team member a Jira assignee is: the project's own table first, then the e-mail Jira sent, then one exact display-name match; null when unsure */
export function personFor(rec, members, map) {
  const team = (members || []).filter(m => m && m.email && m.role !== 'customer'); const has = e => team.some(m => lc(m.email) === lc(e));
  const fromMap = rec.assigneeId && map && map[rec.assigneeId]; if (fromMap && has(fromMap)) return lc(fromMap);
  if (rec.assigneeEmail && has(rec.assigneeEmail)) return rec.assigneeEmail;
  const byName = rec.assignee ? team.filter(m => lc(m.name) === lc(rec.assignee)) : []; return byName.length === 1 ? lc(byName[0].email) : null;
}
/** should the new assignee be told? Only when the issue is open, has a matched team member, and that person was not its assignee before */
export function assignNotice(prev, rec, owner) {
  if (!rec || rec.done || !owner || !rec.assigneeId) return false;
  return !prev || prev.assigneeId !== rec.assigneeId;
}
/** a person's open Jira issues due within `days` days or overdue, oldest first */
export function dueFor(recs, email, today, days = 3) {
  const end = addDays(today, days); return (recs || []).filter(r => r && !r.done && r.owner === lc(email) && DAY.test(r.due || '') && r.due <= end).sort((a, b) => a.due.localeCompare(b.due) || a.key.localeCompare(b.key));
}
/** the line a Jira issue gets in a notice */
export const lineOf = (r, today) => r.key + ' · ' + r.title + (r.due ? (r.due < today ? ' · overdue since ' + r.due : ' · due ' + r.due) : '');

export function installJira(d) {
  const { route, ok, HttpError, me, projectAccess, dbGet, dbPut, dbDel, save, itemsOf, withLock, audit, notify, webhook } = d;
  const META = (h, at) => ({ v: ((h && h.v) || 0) + 1, cb: (h && h.cb) || 'jira', cs: 'team', ub: 'jira', us: 'team', ca: (h && h.ca) || at, ua: at });
  const cfgOf = async pid => (((await dbGet('jiracfg', pid)) || {}).value || {});
  const projectOf = async pid => (((await dbGet('projects', pid)) || {}).value || null);

  // the webhook: only a verified delivery of the "jira" hook reaches this route (handler() maps webhook calls here; a person calling the address gets 404)
  route('POST', '/api/hooks/jira', async b => {
    const w = webhook(); if (!w || w.name !== 'jira' || w.verified === false) throw new HttpError(404, 'Not found');
    const x = parse(b); if (!x) return ok({ ignored: 'not an issue event' });
    const link = (await dbGet('jirakey', x.rec.project)) || null; const pid = link && link.value && link.value.pid; if (!pid) return ok({ ignored: 'no Studio project for ' + x.rec.project });
    const p = await projectOf(pid); if (!p || p.archived) return ok({ ignored: 'project closed' });
    const col = 'it.' + pid + '.jira', key = x.rec.key, at = new Date().toISOString();
    return withLock(col + '.' + key, async () => {
      const had = await dbGet(col, key); const prev = had && had.value ? had.value.d : null;
      if (x.deleted) { if (had) await dbDel(col, key); return ok({ removed: key }); }
      if (prev && prev.updated && x.rec.updated && prev.updated > x.rec.updated) return ok({ ignored: 'older than the stored update' });   // webhooks can arrive out of order
      const cfg = await cfgOf(pid); const owner = personFor(x.rec, p.members, cfg.map); const rec = Object.assign({}, x.rec, { owner: owner || '' });
      await save(col, 'ip.' + pid + '.jira', key, META(had && had.value, at), rec, had && had.value && had.value.z);
      let told = 0;
      if (assignNotice(prev, rec, owner)) told = await notify({ type: 'jira_assigned', project: p, to: [owner], actor: '', title: key + ' · ' + rec.title, text: 'Assigned to you in Jira.', detail: rec.due ? 'Due ' + rec.due : '',
        facts: [{ title: 'Status', value: rec.status }].concat(rec.due ? [{ title: 'Due', value: rec.due }] : [], rec.priority ? [{ title: 'Priority', value: rec.priority }] : []),
        buttons: rec.url ? [{ title: 'Open in Jira', url: rec.url }] : [], view: 'settings', key: 'ja|' + pid + '|' + key + '|' + rec.assigneeId, ref: { kind: 'jira', id: key } }).catch(() => 0);
      return ok({ saved: key, owner: owner || null, told });
    });
  });

  // Project Settings > Jira: the project key and who is who (team only; owners and editors change it)
  route('GET', '/api/projects/:id/jira', async (b, P) => {
    const s = await me(); const { role } = await projectAccess(s, P.id, 'read'); if (role === 'customer') throw new HttpError(403, 'Team only');
    const cfg = await cfgOf(P.id); const recs = (await itemsOf(P.id, 'jira').catch(() => [])).map(r => r.data || {}); const today = new Date().toISOString().slice(0, 10);
    const people = {}; recs.forEach(r => { if (r.assigneeId && !people[r.assigneeId]) people[r.assigneeId] = { accountId: r.assigneeId, name: r.assignee, email: r.owner || '' }; });
    return ok({ key: cfg.key || '', map: cfg.map || {}, people: Object.values(people), issues: recs.length, open: recs.filter(r => !r.done).length, overdue: recs.filter(r => !r.done && r.due && r.due < today).length, last: recs.map(r => r.updated).sort().pop() || '' });
  });
  route('PUT', '/api/projects/:id/jira', async (b, P) => {
    const s = await me(); const { role } = await projectAccess(s, P.id, 'edit'); if (role === 'customer') throw new HttpError(403, 'Team only');
    const key = cut(b.key, 20).toUpperCase(); if (key && !KEY_RE.test(key)) throw new HttpError(400, 'A Jira project key is 2 to 20 capital letters, digits or _ and starts with a letter, for example ALM.');
    const p = await projectOf(P.id); const team = new Set((p && p.members || []).filter(m => m.role !== 'customer' && m.email).map(m => lc(m.email)));
    const map = {}; for (const [id, e] of Object.entries(b.map && typeof b.map === 'object' ? b.map : {}).slice(0, 200)) { const em = lc(e); if (!em) continue; if (!team.has(em)) throw new HttpError(400, em + ' is not on this project team.'); map[cut(id, 80)] = em; }
    return withLock('jiracfg.' + P.id, async () => {
      const old = await cfgOf(P.id);
      if (key && key !== old.key) { const taken = await dbGet('jirakey', key); if (taken && taken.value && taken.value.pid && taken.value.pid !== P.id) throw new HttpError(409, 'Jira project ' + key + ' is already linked to another Studio project.'); }
      if (old.key && old.key !== key) await dbDel('jirakey', old.key).catch(() => { });
      if (key) await dbPut('jirakey', key, { pid: P.id });
      await dbPut('jiracfg', P.id, { key, map, by: s.email, at: new Date().toISOString() }); await audit(P.id, s.id, 'jira-settings', key || 'unlinked');
      return ok({ key, map });
    });
  });

  /** the daily sweep: each team member hears once a day which of their Jira issues are due within 3 days or overdue */
  async function dueNotices(ps, today) {
    let n = 0;
    for (const p of ps || []) {
      if (p.archived) continue; const cfg = await cfgOf(p.id).catch(() => ({})); if (!cfg.key) continue;
      const recs = (await itemsOf(p.id, 'jira').catch(() => [])).map(r => r.data || {});
      for (const m of (p.members || []).filter(x => x.role !== 'customer' && x.email)) {
        const l = dueFor(recs, m.email, today); if (!l.length) continue; const late = l.filter(r => r.due < today).length;
        n += await notify({ type: 'jira_due', project: p, to: [lc(m.email)], actor: '', title: l.length + ' Jira issue' + (l.length === 1 ? '' : 's') + (late ? ' (' + late + ' overdue)' : '') + ' · ' + p.name, text: late ? 'Some of your Jira work is past its due date.' : 'Your Jira work due in the next 3 days.',
          sections: [{ head: 'Your Jira issues', items: l.slice(0, 8).map(r => lineOf(r, today)), total: l.length }], buttons: l[0].url ? [{ title: 'Open ' + l[0].key + ' in Jira', url: l[0].url }] : [], view: 'settings', key: 'jd|' + p.id + '|' + lc(m.email) + '|' + today }).catch(() => 0);
      }
    }
    return n;
  }
  return { dueNotices };
}
