/* Project Settings › Recovery (user, 30 Nov 2026: nobody may wipe the shared work by mistake or on purpose). Shows the Recycle bin (records deleted in the
   last 30 days, who and when) and the kept versions of the important documents; a project owner restores either. Server: work/server/_safety.mjs. */
(function (root) {
  'use strict';
  const F = root.FWB, V = root.FWBViews, API = root.FWBApi; if (!F || !V || !V.settings) return; const { S, esc } = F; const ACT = V.ACT;
  const DOCS = [['workshop', 'Requirements, flows, fields, forms and notifications'], ['brddoc', 'BRD documents'], ['soldocs', 'Solution documents'], ['plan_struct', 'Project plan'], ['solutions', 'Solutions'], ['planner', 'Sessions and scope']];
  const KIND = { task: 'Task', action: 'Action', decision: 'Decision', raid: 'Risk or issue', cr: 'Change request', utc: 'Test case', ugd: 'Guide', minutes: 'Minutes', usecase: 'Use case', tkt: 'Ticket' };
  const st = () => (S.ui.rcv = S.ui.rcv && S.ui.rcv.pid === (S.project && S.project.id) ? S.ui.rcv : { pid: S.project && S.project.id, doc: 'workshop' });
  const when = t => { try { return new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return String(t || '').slice(0, 16); } };
  async function load(force) { const r = st(); if (!S.project || r.loading || (r.bin && !force)) return; r.loading = true;
    try { const [b, v] = await Promise.all([API.get(`/api/projects/${S.project.id}/bin`), API.get(`/api/projects/${S.project.id}/docs/${r.doc}/versions`)]); Object.assign(r, { bin: b, vers: v, err: '' }); }
    catch (e) { r.err = (e && e.message) || 'Could not load'; } r.loading = false; V.render(); }
  function card() {
    if (!S.project || (S.user && S.user.kind === 'customer')) return ''; const r = st(); if (!r.bin && !r.loading && !r.err) setTimeout(() => load(), 0);
    const owner = S.project.role === 'owner'; const bin = (r.bin && r.bin.items) || [], vs = (r.vers && r.vers.versions) || [];
    const binRows = bin.length ? '<table class="rv-table"><thead><tr><th>Deleted</th><th>Type</th><th>By</th><th>When</th><th></th></tr></thead><tbody>' + bin.slice(0, 60).map(x => '<tr><td>' + esc(x.title) + '</td><td>' + esc(KIND[x.kind] || x.kind) + '</td><td>' + esc(x.by) + '</td><td>' + esc(when(x.at)) + '</td><td class="acts">' + (owner ? '<button type="button" class="btn sm" data-act="rcvRestore" data-key="' + esc(x.key) + '">Restore</button>' : '') + '</td></tr>').join('') + '</tbody></table>' : '<p class="small muted">Nothing deleted in the last 30 days.</p>';
    const pick = '<label class="f" for="rcvDoc">Document</label><select id="rcvDoc" data-change="rcvDoc">' + DOCS.map(([k, l]) => '<option value="' + k + '"' + (k === r.doc ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>';
    const verRows = vs.length ? '<table class="rv-table"><thead><tr><th>Version</th><th>Saved by</th><th>Saved</th><th>Kept</th><th></th></tr></thead><tbody>' + vs.map(x => '<tr><td>v' + esc(x.v) + '</td><td>' + esc(x.by || '') + '</td><td>' + esc(when(x.at)) + '</td><td class="xs muted">' + esc(x.why || '') + '</td><td class="acts">' + (owner ? '<button type="button" class="btn sm" data-act="rcvDocRestore" data-v="' + esc(x.v) + '">Restore</button>' : '') + '</td></tr>').join('') + '</tbody></table>' : '<p class="small muted">No earlier version kept yet. A copy is kept every 30 minutes of changes and always before a large removal.</p>';
    return '<section class="card" id="recovery" style="margin-top:16px"><div class="card-h"><h3>Recovery</h3><span class="small muted">' + (owner ? 'You can restore anything below.' : 'Only a project owner can restore; ask an owner.') + '</span></div><div class="card-b">'
      + '<p class="small">Nothing in this project is deleted outright. Deleted records stay in the Recycle bin for 30 days, and earlier versions of the documents below are kept (the last 30). Someone who is not an owner cannot delete more than 10 records in 10 minutes or remove a quarter of a list at once; the owners are told when that is tried.</p>'
      + (r.err ? '<p class="small" style="color:#B42318">' + esc(r.err) + '</p>' : '')
      + '<h4 style="margin:12px 0 6px">Recycle bin</h4>' + (r.loading && !r.bin ? '<p class="small muted">Loading…</p>' : binRows)
      + '<h4 style="margin:16px 0 6px">Earlier versions</h4><div style="max-width:420px;margin-bottom:8px">' + pick + '</div>' + (r.loading && !r.vers ? '<p class="small muted">Loading…</p>' : verRows) + '</div></section>';
  }
  const h = V.settings.html; V.settings.html = function () { const out = h.apply(this, arguments); return typeof out === 'string' ? out + card() : out; };
  ACT.rcvDoc = el => { const r = st(); r.doc = el.value; r.vers = null; r.bin = null; load(true); };
  ACT.rcvRestore = a => V.busy(a, async () => { const k = a.getAttribute('data-key'); const x = ((st().bin || {}).items || []).find(y => y.key === k); if (!x) return;
    if (!(await V.confirmDialog('Restore', 'Put "' + x.title + '" back where it was?', 'Restore', false))) return;
    const r = await API.post(`/api/projects/${S.project.id}/bin/${encodeURIComponent(k)}/restore`, {}); V.toast('Restored: ' + ((r.restored && r.restored.title) || x.title), 4000);
    if (V.items && V.items.load) await V.items.load([x.kind], true); st().bin = null; load(true); });
  ACT.rcvDocRestore = a => V.busy(a, async () => { const v = a.getAttribute('data-v'), sec = st().doc; const lab = (DOCS.find(d => d[0] === sec) || [, sec])[1];
    if (!(await V.confirmDialog('Restore an earlier version', 'Replace the current "' + lab + '" with version ' + v + '? The current one is kept first, so this can be undone the same way.', 'Restore', true))) return;
    await API.post(`/api/projects/${S.project.id}/docs/${sec}/restore`, { v: Number(v) }); V.toast('Version ' + v + ' restored. The page reloads to show it.', 4000); setTimeout(() => root.location.reload(), 1200); });
})(typeof window !== 'undefined' ? window : globalThis);
