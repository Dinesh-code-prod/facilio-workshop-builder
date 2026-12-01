/* Project Settings > Team > Jira (user, 1 Dec 2026; server work/server/_jira.mjs; plan docs/plans/OTTO-JIRA-NUDGES-PLAN-2026-12-01.md). The team links this project to its Jira project key;
   Jira then pushes issue updates to the Studio (one webhook a Jira admin adds once, docs/operations/JIRA-WEBHOOK.md) and Otto tells each assignee about new assignments and
   their Jira issues due within 3 days or overdue. The table says which Jira person is which team member when Jira does not share e-mails. Team only; owners and editors change it. */
(function (root) {
  'use strict';
  const F = root.FWB, V = root.FWBViews; if (!F || !V) return;
  const { S, esc } = F; const ACT = V.ACT; const API = () => root.FWBApi;
  const st = { pid: null, d: undefined, map: {} };
  const team = () => !!(S.project && S.user && !(V.isCustomer && V.isCustomer()));
  const canEdit = () => !S.readonly && ['owner', 'editor'].includes(S.project && S.project.role);
  async function load() { try { st.d = await API().get('/api/projects/' + S.project.id + '/jira'); st.map = Object.assign({}, st.d.map || {}); } catch (e) { st.d = null; } V.render(); }
  V.jiraCard = () => {
    if (!team()) return '';
    if (st.pid !== S.project.id) { st.pid = S.project.id; st.d = undefined; load(); }
    const d = st.d, ed = canEdit(), dis = ed ? '' : ' disabled';
    const side = '<div class="st-side"><h3>Jira</h3><p>Link this project to its Jira project. Jira sends its issue updates here, so nobody signs in to Jira from the Studio. Otto tells a team member in Teams when a Jira issue is assigned to them, and each morning lists their Jira issues due within 3 days or overdue.</p></div>';
    if (d === undefined) return '<section class="st-sec">' + side + '<div class="card st-card"><div class="card-b small muted">Checking…</div></div></section>';
    if (d === null) return '<section class="st-sec">' + side + '<div class="card st-card"><div class="card-b small">The Jira settings could not be loaded. <button type="button" class="btn sm" data-act="jrReload">Try again</button></div></div></section>';
    const members = (S.members || []).filter(m => m.role !== 'customer');
    const opt = (sel) => '<option value="">Not matched</option>' + members.map(m => '<option value="' + esc(String(m.email).toLowerCase()) + '"' + (String(sel || '').toLowerCase() === String(m.email).toLowerCase() ? ' selected' : '') + '>' + esc(m.name || m.email) + '</option>').join('');
    const people = (d.people || []).map(p => '<tr><td>' + esc(p.name || p.accountId) + '</td><td><select data-change="jrMap" data-id="' + esc(p.accountId) + '" aria-label="Team member for ' + esc(p.name || 'this Jira person') + '"' + dis + '>' + opt(st.map[p.accountId] || p.email) + '</select></td></tr>').join('');
    const status = d.key ? (d.issues ? d.issues + ' issue' + (d.issues === 1 ? '' : 's') + ' received · ' + d.open + ' open' + (d.overdue ? ' · ' + d.overdue + ' overdue' : '') + (d.last ? ' · last update ' + esc(new Date(d.last).toLocaleString()) : '') : 'Nothing received yet. Jira sends updates once a Jira admin has added the Studio webhook (one time, for every project).') : 'Not linked.';
    return '<section class="st-sec">' + side + '<div class="card st-card"><div class="card-b">'
      + '<div class="row" style="gap:8px;align-items:flex-end;flex-wrap:wrap"><div><label class="f" for="jr_key">Jira project key</label><input type="text" id="jr_key" maxlength="20" placeholder="e.g. ALM" style="text-transform:uppercase;width:140px" value="' + esc(d.key || '') + '"' + dis + '></div>' + (ed ? '<button type="button" class="btn sm primary" data-act="jrSave">Save</button>' : '') + '</div>'
      + '<p class="small" style="margin:10px 0 0">' + status + '</p>'
      + (people ? '<h4 style="margin:14px 0 6px">Who is who</h4><p class="xs muted" style="margin:0 0 6px">The people Jira has assigned issues to. Pick the team member each one is, so Otto tells the right person; Save keeps it.</p><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Jira person</th><th>Team member</th></tr></thead><tbody>' + people + '</tbody></table></div>' : '')
      + '<p class="xs muted" style="margin:10px 0 0">Jira issues stay in Jira: here they are read-only, and Claude can read them (records of kind Jira). Only members of this project team are told.</p></div></div></section>';
  };
  ACT.jrReload = () => { st.pid = null; V.render(); };
  ACT.jrMap = el => { const id = el.getAttribute('data-id'); if (el.value) st.map[id] = el.value; else delete st.map[id]; };
  ACT.jrSave = a => V.busy(a, async () => {
    const key = String((document.getElementById('jr_key') || {}).value || '').trim().toUpperCase();
    const r = await API().put('/api/projects/' + S.project.id + '/jira', { key, map: st.map });
    V.toast(r.key ? 'Linked to Jira project ' + r.key + '.' : 'Jira link removed.', 5000); await load();
  });
})(typeof window !== 'undefined' ? window : globalThis);
