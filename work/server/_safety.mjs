/* Data safety (user, 30 Nov 2026: "what if someone imports a new task sheet and tells Claude to replace all the tasks, or a new person wipes the BRD and imports his own?").
   1. Recycle bin: deleting a record moves it to the project's bin (collection bin.<project>) with who and when; an owner restores it; kept 30 days.
   2. Document history: before a project document is saved, the version it replaces is kept (collection dh.<project>) when the last kept copy is over 30 minutes old
      or the save removes a lot; the last 30 per document are kept; an owner restores any of them (a restore is itself undoable).
   3. Brake: someone who is not an owner may delete at most 10 records in 10 minutes and may not save a document that drops a quarter or more of an important list
      (requirements, BRD and solution documents, flows, forms, notifications, plan rows); the owners are told. An owner may (a copy is kept first).
   Pure parts (listSizes, shrinks, deleteWindow, titleOf) are tested in tests/data_safety.mjs; installSafety(d) adds the routes. */
export const BIN_DAYS = 30, KEEP_VERSIONS = 30, SNAP_MINUTES = 30, DELETE_LIMIT = 10, DELETE_WINDOW_MIN = 10, SHRINK_SHARE = 0.25, SHRINK_MIN = 8, SNAP_MAX_CHARS = 8e6;
// the lists a non-owner may not cut by a quarter or more in one save: section -> paths (a{} counts the keys of an object)
export const GUARDED = { workshop: ['requirements', 'useCases', 'notifications', 'flows{}', 'formOps{}', 'fieldOps{}', 'crossLinks{}'], brddoc: ['list'], soldocs: ['list'], plan_struct: ['rows'], solutions: ['areas', 'items'], planner: ['scope'] };
const arr = v => (Array.isArray(v) ? v : []);

/** sizes of the guarded lists of one document section: { path: count }; paths that are not there are left out */
export function listSizes(section, data) {
  const out = {}; const d = data && typeof data === 'object' ? data : {};
  for (const p of GUARDED[section] || []) { const obj = p.endsWith('{}'); const k = obj ? p.slice(0, -2) : p; const v = d[k];
    if (obj && v && typeof v === 'object' && !Array.isArray(v)) out[p] = Object.keys(v).length; else if (!obj && Array.isArray(v)) out[p] = v.length; }
  return out;
}
/** the guarded lists that would lose a quarter or more (from at least SHRINK_MIN items): [{ path, from, to }] */
export function shrinks(before, after) {
  return Object.entries(before || {}).filter(([p, n]) => n >= SHRINK_MIN && (after[p] === undefined ? 0 : after[p]) <= n * (1 - SHRINK_SHARE)).map(([path, from]) => ({ path, from, to: after[path] === undefined ? 0 : after[path] }));
}
/** deletes inside the window: { recent: [times kept], allowed } */
export function deleteWindow(times, nowMs) { const recent = arr(times).filter(t => nowMs - t < DELETE_WINDOW_MIN * 60000); return { recent, allowed: recent.length < DELETE_LIMIT }; }
/** a few words that name a deleted record in the bin list */
export function titleOf(kind, data) { const d = data && typeof data === 'object' ? data : {}; const t = d.title || d.name || d.text || d.subject || d.label || ''; return String(t).replace(/\s+/g, ' ').trim().slice(0, 140) || kind; }
const LABEL = { requirements: 'requirements', useCases: 'use cases', notifications: 'notifications', 'flows{}': 'state flows', 'formOps{}': 'forms', 'fieldOps{}': 'modules with field changes', 'crossLinks{}': 'cross-module links', list: 'documents', rows: 'plan rows', areas: 'solution areas', items: 'solution items', scope: 'scope items' };
export const shrinkWords = list => list.map(x => (x.from - x.to) + ' of ' + x.from + ' ' + (LABEL[x.path] || x.path)).join(', ');

export function installSafety(d) {
  const { route, ok, HttpError, me, projectAccess, dbGet, dbPut, dbDel, dbList, save, unpack, audit, notify, viaApp, now, hashOf } = d;
  const ownersOf = p => arr(p.members).filter(m => m.role === 'owner').map(m => m.email).filter(Boolean);
  const tell = async (project, s, title, text, key) => { try { await notify({ type: 'data_guard', project, to: ownersOf(project), actor: s.email, title, text, intro: [text], view: 'settings', key }); } catch (e) { /* telling the owners never blocks the answer */ } };

  // ---------- 1. recycle bin ----------
  /** before a record is deleted: keep it in the bin (its full data, who, when) */
  async function toBin(s, pid, kind, id, data) {
    const at = now(), key = kind + '.' + id + '.' + Date.parse(at);
    await save('bin.' + pid, 'bnp.' + pid, key, { kind, id, title: titleOf(kind, data), by: s.email, byName: s.name || s.email, at }, data);
  }
  /** a non-owner deleting fast: refused past DELETE_LIMIT in DELETE_WINDOW_MIN minutes; the owners are told once an hour */
  async function deleteGuard(s, project, role) {
    if (role === 'owner') return; const k = hashOf(project.id + '|' + s.email); const r = await dbGet('drate', k).catch(() => null); const w = deleteWindow(r && r.value && r.value.t, Date.now());
    if (!w.allowed) { await tell(project, s, (s.name || s.email) + ' tried to delete more than ' + DELETE_LIMIT + ' records in ' + DELETE_WINDOW_MIN + ' minutes', 'The Studio stopped it: only a project owner can delete that much at once. What was already deleted is in the Recycle bin (Project Settings › Recovery).', 'dg-del-' + k + '-' + now().slice(0, 13));
      throw new HttpError(429, 'You have deleted ' + DELETE_LIMIT + ' records in the last ' + DELETE_WINDOW_MIN + ' minutes. Deleting more at once needs a project owner; the owners have been told. Everything deleted is in the Recycle bin.'); }
    await dbPut('drate', k, { t: w.recent.concat(Date.now()) }).catch(() => { });
  }
  async function binList(pid) {
    const cut = Date.now() - BIN_DAYS * 864e5; const rows = (await dbList('bin.' + pid)).map(r => Object.assign({ key: r.key }, r.value));
    for (const r of rows.filter(x => Date.parse(x.at) < cut)) { await dbDel('bin.' + pid, r.key).catch(() => { }); for (let i = 0; i < (r.z || 0); i++) await dbDel('bnp.' + pid, r.key + '.' + i).catch(() => { }); }   // older than 30 days: gone
    return rows.filter(x => Date.parse(x.at) >= cut).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  }
  route('GET', '/api/projects/:id/bin', async (b, P) => { const s = await me(); const { role } = await projectAccess(s, P.id, 'read'); if (role === 'customer') throw new HttpError(403, 'The Recycle bin is for the project team');
    return ok({ days: BIN_DAYS, items: (await binList(P.id)).map(x => ({ key: x.key, kind: x.kind, id: x.id, title: x.title, by: x.byName || x.by, at: x.at })), canRestore: role === 'owner' }); });
  route('POST', '/api/projects/:id/bin/:key/restore', async (b, P) => {
    const s = await me(); await projectAccess(s, P.id, 'owner'); const r = await dbGet('bin.' + P.id, P.key); if (!r || !r.value) throw new HttpError(404, 'That record is no longer in the Recycle bin');
    const h = r.value; if (await dbGet('it.' + P.id + '.' + h.kind, h.id)) throw new HttpError(409, 'A record with the same id exists again, so this one cannot be put back over it.');
    const data = await unpack('bnp.' + P.id, P.key, h); await viaApp('PUT', '/api/projects/' + P.id + '/items/' + h.kind + '/' + h.id, '', { data });
    await dbDel('bin.' + P.id, P.key); for (let i = 0; i < (h.z || 0); i++) await dbDel('bnp.' + P.id, P.key + '.' + i).catch(() => { });
    await audit(P.id, s.id, h.kind + '-restored', h.id); return ok({ restored: { kind: h.kind, id: h.id, title: h.title } });
  });

  // ---------- 2. document history ----------
  /** called before a document is saved (every write, the page's and the server's own): keep the version being replaced when it is due */
  async function beforeDocSave(s, pid, section, cur, nextSizes, nextChars, force) {
    if (!cur) return; const ix = ((await dbGet('dhi.' + pid, section).catch(() => null)) || {}).value || { vs: [] };
    const last = arr(ix.vs)[0]; const old = !last || Date.now() - Date.parse(last.keptAt || last.at) > SNAP_MINUTES * 60000;
    const big = shrinks(cur.ls || {}, nextSizes).length > 0 || (cur.n && nextChars < cur.n * 0.7);
    if (!old && !big && !force) return; if (last && last.v === cur.v) return;   // this version is kept already
    const data = await unpack('dp.' + pid, section, cur); const text = JSON.stringify(data); if (text.length > SNAP_MAX_CHARS) return;
    const why = force ? 'before a restore' : big ? 'before a large removal' : 'every 30 minutes', key = section + '.' + cur.v;
    await save('dh.' + pid, 'dhp.' + pid, key, { v: cur.v, by: cur.by, at: cur.at, keptAt: now(), why }, data);
    const vs = [{ v: cur.v, at: cur.at, by: cur.by, keptAt: now(), why, chars: text.length }].concat(arr(ix.vs).filter(x => x.v !== cur.v));
    for (const x of vs.slice(KEEP_VERSIONS)) { const k2 = section + '.' + x.v; const h = await dbGet('dh.' + pid, k2).catch(() => null); await dbDel('dh.' + pid, k2).catch(() => { }); for (let i = 0; i < ((h && h.value && h.value.z) || 0); i++) await dbDel('dhp.' + pid, k2 + '.' + i).catch(() => { }); }
    await dbPut('dhi.' + pid, section, { vs: vs.slice(0, KEEP_VERSIONS) });
  }
  /** the brake on a document save by someone who is not an owner */
  async function docGuard(s, project, role, section, cur, nextSizes) {
    if (role === 'owner' || !cur) return; const cutList = shrinks(cur.ls || {}, nextSizes); if (!cutList.length) return; const what = shrinkWords(cutList);
    await tell(project, s, (s.name || s.email) + ' tried to remove ' + what, 'The Studio stopped this save of "' + section + '": removing that much at once needs a project owner. Nothing was changed.', 'dg-doc-' + hashOf(project.id + '|' + section + '|' + s.email) + '-' + now().slice(0, 13));
    throw new HttpError(403, 'This save would remove ' + what + '. Removing that much at once needs a project owner; nothing was changed and the owners have been told.');
  }
  route('GET', '/api/projects/:id/docs/:section/versions', async (b, P) => { const s = await me(); const { role } = await projectAccess(s, P.id, 'read'); if (role === 'customer') throw new HttpError(403, 'Document history is for the project team');
    const ix = ((await dbGet('dhi.' + P.id, P.section).catch(() => null)) || {}).value || { vs: [] }; const names = {}; for (const x of arr(ix.vs)) if (x.by && !(x.by in names)) { const u = await dbGet('usr', x.by).catch(() => null); names[x.by] = (u && u.value && (u.value.name || u.value.email)) || ''; }
    return ok({ section: P.section, keep: KEEP_VERSIONS, versions: arr(ix.vs).map(x => ({ v: x.v, at: x.at, by: names[x.by] || '', why: x.why, chars: x.chars })), canRestore: role === 'owner' }); });
  route('POST', '/api/projects/:id/docs/:section/restore', async (b, P) => {
    const s = await me(); await projectAccess(s, P.id, 'owner'); const v = Number(b && b.v); const r = await dbGet('dh.' + P.id, P.section + '.' + v); if (!r || !r.value) throw new HttpError(404, 'That version is not kept any more');
    const data = await unpack('dhp.' + P.id, P.section + '.' + v, r.value); const cur = await dbGet('doc.' + P.id, P.section);
    if (cur && cur.value) await beforeDocSave(s, P.id, P.section, cur.value, listSizes(P.section, data), JSON.stringify(data).length, true);   // the version being replaced is always kept, so a restore can be undone the same way
    const out = await viaApp('PUT', '/api/projects/' + P.id + '/docs/' + P.section, '', { data, baseVersion: cur && cur.value ? cur.value.v : 0 });
    await audit(P.id, s.id, 'doc-restored', P.section + ' v' + v); return ok({ restored: v, version: out && out.version });
  });
  return { toBin, deleteGuard, beforeDocSave, docGuard, listSizes };
}
