/* Project assistant panel: ONE place, on the right of every project page, where the work Claude does for the project is shown as it happens (roadmap E15). It replaces a chat box on every tab: the tabs keep their results
   (tiles, review checklist, checks) and the questions that need an answer; this panel shows the running record, grouped by job and stage, and opens by itself when Claude picks up a job or asks something.
   Data: the project's jobs (shared list and polling from src/kickoff.js, V.studioJobs). The panel only reads and displays; answers go through the same actions as the tabs (koAns, koSend), and "Open ..." buttons use koOpen.
   Stages are labelled below; a new stage only needs its job kinds in work/server/_jobs.mjs and a line in OPEN here to get a button that opens its tab. Not shown to customers. */
(function (root) {
  'use strict';
  const F = root.FWB; const { S, esc } = F; const V = root.FWBViews;
  const STAGE = { intake: 'Contract and kick-off', requirements: 'Requirement sessions', brd: 'BRD', configuration: 'Configuration', uat: 'UAT', hypercare: 'Hypercare', other: 'Project' };
  const OPEN = { pull_msa: ['kickoff', 'Review the kick-off'], apply_change: ['kickoff', 'Review the kick-off'], pull_clari: ['rschecks', 'Review the checks'], extract_findings: ['rschecks', 'Review the checks'], check_brd: ['rschecks', 'Review the checks'], check_msa: ['rschecks', 'Review the checks'], capture_flows: ['whiteboard', 'Review the proposed flows'], fill_forms: ['modules', 'Review the proposed fields and forms'], draft_brd: ['brd', 'Review the proposed BRD content'], capture_apps: ['brd', 'Review the proposed connected apps'], update_solution: ['solution', 'Review the proposed solution'], compare_solution: ['solution', 'Review the proposed updates'], make_ftr: ['ftr', 'Open the FTR report'], make_guide: ['guides', 'Open the guide in Training'], change_guide: ['guides', 'Open the guide in Training'], make_wsr: ['reports', 'Open the weekly report'], make_monthly: ['reports', 'Open the monthly report'], make_handover: ['handover', 'Open Handover'], build_solution_doc: ['soldoc', 'Open the Solution document'], fetch_mail: ['mailtab', 'Open Customer mail'], fetch_feedback: ['tasks', 'Open the tasks'], fetch_hypercare: ['golivehc', 'Open Go-live & hypercare'], make_from_reference: ['kickoff', 'Review the kick-off'], fetch_org_status: ['tasks', 'Open the tasks'] };
  const FAB = '<svg class="as-fab-i" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path d="M7 6h18a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H15l-6 5v-5H7a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4z" fill="#fff"/><path d="M18.6 10.2c-.5-.2-1-.3-1.5-.3-1.8 0-2.9 1.1-2.9 3v1.1h-1.7v2.2h1.7V21h2.5v-4.8h2.2v-2.2h-2.2v-.9c0-.7.3-1 1-1 .3 0 .6 0 .9.1z" fill="#0024D6"/></svg>';
  const SYM = '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4.5h12A1.5 1.5 0 0 1 17.5 6v6a1.5 1.5 0 0 1-1.5 1.5H9.5L6 16.5v-3H4A1.5 1.5 0 0 1 2.5 12V6A1.5 1.5 0 0 1 4 4.5z"/><path d="M10 7.2l.7 1.5 1.5.7-1.5.7-.7 1.5-.7-1.5-1.5-.7 1.5-.7z" fill="currentColor" stroke="none"/></svg>';   // the Assistant symbol: a chat bubble with a spark
  const st = () => S.ui.asst || (S.ui.asst = { open: false, seen: {}, init: '', sig: '' });
  const L = () => root.FWBKickoffLogic, W = () => root.FWBWorkChat, J = () => V.studioJobs, I = () => V.items;
  const inProject = () => { const h = String((root.location && root.location.hash) || ''); return h.indexOf('#/p/') === 0; };   // the projects home keeps the last project loaded: the chat shows on project pages only
  const team = () => !!(S.user && S.user.kind !== 'customer' && !S.custPreview && S.project && S.project.id && inProject() && (!V.isCustomer || !V.isCustomer()));
  const cust = () => !!(S.user && S.project && S.project.id && inProject() && (S.user.kind === 'customer' || S.custPreview));   // a customer, or a team member previewing the customer view
  let panel = null, tab = null, ticks = 0;
  function ensure() {
    if (panel) return; panel = document.createElement('aside'); panel.id = 'asst'; panel.setAttribute('aria-label', 'Project assistant'); tab = document.createElement('button'); tab.id = 'asstTab'; tab.type = 'button'; tab.setAttribute('data-act', 'asstToggle'); tab.setAttribute('aria-label', 'Open or close the project assistant');
    document.body.appendChild(panel); document.body.appendChild(tab);
  }
  const CHANGE = /\b(update|change|make|create|write|draft|fix|add|remove|delete|build|redo|improve|rewrite|generate|prepare|replace|rename|translate|nicer|better)\b/i;
  const key = j => j.id + ':' + (j.status === 'needs_input' ? 'q' : 'c') + ':' + (j.claimedAt || '');
  // a reply that says something is missing in the Claude that took the request (a skill, a connector, the browser): the page offers the setup help next to it, whatever status Claude gave it
  const BLOCK = /\b(not installed|isn.t installed|not available in this|could not be completed|cannot (?:access|find|reach|open)|can.t (?:access|find|reach|open)|not connected|isn.t connected|no access to|please install|install them)\b/i;
  const SETUP = { label: 'Open Claude setup', act: 'koOpen', attrs: { view: 'claudesetup' } };
  const nice = e => String(e || '').split('@')[0].split(/[._-]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ') || 'A teammate';
  const ago = ts => { const m = Math.round((Date.now() - Date.parse(ts)) / 6e4); return m < 2 ? 'just now' : m < 60 ? m + ' minutes ago' : m < 1440 ? Math.round(m / 60) + ' hours ago' : Math.round(m / 1440) + ' days ago'; };
  const split = qs => { const lines = qs.join('\n').split('\n').map(x => x.trim()).filter(Boolean); return { text: lines.filter(x => !/^[-•]\s/.test(x)).join(' '), opts: lines.filter(x => /^[-•]\s/.test(x)).map(x => x.replace(/^[-•]\s+/, '').slice(0, 120)).slice(0, 4) }; };   // the question, and its options when Claude offered some
  const LABEL = { kickoff: 'the kick-off deck and plan', brd: 'the BRD draft', solution: 'the Solution', whiteboard: 'the process whiteboard', modules: 'the modules and forms', rschecks: 'the checks', tasks: 'the tasks', mailtab: 'the customer mail', transfers: 'the transfers', guides: 'the training guides' };
  const usual = j => { try { const k = J().K(), d = (k && Array.isArray(k.jobs) ? k.jobs : []).filter(x => x.kind === j.kind && x.status === 'done' && x.claimedAt && x.finishedAt && x.id !== j.id).map(x => (Date.parse(x.finishedAt) - Date.parse(x.claimedAt)) / 6e4).filter(x => x > 0 && x < 240).sort((a, b) => a - b); return d.length >= 2 ? d[Math.floor(d.length / 2)] : 0; } catch (e) { return 0; } };
  const left = (j, t0) => { const u = usual(j), m0 = (Date.now() - Date.parse(t0)) / 6e4; if (u) { const r = Math.round(u - m0); return r >= 1 ? 'about ' + r + ' minute' + (r === 1 ? '' : 's') + ' left (this kind of task usually takes ' + Math.max(1, Math.round(u)) + ' min here)' : 'should finish any moment (usually ' + Math.max(1, Math.round(u)) + ' min)'; } const typ = j.size === 'heavy' ? [10, 25] : [1, 3], m = (Date.now() - Date.parse(t0)) / 6e4; return m < typ[0] ? 'about ' + Math.max(1, Math.round(typ[0] - m)) + ' to ' + Math.round(typ[1] - m) + ' minutes left' : m < typ[1] ? 'a few more minutes' : 'taking longer than usual'; };   // a plain estimate: small jobs 1 to 3 minutes of work, heavy ones 10 to 25
  // how long a request usually waits for Claude to pick it up: the middle of the waits of the last finished requests of this project (outliers over two hours left out), else 5 minutes. Measured on real jobs: the wait is most of the time, the work is quick.
  const waitMed = () => { const k = J() && J().K && J().K(), w = (k && Array.isArray(k.jobs) ? L().jobRows(k.jobs) : []).filter(j => j.status === 'done' && j.claimedAt && j.at).map(j => (Date.parse(j.claimedAt) - Date.parse(j.at)) / 6e4).filter(x => x >= 0 && x < 120).sort((a, b) => a - b); return w.length >= 3 ? Math.max(1, Math.round(w[Math.floor(w.length / 2)])) : 5; };
  // Claude usage above the chat: the signed-in person's own plan limits (5-hour, weekly, extra usage) as their Claude last reported them through project_jobs action usage; read every minute while the panel is open (the queue task reports on each 3-minute run).
  // Claude reports limits as percentages: it does not report tokens per request or per project.
  const USE = { at: 0, d: undefined, ask: 0 };   // d: the person's Claude accounts, newest report first; null when none has reported yet
  const resetIn = iso => { const m = (Date.parse(iso) - Date.now()) / 6e4; return !(m > 0) ? '' : m < 90 ? 'resets in ' + Math.round(m) + ' min' : m < 2880 ? 'resets in ' + Math.round(m / 60) + ' h' : 'resets in ' + Math.round(m / 1440) + ' days'; };
  const wkOf = u => (u.windows || []).find(w => /weekly/i.test(w.label) && /all/i.test(w.label)) || (u.windows || []).find(w => /weekly/i.test(w.label));
  const usageNote = () => { const u = USE.d && USE.d[0], w = u && wkOf(u); return w && w.percentUsed >= 80 ? ' Note: your Claude weekly limit is at ' + w.percentUsed + '% (' + (resetIn(w.resetsAt) || 'soon') + (USE.d.length > 1 ? ', on the account that reported last' : '') + '), so a big task may be held back.' : ''; };
  const acctName = (u, i) => { const w = wkOf(u); return (u.plan || 'Claude') + (w && w.resetsAt ? ' · weekly resets ' + new Date(w.resetsAt).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) : ''); };
  // the usage bars are drawn off-screen and swapped in only when they changed (rewriting them on every redraw flickered)
  function paintUsage() { const el = panel && panel.querySelector('#asUse'); if (!el) return; const g = el.cloneNode(false); el.replaceWith(g); paintUsageRaw(); if (g.innerHTML === el.innerHTML) g.replaceWith(el); }
  // the refresh arrow beside "Claude usage"; it turns while your Claude is being asked
  const RF = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.6-4.5M4 3.5V7h3.5"/><path d="M4 13a8 8 0 0 0 14.6 4.5M20 20.5V17h-3.5"/></svg>';
  function paintUsageRaw() {
    const el = panel && panel.querySelector('#asUse'); if (!el) return; const list = USE.d; if (list === undefined) { el.innerHTML = ''; return; }
    const asking = !!USE.ask, wait = USE.fast ? 'Your Claude is sending it…' : 'Asking your Claude…';
    const rf = '<button type="button" class="as-us-rf' + (asking ? ' on' : '') + '" data-act="asstUsage" aria-label="' + (asking ? wait : 'Refresh Claude usage') + '" title="' + (asking ? wait : 'Refresh: your Claude sends its usage now (in seconds when its watcher runs on this computer, otherwise within 3 minutes)') + '"' + (asking ? ' aria-busy="true" disabled' : '') + '>' + RF + '</button>';
    if (!list || !list.length) { el.innerHTML = '<div class="as-us-a"><div class="as-us-h"><b>Claude usage</b><span class="as-us-t">' + (asking ? wait : 'Not reported yet') + '</span>' + rf + '</div><span class="as-us-n">Your Claude sends its usage when it checks in. Press the refresh arrow to ask it now.</span></div>'; return; }
    const bar = (lbl, w) => { const p = w.percentUsed, c = p >= 90 ? 'hi' : p >= 70 ? 'mid' : '', r = w.resetsAt ? resetIn(w.resetsAt) : ''; return '<div class="as-us" title="' + esc(lbl + ': ' + p + '% used' + (r ? ', ' + r : '')) + '"><b>' + esc(lbl) + '</b><i role="progressbar" aria-label="' + esc(lbl) + ' limit used" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '"><u class="' + c + '" style="width:' + p + '%"></u></i><span><strong>' + p + '%</strong>' + (r ? '<em>' + esc(r) + '</em>' : '') + '</span></div>'; };
    const ago = u => { const a = Math.round((Date.now() - Date.parse(u.at)) / 6e4); return a < 2 ? 'just now' : a < 90 ? a + ' min ago' : Math.round(a / 60) + ' h ago'; }, five = u => (u.windows || []).find(w => /5-?hour|daily|session/i.test(w.label));
    const u = list[0], f = five(u), w = wkOf(u), ex = u.extra && u.extra.enabled && u.extra.monthlyLimit ? 'Extra usage ' + (u.extra.spent || 0) + ' of ' + u.extra.monthlyLimit + ' ' + (u.extra.currency || '') : '';
    // the account that reported last is shown in full (it is the one doing the work); any others are one short line each, in a scrolling list
    const rest = list.slice(1).map((v, i) => { const a = five(v), b = wkOf(v), c = p => p >= 90 ? 'hi' : p >= 70 ? 'mid' : ''; return '<div class="as-us-r" title="' + esc(acctName(v, i + 1) + ' · updated ' + ago(v)) + '"><span>' + esc(acctName(v, i + 1)) + '</span>' + (a ? '<em class="' + c(a.percentUsed) + '">5h ' + a.percentUsed + '%</em>' : '') + (b ? '<em class="' + c(b.percentUsed) + '">Week ' + b.percentUsed + '%</em>' : '') + '<i>' + esc(ago(v)) + '</i></div>'; }).join('');
    el.innerHTML = '<div class="as-us-a"><div class="as-us-h"><b>Claude usage</b>' + (u.plan ? '<span class="as-us-p">' + esc(u.plan) + '</span>' : '') + '<span class="as-us-t">' + (asking ? wait : 'Updated ' + ago(u) + (list.length > 1 ? ' · of ' + list.length + ' accounts' : '')) + '</span>' + rf + '</div>'
      + (f ? bar('5-hour', f) : '') + (w ? bar('Weekly', w) : '') + (ex ? '<div class="as-us-x">' + esc(ex) + '</div>' : '') + '</div>' + (rest ? '<div class="as-us-l">' + rest + '</div>' : '');
  }
  // the refresh arrow: mark that a report is wanted (the next check-in of your Claude sees usageDue and its note), ring the watcher on this computer so your Claude wakes at once,
  // then look every 3 s (watcher answered) or every 10 s (the queue task, every 3 minutes) until a newer report arrives
  let useTimer = 0;
  async function askUsage() {
    if (!team() || useTimer) return; const before = USE.d && USE.d[0] ? USE.d[0].at : ''; USE.ask = Date.now(); USE.fast = false; paintUsage();
    try { await root.FWBApi.post('/api/usage/refresh', {}); } catch (e) { USE.ask = 0; paintUsage(); if (V.toast) V.toast('Could not ask your Claude for its usage. Try again in a moment.', 4500, true); return; }
    const W = root.FWBWatch; try { USE.fast = !!(W && W.on && W.on() && await W.ring('usage')); } catch (e) { USE.fast = false; } paintUsage();
    const give = USE.fast ? 2 * 6e4 : 6 * 6e4;
    useTimer = setInterval(async () => { await loadUsage(true); const now = USE.d && USE.d[0] ? USE.d[0].at : '', got = now && now !== before;
      if (got || Date.now() - USE.ask > give) { clearInterval(useTimer); useTimer = 0; USE.ask = 0; USE.fast = false; paintUsage(); if (!got && V.toast) V.toast('Your Claude has not sent its usage yet. It sends it on its next check-in (keep the Claude app open).', 6000); } }, USE.fast ? 3000 : 10000);
  }
  async function loadUsage(force) { if (!team() || (!force && Date.now() - USE.at < 6e4)) return; USE.at = Date.now(); try { const r = await root.FWBApi.get('/api/usage'); USE.d = r && r.usage && Array.isArray(r.usage.accounts) ? r.usage.accounts : null; } catch (e) { return; } paintUsage(); }
  setInterval(() => { if (document.body && document.body.classList.contains('asst-open')) loadUsage(); }, 6e4);   // while the chat is open the usage line follows the 3-minute reports of the queue task
  const mins = ts => { const sec = Math.max(0, Math.floor((Date.now() - Date.parse(ts)) / 1000)); if (sec < 60) return sec < 15 ? 'a few seconds' : Math.floor(sec / 15) * 15 + ' seconds'; const m = Math.floor(sec / 60); return m === 1 ? '1 minute' : m + ' minutes'; };   // seconds under a minute, so the waiting time visibly moves
  // the draft a finished run saved (the ai record made while it ran): a preview, the FTR counts, and the buttons to read, approve or change it
  function draftCard(j) {
    try { I().load(['ai']); if (!I().ready(['ai'])) return null; const t0 = Date.parse(j.claimedAt || j.at) - 6e4, t1 = Date.parse(j.finishedAt || 0) + 12e4; if (!t0 || !t1) return null;
      const d = I().list('ai').filter(x => { const c = Date.parse(x._created || x.updatedAt || 0); return c >= t0 && c <= t1; }).sort((x, y) => String(y._created || '').localeCompare(String(x._created || '')))[0]; if (!d) return null;
      const R = V.ftrReport, c = d.task === 'ftr' && R ? R.parse(d.content).counts : null;
      const prev = String(d.content || '').replace(/^#+\s*/gm, '').replace(/[|*_\x60>-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 260);
      return { who: 'claude', text: '\ud83d\udcc4 Draft saved: ' + (d.title || d.task) + ' (v' + (d.version || 1) + ', ' + (d.status === 'approved' ? 'approved' : 'not approved yet') + ')' + (c && c.total ? '. ' + c.pass + ' of ' + c.total + ' test cases passed, ' + c.fail + ' failed, ' + c.notrun + ' not run' : '') + '.\n' + prev + (String(d.content || '').length > 260 ? '\u2026' : ''),
        actions: [{ label: 'Open and approve', act: 'aiOpen', attrs: { id: d.id }, primary: true }, { label: 'Ask for a change', act: 'asstQuote', attrs: { q: String(d.title || d.task).slice(0, 70) } }] }; } catch (e) { return null; }
  }
  function runMsgs(j, k) {
    const when = J().when, who = String(j.claimedBy || '').split('@')[0], out = []; const mine = !j.by || !S.user || String(j.by).toLowerCase() === String(S.user.email || '').toLowerCase(), nm = nice(j.by); if (j.kind === 'chat') out.push(mine ? { who: 'you', text: j.note, at: when(j.at) } : { who: 'other', name: nm, text: j.note, at: when(j.at) }); else out.push({ who: 'sys', text: (mine ? 'You asked' : nm.split(' ')[0] + ' asked') + ' for this, ' + when(j.at) + (String(j.note || '').trim() ? ': \u201c' + String(j.note).replace(/\s+/g, ' ').trim().slice(0, 160) + (String(j.note).length > 160 ? '\u2026' : '') + '\u201d' : '.') });   // a request is a quiet line, not a chat bubble
    if (j.status !== 'needs_input' && j.answers && j.answers.length) { (j.asked || []).forEach(q => out.push({ who: 'claude', text: q })); j.answers.forEach(x => out.push(mine ? { who: 'you', text: x } : { who: 'other', name: nm, text: x })); }   // the earlier question and your answer, above whatever Claude says next
    if (j.status === 'waiting') { const off = V.helper && V.helper.off(), late = Date.now() - Date.parse(j.at) > 9 * 6e4; out.push(off || late ? { who: 'claude', text: '\u26a0 ' + (off ? 'Claude is paused to save usage, so this request waits until it is active. ' : 'Nobody has picked this up for ' + mins(j.at) + '. ') + 'Press Activate Claude: it wakes the queue and starts this request at once. Or ask a teammate whose Claude is active.', actions: [{ label: 'Activate Claude', act: 'helperOpen', primary: true }, { label: 'Copy the prompt', act: 'helperCopy' }] } : { who: 'claude', text: '\u23f3 Please wait. Your request has been sent to Claude (' + mins(j.at) + ' ago). It is in the queue and Claude picks it up within minutes of checking. ' + etaText(j.size === 'heavy' ? 'heavy' : 'small') + ' Each step shows here as it happens.' + (Date.now() - Date.parse(j.at) > 9e4 ? ' Most of the wait is Claude coming to check the queue (about ' + waitMed() + ' minutes here); the work itself is quick. To start right away, run it now in your own Claude.' : ''), typing: true, actions: Date.now() - Date.parse(j.at) > 9e4 ? [{ label: 'Run it now in Claude', act: 'helperOpen', primary: true }, { label: 'Copy the prompt', act: 'helperCopy' }] : undefined }); }
    if (j.claimedAt) out.push({ who: 'claude', text: (j.kind === 'chat' ? '▶ Claude started after ' + mins(j.at).replace(/^under a minute$/, 'under a minute') + (j.status === 'claimed' ? ' and has been working for ' + mins(j.claimedAt) + ' (' + left(j, j.claimedAt) + ')' : '') : 'Claude has started and is analysing your request' + (j.status === 'claimed' ? ' (working for ' + mins(j.claimedAt) + ', ' + left(j, j.claimedAt) + ')' : '')) + (who ? ' (on ' + who + "'s computer)" : '') + '.', at: when(j.claimedAt) });
    const act = j.activity.slice(-12); act.forEach((a, i, all) => out.push({ who: 'claude', text: a.text, at: when(a.at), typing: j.status === 'claimed' && i === all.length - 1 }));
    if (j.status === 'claimed' && !act.length) out.push({ who: 'claude', text: '⚙ ' + (j.progress || 'Working on it…') + ' (' + mins(j.claimedAt) + ' so far)', typing: true });
    if (j.status === 'needs_input') { const q = split(j.questions); out.push({ who: 'claude', text: q.text, at: when(j.finishedAt), actions: q.opts.map(o => ({ label: o, act: 'asstPick', attrs: { job: j.id, v: o }, primary: false })) }); }   // the question is a normal message; the options are buttons, or type your own answer below
    if (j.status === 'failed') out.push({ who: 'bad', text: 'This could not be completed: ' + (j.summary || 'unknown reason'), at: when(j.finishedAt), actions: BLOCK.test(String(j.summary || '')) ? [SETUP] : [] });
    if (j.status === 'done') { let sum = String(j.summary || 'Done.'), o = j.kind === 'make_guide' && /\buat\b/i.test(String(j.section || (j.params && j.params.section) || j.label || '')) && V.uatguide ? ['uatguide', 'Open the UAT guide'] : OPEN[j.kind]; if (o && !(V[o[0]] && V[o[0]].html)) o = null; const m = /\n?\s*Tab:\s*([a-z_]{2,24})\s*$/i.exec(sum); if (m) { sum = sum.slice(0, m.index).trim() || 'Done.'; const id = m[1].toLowerCase(); if (V[id] && V[id].html) o = [id, 'Open it to review what changed']; }   // chat: Claude names the tab where the change is; only a real page gets a button
    out.push({ who: 'claude', text: sum, at: when(j.finishedAt), actions: (o ? [{ label: LABEL[o[0]] && j.kind === 'chat' ? 'Open ' + LABEL[o[0]] : o[1], act: 'koOpen', attrs: { view: o[0] }, primary: true }] : []).concat(BLOCK.test(sum) ? [SETUP] : []) }); const dc = draftCard(j); if (dc) out.push(dc); }
    const q = String(j.kind === 'chat' ? j.note : j.label || '').replace(/\s+/g, ' ').trim(), vw = V.asstViewOf(j), area = vw && LABEL[vw] ? LABEL[vw].replace(/^the /, '') : (j.stage && j.stage !== 'other' ? STAGE[j.stage] || '' : ''), t0 = when(j.claimedAt || j.at);   // every Claude reply says which question it answers and where; every line has a time
    out.forEach((m, i) => { if (!m.at && m.who !== 'sys') m.at = t0; if (m.who === 'claude' && !m.via) m.via = 'claude'; if (q && m.who === 'claude' && (!i || out[i - 1].who !== 'claude')) { m.head = { q: q.length > 70 ? q.slice(0, 70) + '…' : q, full: q.slice(0, 70), area, view: vw && V[vw] && V[vw].html ? vw : '' }; m.topic = area ? area[0].toUpperCase() + area.slice(1) : W().topicOf(q); } });   // the reply's heading: the area it landed in, else what the question is about
    return out;
  }
  // a message the panel has not shown before rises into place (180 ms, strong ease-out, a 40 ms stagger when several arrive); messages already shown, and the whole thread when
  // the panel first draws, stay still, so a redraw never replays it. Reduced motion: a fade only. The live clock and times are left out of a message's identity.
  const SEEN = new Set(), EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
  function enterNew(el, seed) {
    if (!el) return; const calm = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); let n = 0;
    el.querySelectorAll('.ki-row').forEach(r => { const b = (r.querySelector('.ki-bub') || r).cloneNode(true); b.querySelectorAll('.as-live, em, time, .ki-at').forEach(x => x.remove());
      const k = r.className + '|' + b.textContent.replace(/\s+/g, ' ').trim().slice(0, 160); if (SEEN.has(k)) return; SEEN.add(k); if (seed || !r.animate) return;
      r.animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: EASE_OUT, delay: Math.min(n++, 3) * 40, fill: 'backwards' }); });
  }
  // replace only the top-level sections whose markup changed (a whole-body rewrite every few seconds was the flicker)
  function morph(el, html) { const t = document.createElement('div'); t.innerHTML = html; const nw = [...t.children], old = [...el.children];
    for (let i = 0; i < Math.max(nw.length, old.length); i++) { const o = old[i], n = nw[i]; if (o && n) { if ((o.dataset.base || o.outerHTML) !== n.outerHTML) { const h = n.outerHTML; el.replaceChild(n, o); n.dataset.base = h; } } else if (n) { const h = n.outerHTML; el.appendChild(n); n.dataset.base = h; } else if (o) o.remove(); } }
  // the live clock: elapsed m:ss, the bar fills against the usual time, then says when it is taking longer
  const clock = ms => { const sec = Math.max(0, Math.floor(ms / 1000)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
  function tick() { if (!panel) return; panel.querySelectorAll('.as-live[data-since]').forEach(el => { const t0 = Date.parse(el.dataset.since); if (!t0) return; const ms = Date.now() - t0, eta = Math.max(1, Number(el.dataset.eta) || 5) * 6e4; const run = el.dataset.kind === 'run';
    const pct = Math.min(96, Math.round(100 * ms / eta)); const i = el.querySelector('.as-pb i'), em = el.querySelector('em'); if (i) i.style.width = pct + '%';
    const left = Math.ceil((eta - ms) / 6e4); if (em) em.textContent = (run ? 'Working ' : 'Waiting ') + clock(ms) + ' · ' + (left > 0 ? 'about ' + left + ' min left' : 'taking longer than usual, still ' + (run ? 'working' : 'in the queue')); el.classList.toggle('late', left <= 0); }); }
  setInterval(() => { if (document.body && document.body.classList.contains('asst-open')) tick(); }, 1000);
  function paint() {
    ensure(); const show = team(); if (!show && cust()) { paintCust(); return; } panel.hidden = tab.hidden = !show; if (!show) { document.body.classList.remove('asst-open'); return; }
    if (panel.dataset.mode === 'cust') { panel.dataset.mode = ''; panel.innerHTML = ''; st().sig = ''; }   // back from the customer preview: the team panel is drawn again
    const k = J() && J().K(); const jobs = k && Array.isArray(k.jobs) && k.pid === S.project.id ? L().jobRows(k.jobs).sort((x, y) => Date.parse(y.at || 0) - Date.parse(x.at || 0)) : [];   // newest first here; the thread below reverses it, so the newest chat is at the bottom
    const open = jobs.filter(j => j.open), ask = jobs.filter(j => j.status === 'needs_input').length;
    const a = st(); if (a.init !== S.project.id) { a.init = S.project.id; a.seen = {}; a.fin = null; a.open = false; jobs.forEach(j => { if (j.status !== 'claimed' && j.status !== 'needs_input') a.seen[key(j)] = 1; }); }   // work that finished before the project was opened does not pop the panel; work still running when it opens does
    jobs.forEach(j => { if ((j.status === 'claimed' || j.status === 'needs_input') && !a.seen[key(j)]) { a.seen[key(j)] = 1; a.open = true; } });
    // a reply that arrives while the project is open (Claude finishing or failing a request) opens the chat by itself, so nobody has to remember to click the Assistant tab
    const ended = j => j.status === 'done' || j.status === 'failed'; if (!a.fin) { a.fin = {}; jobs.forEach(j => { if (ended(j)) a.fin[j.id] = 1; }); }
    jobs.forEach(j => { if (ended(j) && !a.fin[j.id]) { a.fin[j.id] = 1; a.open = true; } });
    document.body.classList.toggle('asst-open', !!a.open); { const tabH = FAB + '<span class="as-fab-t">Assistant</span>' + (ask ? '<i class="as-b">' + ask + '</i>' : open.length ? '<i class="as-p"></i>' : ''), tabC = open.length ? 'on' : '', tabT = ask ? 'Claude is waiting for your answer' : open.length ? 'Claude is working: open the chat' : 'Ask, track and redirect Claude';
      // written only when it changed: rewriting it every 2 s restarted the pulsing ring and flickered the button
      if (tab._h !== tabH || tab._c !== tabC || tab._t !== tabT) { tab._h = tabH; tab._c = tabC; tab._t = tabT; tab.className = tabC; tab.innerHTML = tabH; tab.title = tabT; } }
    a.local = (a.local || []).filter(m => !m.pend || !jobs.some(j => (j.kind === 'chat' && j.note === m.pend && Date.parse(j.at) >= m.ts - 6000) || (Array.isArray(j.answers) && j.answers.includes(m.pend))));   // an instant bubble goes once the real message is in the list
    const apN = (() => { try { return V.moduleApproveCards ? V.moduleApproveCards().reduce((n, c) => n + c.n, 0) : 0; } catch (e) { return 0; } })(); const sig = JSON.stringify([apN, S.project.id, a.open, a.q || '', (a.local || []).length, (a.local || []).map(m => m.text.length), Math.floor(Date.now() / 6e4), jobs.map(j => [j.id, j.status, j.progressAt, j.activity.length, j.finishedAt])]) ; const typing = document.activeElement && panel.contains(document.activeElement) && document.activeElement.tagName === 'TEXTAREA' && document.activeElement.id !== 'asM';
    const sel = root.getSelection && root.getSelection(), picking = !!(sel && !sel.isCollapsed && sel.anchorNode && panel.contains(sel.anchorNode));   // text being selected in the panel is never redrawn under the mouse
    if (sig === a.sig || typing || picking) return; a.sig = sig;
    const q = String(a.q || '').trim().toLowerCase(), has = m => String(m.text || '').toLowerCase().includes(q);   // search: a run whose title matches shows whole, otherwise only the lines that match
    const runItems = jobs.slice().reverse().map(j => { let m = runMsgs(j, k); if (q && !(j.label + ' ' + (STAGE[j.stage] || '')).toLowerCase().includes(q)) { m = m.filter(has); if (!m.length) return null; } return { ts: Date.parse(j.at) || 0, html: '<section class="as-run">' + (j.kind === 'chat' ? '' : '<div class="as-topic"><span>' + esc(j.label) + '</span></div>') + '<div class="ki-feed as-feed">' + W().feed(m) + '</div></section>' }; }).filter(Boolean);   // ONE thread, oldest at the top and newest at the bottom; each run starts with a heading that says what the chat is about
    const last = jobs.filter(j => j.claimedAt).map(j => ({ t: j.finishedAt || j.claimedAt, by: j.claimedBy })).sort((x, y) => Date.parse(y.t) - Date.parse(x.t))[0];
    const now = jobs.find(j => j.status === 'claimed'), ask1 = jobs.find(j => j.status === 'needs_input'), wait = jobs.find(j => j.status === 'waiting');   // one line at the top that says what is happening right now
    const nowTxt = ask1 ? 'Claude is waiting for your answer' : now ? 'Claude is working (' + mins(now.claimedAt) + '): ' + (((now.activity[now.activity.length - 1] || {}).text) || now.progress || now.label) : wait ? (V.helper && V.helper.off() ? 'Claude is paused: press Activate Claude. ' : '') + 'In the queue for ' + mins(wait.at) + ': ' + wait.label + '. ' + (last ? 'Last Claude activity on this project: ' + ago(last.t) + ' (' + nice(last.by) + "'s computer). " : 'No Claude has worked on this project yet. ') + 'Any teammate whose Claude has the scheduled task switched on can take it.' : 'Nothing is running.';
    const comp = () => { const qc = panel.querySelector('#asQuote'); if (qc) { const qv = st().quote || ''; qc.hidden = !qv; qc.innerHTML = qv ? '<span>Following up on <b>' + esc(qv) + '</b></span><button type="button" class="as-qx" data-act="asstQuote" data-q="" aria-label="Remove">×</button>' : ''; } const box = panel.querySelector('#asM'), chip = panel.querySelector('#asAsk'); if (box) box.placeholder = ask1 ? 'Type your answer to Claude here' : 'Message Claude'; if (chip) { chip.hidden = !ask1; chip.innerHTML = ask1 ? (() => { const q = split(ask1.questions); return '<b>Claude is waiting for your answer</b><span class="as-q">' + esc(q.text) + '</span>' + (q.opts.length ? '<span class="as-opts">' + q.opts.map(o => '<button type="button" class="btn sm" data-act="asstPick" data-job="' + esc(ask1.id) + '" data-v="' + esc(o) + '">' + esc(o) + '</button>').join('') + '</span>' : ''); })() : ''; } };
    const liveJ = now || (!ask1 && wait), live = liveJ ? '<span class="as-live" data-since="' + esc(now ? now.claimedAt : wait.at) + '" data-eta="' + etaMin(liveJ.size === 'heavy' ? 'heavy' : 'small') + '" data-kind="' + (now ? 'run' : 'wait') + '"><b class="as-pb"><i></i></b><em></em></span>' : '';
    const strip = '<div class="as-now ' + (now ? 'run' : ask1 ? 'ask' : wait ? 'wait' : 'idle') + '"><i></i><span>' + esc(nowTxt) + live + '</span></div>';
    const locItems = (a.local || []).filter(m => !q || has(m)).map(m => ({ ts: m.ts || (m.ts = Date.now()), html: '<section class="as-run"><div class="ki-feed as-feed">' + W().feed([m]) + '</div></section>' }));   // quick answers and instant bubbles sit in the same thread, in the order they happened
    const thread = runItems.concat(locItems).sort((x, y) => x.ts - y.ts).map(x => x.html).join(''); const body = strip + (apN && !q ? '<section class="as-run as-ap"><div class="as-topic">Claude’s proposals waiting for your approval</div>' + V.moduleApproveCardsHtml() + '</section>' : '') + (thread ||'<p class="as-empty">' + (q ? 'Nothing matches “' + esc(a.q) + '”.' : 'Ask Claude anything about this project. Its replies and progress show here, on every tab.') + '</p>'); const bodyEl = panel.querySelector('.as-body');
    // the chat shows its newest message whenever it opens, and when Claude asks something new (never the first conversation)
    const wantEnd = (a.open && !panel._open) || (!!ask1 && panel._ask !== ask1.id); panel._open = !!a.open; panel._ask = ask1 ? ask1.id : null;
    const toEnd = () => requestAnimationFrame(() => { const b = panel.querySelector('.as-body'); if (b) { b.style.scrollBehavior = 'auto'; b.scrollTop = b.scrollHeight; b.style.scrollBehavior = ''; } });
    if (bodyEl) { const atEnd = bodyEl.scrollHeight - bodyEl.scrollTop - bodyEl.clientHeight < 90; morph(bodyEl, body); enterNew(bodyEl, false); tick(); if (atEnd || wantEnd) bodyEl.scrollTop = bodyEl.scrollHeight; if (wantEnd) toEnd(); comp(); paintUsage(); loadUsage(); return; }   // the search box stays as it is while you type; each run shows its newest line
    panel.innerHTML = '<div class="as-head"><div class="as-t"><i class="as-logo" aria-hidden="true">' + SYM + '</i><span class="as-tt"><b>Assistant</b><small>Ask, track and redirect Claude</small></span></div><div class="as-hb"><button type="button" class="as-ib" data-act="asstSearch" aria-label="Search the chat" title="Search the chat"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="9" r="5.5"/><path d="M13.5 13.5 17 17"/></svg></button><button type="button" class="as-ib" data-act="asstToggle" aria-label="Close the assistant" title="Close"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 5l10 10M15 5L5 15"/></svg></button></div></div>'
      // the Claude helper light and Ask Claude live here, not in the top bar (user, 23 Nov 2026: "move the claude buttons to the chat box ... so we get more space")
      + '<div class="as-claude">' + (V.helper ? V.helper.chip() : '') + (V.isCustomer && V.isCustomer() ? '' : '<button type="button" class="btn sm ask-claude" data-act="askClaude" title="Tell Claude what you want on this page: a document, an analysis, a solution update. It knows the page you are on.">✦ Ask Claude</button>') + '</div>'
      + '<div class="as-usage" id="asUse"></div><div class="as-search"' + (a.sq || a.q ? '' : ' hidden') + '><input type="search" id="asQ" placeholder="Search the chat" aria-label="Search the assistant chat" value="' + esc(a.q || '') + '"></div><div class="as-body">' + body + '</div><div class="as-comp"><div id="asAsk" class="as-ask" hidden></div><div id="asQuote" class="as-quote" hidden></div><div id="asAtt" class="as-att" hidden></div><input type="file" id="asF" multiple hidden data-change="asstFiles"><div class="as-crow"><textarea id="asM" rows="2" maxlength="4000" aria-label="Message to Claude" placeholder="Message Claude"></textarea><div class="as-tools"><div class="as-modewrap"><button type="button" class="as-chip" id="asMode" data-act="asstMode" aria-haspopup="menu" aria-expanded="false"></button><div class="as-menu" id="asMenu" role="menu" hidden></div></div>' + (V.isCustomer && V.isCustomer() ? '' : '<button type="button" class="as-mic" data-act="asstAttach" aria-label="Attach files for Claude" title="Attach files for Claude"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.5 9.5l-5.8 5.8a3.5 3.5 0 0 1-5-5l6.4-6.4a2.3 2.3 0 0 1 3.3 3.3l-6.3 6.3a1.2 1.2 0 0 1-1.7-1.7l5.6-5.6"/></svg></button>') + (SRec() ? '<button type="button" class="as-mic" id="asMic" data-act="asstMic" aria-pressed="false" aria-label="Speak your message" title="Speak"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2.5" width="6" height="10" rx="3"/><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5"/></svg></button>' : '') + '<button type="button" class="as-send" data-act="asstSend" aria-label="Send" title="Send"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 16V4M5 9l5-5 5 5"/></svg></button></div></div></div>'; modeChip();
    comp();
    const b0 = panel.querySelector('.as-body'); enterNew(b0, true); if (b0) b0.scrollTop = b0.scrollHeight; toEnd(); tick(); paintUsage(); loadUsage();   // opens at the newest message
  }
  // how long Claude usually takes: the middle of the last finished chat jobs (asked to done), else a fixed guess; a big task is several times longer
  function etaMin(size) {
    const k = J() && J().K && J().K(), rows = k && Array.isArray(k.jobs) ? L().jobRows(k.jobs).filter(j => j.kind === 'chat' && j.status === 'done' && j.finishedAt && j.at) : [];
    const m = rows.slice(0, 8).map(j => (Date.parse(j.finishedAt) - Date.parse(j.at)) / 60000).filter(x => x > 0 && x < 120).sort((x, y) => x - y); const med = m.length ? m[Math.floor(m.length / 2)] : 0;
    const small = Math.min(15, Math.max(2, Math.round(med || 5))); return size === 'heavy' ? Math.max(8, small * 3) : small;
  }
  const etaText = size => { const n = etaMin(size); return size === 'heavy' ? 'Claude will be back in about ' + n + '-' + (n * 2) + ' minutes with a plan first, then the work in steps. Keep working: the progress shows here.' : 'Claude will be back in about ' + n + ' minute' + (n === 1 ? '' : 's') + '. Keep working: the reply shows here.'; };
  // speed (user, 30 Nov 2026: "click enter, make the chat immediately getting added"): the message is a bubble the moment Enter is pressed, with a working line while the
  // Assistant decides who answers; every path below then reuses that bubble (youBubble) instead of drawing its own after the routing call
  function youNow(note, box) { const a = st(); a.local = a.local || []; a.open = true; if (box) box.value = ''; const m = { who: 'you', text: note, at: hhmm(), ts: Date.now() };
    a.think = { who: 'claude', via: 'app', text: 'Reading your message…', typing: true, ts: Date.now() + 1 }; a.local.push(m, a.think); a.pre = m; a.sig = ''; paint(); return m; }
  const dropThink = () => { const a = st(); if (a.think) { a.local = (a.local || []).filter(x => x !== a.think); a.think = null; } };
  function youBubble(note, extra) { const a = st(); a.local = a.local || []; dropThink(); if (a.pre && a.pre.text === note) { const m = Object.assign(a.pre, extra || {}); a.pre = null; return m; }
    const m = Object.assign({ who: 'you', text: note, at: hhmm(), ts: Date.now() }, extra || {}); a.local.push(m); return m; }
  // DeepSeek runs inside the app: it answers from the records of the page the person is on and nothing is saved; the answer stays in this box.
  // routine text work (rewrite, summarise, reformat, extract) on what the person typed: DeepSeek answers at once; when it fails, the same request goes to Claude
  async function askRoutine(note, box, plan) {
    const a = st(); a.local = a.local || []; a.open = true; box.value = ''; const at = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    youBubble(note); const wait = { who: 'claude', via: 'deepseek', topic: W().topicOf(note) === 'Project' ? 'Writing help' : W().topicOf(note), text: 'DeepSeek is working on it…', typing: true }; a.local.push(wait); a.sig = ''; paint();
    try { const r = await root.FWBApi.post('/api/projects/' + S.project.id + '/assistant/do', { message: note.slice(0, 6000) }); wait.text = r.text + (r.notice ? '\n\n' + r.notice : ''); wait.typing = false; wait.actions = [{ label: 'Ask Claude to check this', act: 'asstEscalate', attrs: { t: ('Check and improve this answer to "' + note.slice(0, 200) + '": ' + r.text).slice(0, 560) } }]; }
    catch (e) { wait.typing = false; let sent = false; try { sent = await V.askClaude(note.slice(0, 560), { title: note.slice(0, 80) }); } catch (e2) { sent = false; }
      wait.who = sent ? 'claude' : 'bad'; wait.text = sent ? 'DeepSeek could not do this one (' + String(e.message || 'no answer').replace(/\.$/, '') + '), so I passed it to Claude.' : 'DeepSeek could not do this: ' + (e.message || 'try again'); if (!sent) wait.actions = [{ label: 'Ask Claude', act: 'asstEscalate', attrs: { t: note.slice(0, 560) }, primary: true }]; }
    a.sig = ''; paint();
  }
  async function askDeepSeek(note, box, plan) {
    const a = st(); a.local = a.local || []; a.open = true; box.value = ''; const at = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (!(plan && plan.quiet)) youBubble(note); const wait = { who: 'claude', via: 'project', text: 'Project AI is looking it up in the project records…', typing: true }; a.local.push(wait); a.sig = ''; paint();
    const askBody = { message: (plan && plan.intent && plan.intent.toLowerCase() !== note.toLowerCase() ? note + ' (meaning: ' + plan.intent + ')' : note).slice(0, 590), section: String(S.view || ''), task: plan && plan.route === 'help' ? 'app' : (plan && plan.task) || '', history: (a.local || []).filter(x => x.text && !x.typing && x !== wait && !(x.who === 'you' && x.text === note)).slice(-4).map(x => ({ who: x.who === 'you' ? 'you' : 'assistant', text: String(x.text).slice(0, 220) })), hint: (V.quickHint && V.quickHint(note)) || '' };
    try { let r; try { r = await root.FWBApi.post('/api/projects/' + S.project.id + '/ai/ask', askBody); } catch (e1) { if (!/could not be reached|took too long|not answering|failed/i.test(String(e1 && e1.message))) throw e1; wait.text = 'DeepSeek was slow, trying once more…'; a.sig = ''; paint(); r = await root.FWBApi.post('/api/projects/' + S.project.id + '/ai/ask', askBody); } wait.text = r.text + (r.notice ? '\n\n' + r.notice : ''); wait.typing = false; wait.who = 'claude'; wait.via = r.provider === 'claude' ? 'claude' : 'project'; wait.topic = W().topicOf(note, r.task); wait.from = W().fromLabels(r.sources); wait.actions = []; if (plan && plan.view && V[plan.view] && V[plan.view].html) wait.actions.push({ label: 'Open ' + (plan.label || plan.view), act: 'koOpen', attrs: { view: plan.view } });
      if (r.escalate) { wait.actions.push({ label: 'Ask Claude to look deeper', act: 'asstEscalate', attrs: { t: note.slice(0, 560) }, primary: true }); wait.text += '\n\nThe records did not settle it. Claude can read the documents in full: ' + etaText('small'); } }
    catch (e) { const why = e.message || 'try again'; wait.typing = false; wait.via = 'project';
      let sent = false; try { sent = await V.askClaude(note.slice(0, 560), { title: note.slice(0, 80) }); } catch (e2) { sent = false; }   // DeepSeek failed: the same question goes to Claude through the queue, so nobody is left with an error
      if (sent) { wait.who = 'claude'; wait.text = 'DeepSeek could not answer this one (' + why.replace(/\.$/, '') + '), so I passed it to Claude. Its steps and answer show here.'; }
      else { wait.who = 'bad'; wait.text = 'DeepSeek could not answer: ' + why + ' Press Ask Claude to send it to Claude instead.'; wait.actions = [{ label: 'Ask Claude', act: 'asstEscalate', attrs: { t: note.slice(0, 560) }, primary: true }]; } }
    a.sig = ''; paint();
  }
  // Ask Claude from a button on a page: the request goes to the same queue as a typed message (the page is its section); Claude picks it up through the connector and answers in this box.
  const COPY = {};   // the connector prompt of each request sent, for the Copy prompt button
  V.asstSay = (text, actions) => { const a = st(); a.local = a.local || []; a.open = true; a.local.push({ who: 'sys', text, actions }); a.sig = ''; paint(); };
  // o: { ref (the hand-off id), title, prompt (the short connector prompt), refresh (the page updates when the answer arrives) }
  V.askClaude = async (note, o) => { o = o || {}; if (!J() || J().guard()) return false; await J().post('/jobs', { kind: 'chat', note: String(note).slice(0, 590), ref: o.ref || String(Date.now()), section: String(S.view || '') });
    const ref = o.ref || ''; if (ref && o.prompt) COPY[ref] = o.prompt; J().load(true);
    V.asstSay('Your request was sent to Claude' + (o.title ? ': ' + o.title : '') + '. Your Claude takes it through the connector, usually within a few minutes. Its steps and its answer show here' + (o.refresh ? ', and the page updates when it arrives' : '') + '. If nothing starts, no Claude is running the queue right now: press Copy prompt, paste it in your own Claude chat, and the answer still comes back here.', ref && o.prompt ? [{ label: 'Copy prompt for Claude', act: 'asstCopyPrompt', attrs: { ref } }] : undefined);
    V.toast('Sent to Claude. The chat on the side shows its progress.', 4500); return true; };
  V.ACT.asstCopyPrompt = async a => { const p = COPY[a.getAttribute('data-ref')]; if (!p) { V.toast('That prompt is no longer here. Press the button again.', 4000, true); return; } V.toast((await V.claudeCopy(p)) ? 'Prompt copied. Paste it in your own Claude chat and send.' : 'This browser blocked copying.', 5000); };
  // what Claude cannot do is said before it starts: a deck's look is built into the Studio, Claude only changes its words and facts
  const LOOKQ = /\b(redesign|re-?style|layout|theme|font|colou?rs?|look and feel|nicer design)\b/i, DECKQ = /\b(deck|slides?|kick-?off)\b/i, lookNote = n => (LOOKQ.test(n) && DECKQ.test(n) ? ' Note: Claude changes the words and facts of the deck, not its look. The layout is built into the Studio, so it stays as it is.' : '');
  // one message with several asks: look-ups are answered at once from the records (DeepSeek), everything that changes something goes to Claude together as ONE request (one pick-up, one thread); the chat says what went where
  const LEVELS = ['simple', 'standard', 'advanced', 'complex', 'critical'];
  async function splitSend(note, plan, box) {
    const a = st(); a.local = a.local || []; a.open = true; box.value = ''; const at = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const looks = plan.parts.filter(p => p.route === 'lookup' || p.route === 'help'), works = plan.parts.filter(p => p.route === 'small' || p.route === 'heavy'), big = works.some(p => p.route === 'heavy');
    const where = p => (p.route === 'lookup' || p.route === 'help' ? 'answered here now' : p.route === 'heavy' ? 'Claude, a big one' : 'Claude');
    youBubble(note); a.local.push({ who: 'sys', ts: Date.now() + 1, text: 'I split this into ' + plan.parts.length + ' parts: ' + plan.parts.map((p, i) => (i + 1) + ') ' + p.text + ' (' + where(p) + ')').join('; ') + '.' }); a.sig = ''; paint();
    if (works.length) {
      const job = works.map((p, i) => (works.length > 1 ? (i + 1) + '. ' : '') + p.text).join('\n').slice(0, 4000);
      try { await J().post('/jobs', { kind: 'chat', note: job, ref: String(Date.now()), section: String(S.view || ''), size: big ? 'heavy' : 'small', tier: works.map(p => p.tier).filter(Boolean).sort((x, y) => LEVELS.indexOf(y) - LEVELS.indexOf(x))[0] || '' }); if (V.helper && V.helper.off() && V.ACT.helperOpen) V.ACT.helperOpen(); /* paused: the same click wakes the queue, so no second press is needed */ a.local.push({ who: 'sys', ts: Date.now() + 2, text: (big ? 'The Claude part is big, so Claude takes it as one request. ' : 'Claude takes the rest as one request. ') + (V.helper && V.helper.off() ? 'Claude is paused to save usage, so it waits: press Activate Claude and it starts at once.' : etaText(big ? 'heavy' : 'small')) + lookNote(note) + (big ? usageNote() : '') }); }
      catch (e) { a.local.push({ who: 'bad', ts: Date.now() + 2, text: 'The part for Claude could not be sent: ' + (e.message || 'try again') }); }
      J().load(true); a.sig = ''; paint();
    }
    for (const p of looks) await askDeepSeek(p.text, box, { route: p.route, task: p.task, view: p.view, label: '', intent: '', quiet: true });
    a.sig = ''; paint();
  }
  // ---- commands the Studio does itself (src/chatcmds.js): a page opens at once; a task or a Claude job waits for Do it; a draft is opened for the person to approve ----
  const CMDS = {}; const hhmm = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const navPages = () => { try { return V.navFor().flatMap(g => g.items.map(x => [x[0], x[1]])).filter(x => V[x[0]] && V[x[0]].html); } catch (e) { return []; } };
  const say = (text, actions) => { const a = st(); a.local = a.local || []; a.open = true; const m = { who: 'sys', ts: Date.now() + 1, text, actions }; a.local.push(m); a.sig = ''; paint(); return m; };
  function runCmd(c, note, box) {
    const a = st(); a.local = a.local || []; a.open = true; box.value = ''; a.local.push({ who: 'you', text: note, at: hhmm(), ts: Date.now() }); const id = 'c' + Date.now();
    if (c.type === 'nav') { V.go(c.view); say('Opened ' + c.label + '.'); return; }
    if (c.type === 'dock') { if (V.ACT.wfDock) V.ACT.wfDock({ getAttribute: k => (k === 'data-v' ? c.site : null) }); say('Opened ' + c.label + ' inside the Studio. Sign in there once. To ask ' + c.label + ' something, write for example “ask ' + c.site + ' for the latest prototype of this customer”: your Claude reads it through its connector and answers here.'); return; }
    if (c.type === 'task') { CMDS[id] = { c, m: say('Add this task to the project? \u201c' + c.title + '\u201d (To Do, assigned to you)', [{ label: 'Add task', act: 'asstCmdGo', attrs: { id }, primary: true }, { label: 'Cancel', act: 'asstCmdNo', attrs: { id } }]) }; return; }
    if (c.type === 'folder') { CMDS[id] = { c, m: say('Add the folder \u201c' + c.name + '\u201d on Training guides? Then move guides and videos into it with Move to folder in their \u2026 menu.', [{ label: 'Add folder', act: 'asstCmdGo', attrs: { id }, primary: true }, { label: 'Cancel', act: 'asstCmdNo', attrs: { id } }]) }; return; }
    if (c.type === 'job') { CMDS[id] = { c, m: say('I can start this now: ' + c.label + '. Your Claude does it through the connector and its progress shows here.', [{ label: 'Do it', act: 'asstCmdGo', attrs: { id }, primary: true }, { label: 'Cancel', act: 'asstCmdNo', attrs: { id } }]) }; return; }
    if (c.type === 'scope') { scopePlan(c, id); return; }
    if (c.type === 'tasks') { tasksPlan(c, id); return; }
    if (c.type === 'check') { projectCheck(false); return; }
    if (c.type === 'checkfreq') { setFreq(c.freq); return; }
    if (c.type === 'draft') { I().load(['ai']); const d = I().list('ai').filter(x => x.task === c.task).sort((x, y) => String(y._created || '').localeCompare(String(x._created || '')))[0];
      say(d ? 'The latest ' + c.label + ' is ' + (d.status === 'approved' ? 'already approved' : 'a draft') + ' (v' + (d.version || 1) + '). Read it and press Approve in the window that opens: approving is always your click.' : 'There is no ' + c.label + ' draft yet. Ask me to make one, for example \u201cmake the ' + c.label + '\u201d.', d ? [{ label: 'Open and approve', act: 'aiOpen', attrs: { id: d.id }, primary: true }] : []); }
  }
  V.ACT.asstCmdGo = el => V.busy(el, async () => { const id = el.getAttribute('data-id'), x = CMDS[id]; if (!x) return; delete CMDS[id]; x.m.actions = [];
    if (x.c.type === 'job') { if (J().guard()) { CMDS[id] = x; return; } const out = await J().post('/jobs', x.c.job); say(out && out.duplicate ? 'Claude already has this request; its progress shows here.' : 'Sent to Claude: ' + x.c.label + '.'); return; }
    if (x.c.type === 'folder') { const G = V.guidesLogic, r = G && G.folders ? G.folders.add(S.ws.guideFolders, x.c.name, F.uid('gf')) : null; if (!r || !r.ok) { say(r ? r.error : 'The Training page is not loaded, so the folder was not made.'); return; }
      S.ws.guideFolders = r.store; F.changed('Guide folder added', x.c.name); say('Added the folder \u201c' + x.c.name + '\u201d on Training guides.', [{ label: 'Open Training guides', act: 'koOpen', attrs: { view: 'guides' } }]); return; }
    if (x.c.type === 'task') { const tid = I().uid('t'); await I().put('task', tid, { title: x.c.title.slice(0, 200), type: 'Internal Action', status: 'To Do', priority: 'Medium', owner: (S.user && S.user.email) || '', src: { type: 'manual', label: 'From the Assistant chat' } });
      say('Added the task \u201c' + x.c.title + '\u201d.', [{ label: 'Undo', act: 'asstCmdUndo', attrs: { id: tid } }, { label: 'Open Tasks', act: 'koOpen', attrs: { view: 'tasks' } }]); }
  });
  // module scope through the server's action layer (work/server/_actions.mjs): a dry run shows what changes, Confirm runs that exact plan, the saved record is read back, Undo puts it back.
  // The page sends the state flows of the imported configuration with their design, because only the page has that configuration.
  const asstMods = () => { try { return F.allModules().filter(Boolean).map(m => ({ name: m.name, label: m.label })); } catch (e) { return []; } };
  const scopeBody = c => { const extraFlows = []; c.modules.forEach(n => (F.flowsForModule(n) || []).forEach(f => { if (f.origin !== 'existing' || f.edited) return; const m = F.flowModel(f.id); if (m) extraFlows.push({ id: f.id, name: f.name, module: n, enabled: f.enabled !== false, model: m }); }));
    return { modules: c.modules, inScope: c.inScope, flows: c.flows, requirements: c.requirements, known: asstMods(), extraFlows, fromPage: true }; };
  const actUrl = n => '/api/projects/' + S.project.id + '/actions/' + n;
  const reply = (text, actions, topic) => { const m = say(text, actions); m.who = 'claude'; m.via = 'app'; if (topic) m.topic = topic; st().sig = ''; paint(); return m; };   // a plan or a result reads as an answer (left, not a centred note)
  // one flow for every action: preview (nothing written), Confirm runs exactly that preview, the result says what was read back, Undo puts it back
  const ACTS = { scope: { body: scopeBody, page: ['modules', 'Modules'], reload: () => F.reloadSection('workshop'), check: 'the module names', topic: 'Scope & modules' },
    tasks: { body: c => ({ filter: c.filter, set: c.set }), page: ['tasks', 'Tasks'], reload: () => I().load(['task'], true), check: 'the tasks and the names', topic: 'Tasks' },
    addtasks: { body: c => c.body, page: ['tasks', 'Tasks'], reload: () => I().load(['task'], true), check: 'the rows', topic: 'Tasks' } };
  const scopePlan = (c, id) => actPlan('scope', c, id), tasksPlan = (c, id) => actPlan('tasks', c, id);
  async function actPlan(name, c, id) {
    const A = ACTS[name], m = reply('Checking what this changes…', null, A.topic);
    try {
      if (F.hasUnsaved()) await F.flush(); if (F.hasUnsaved()) throw new Error('your latest edits are not saved yet. Wait for Saved at the top, then ask again.');
      const body = A.body(c), r = await root.FWBApi.post(actUrl(name), body), p = r.plan;
      m.text = (c.note ? c.note + '\n' : '') + [r.token ? 'This will change: ' + p.summary + '.' : 'Nothing to change.'].concat(p.consequences.map(x => '• ' + x), (p.unknown || []).length ? ['• Not found in this project: ' + p.unknown.join(', ') + '.'] : []).join('\n')
        + (r.token ? '\n\nNothing changes until you press Confirm' + (spoke ? ' (you spoke this, so check ' + A.check + ')' : '') + '. You can undo it afterwards.' : '');
      if (r.token) { CMDS[id] = { name, body, token: r.token, m }; m.actions = [{ label: 'Confirm', act: 'asstScopeGo', attrs: { id }, primary: true }, { label: 'Cancel', act: 'asstCmdNo', attrs: { id } }].concat(c.claude ? [{ label: 'Let Claude read it instead', act: 'asstEscalate', attrs: { t: c.claude } }] : []); }
    } catch (e) { m.who = 'bad'; m.text = 'Could not prepare this change: ' + (e.message || 'try again'); }
    spoke = false; st().sig = ''; paint();
  }
  const afterAction = async name => { try { await ACTS[name].reload(); } catch (e) { /* the page reloads it on the next open */ } };
  V.ACT.asstScopeGo = el => V.busy(el, async () => { const id = el.getAttribute('data-id'), x = CMDS[id]; if (!x) return; delete CMDS[id]; x.m.actions = []; const A = ACTS[x.name];
    let r; try { r = await root.FWBApi.post(actUrl(x.name), Object.assign({}, x.body, { token: x.token })); } catch (e) { say('Nothing was changed: ' + (e.message || 'try again')); return; }
    await afterAction(x.name);
    reply(r.verified ? 'Done and checked: ' + r.summary + '. The saved project was read back and matches.' : (r.done ? 'Saved, but not everything matched when read back: ' : 'Nothing was saved: ') + r.checks.filter(k => !k.ok).map(k => k.what).join('; ') + '. Please check the ' + A.page[1] + ' page before relying on it.',
      (r.undoId ? [{ label: 'Undo', act: 'asstScopeUndo', attrs: { id: r.undoId, n: x.name } }] : []).concat([{ label: 'Open ' + A.page[1], act: 'koOpen', attrs: { view: A.page[0] } }]), A.topic); });
  V.ACT.asstScopeUndo = el => V.busy(el, async () => { const id = el.getAttribute('data-id'), name = el.getAttribute('data-n') || 'scope'; if (!id) return; el.disabled = true;
    let r; try { r = await root.FWBApi.post(actUrl('undo'), { id }); } catch (e) { say('Could not undo: ' + (e.message || 'try again')); return; }
    await afterAction(name); reply(r.verified ? r.summary + '. Checked: the project is back as it was.' : r.summary + ', but the read-back did not match. Please check the ' + ACTS[name].page[1] + ' page.', null, ACTS[name].topic); });
  // attachments: files go to the project's team-only files (category chat_attachment) and the message to Claude names them with their ids; Claude reads them with
  // project_jobs action file_urls. Project AI and DeepSeek cannot read files, so a message with attachments always goes to Claude.
  const attPaint = () => { const el = document.getElementById('asAtt'), fs = st().files || []; if (!el) return; el.hidden = !fs.length;
    el.innerHTML = fs.map((f, i) => '<span class="as-attf' + (f.id ? '' : ' up') + '">' + esc(f.name) + (f.id ? '' : ' (uploading…)') + '<button type="button" data-act="asstUnattach" data-i="' + i + '" aria-label="Remove ' + esc(f.name) + '">×</button></span>').join(''); };
  V.ACT.asstAttach = () => { const f = document.getElementById('asF'); if (f) f.click(); };
  V.ACT.asstUnattach = el => { const a = st(); a.files = (a.files || []).filter((x, i) => i !== Number(el.getAttribute('data-i'))); attPaint(); };
  V.ACT.asstFiles = async el => { const a = st(), list = Array.from(el.files || []).slice(0, 5); el.value = ''; a.files = a.files || [];
    for (const file of list) { const x = { name: file.name, file }; a.files.push(x); attPaint();   // the File stays in the page so a tracker can be read here at once
      try { const rec = await root.FWBApi.uploadFile(S.project.id, file, 'chat_attachment', { from: 'assistant' }); x.id = rec && (rec.id || rec.fileId); if (!x.id) throw new Error('the file was not saved'); }
      catch (e) { a.files = a.files.filter(y => y !== x); V.toast('Could not attach ' + file.name + ': ' + (e.message || 'try again'), 6000, true); } attPaint(); } };
  const attNote = () => { const fs = (st().files || []).filter(f => f.id); return fs.length ? '\nAttached files (read each with project_jobs action file_urls, fileId): ' + fs.map(f => f.name + ' (fileId ' + f.id + ')').join('; ') : ''; };
  // a tracker (Excel or CSV) with "add these as tasks" is read right here: the header row and the columns are found by their names (src/trackerlogic.js), the server previews the new tasks
  // (duplicates skipped, owners checked) and Confirm creates them with Undo. "as test cases" opens the UAT import with the file. A layout it cannot read goes to Claude, which reads anything.
  const TASKQ = /\b(add|create|import|make|turn|convert|log|put|load|raise|track)\b[^]*\b(tasks?|to-?dos?|action items?|actions)\b|\b(tasks?|action items?)\b[^]*\b(from|out of)\b/i, TESTQ = /\btest ?cases?\b/i;
  async function trackerTo(f, note, claudeNote) {
    const T = V.trackerLogic, a = st(), id = 'c' + Date.now(); a.local = a.local || []; a.open = true; a.local.push({ who: 'you', text: note + ' [' + f.name + ']', at: hhmm(), ts: Date.now() });
    if (TESTQ.test(note) && !/\btasks?\b/i.test(note)) { if (V.ACT.utcImport && V.ACT.utcFile) { V.go('uat'); V.ACT.utcImport(); V.ACT.utcFile({ files: [f.file] }); reply('Opened the UAT test case import with ' + f.name + ': check the matched columns and the preview, then press Import.', null, 'UAT'); return true; } return false; }
    let sheets; try { sheets = await V.readSheets(f.file); } catch (e) { return false; }
    const best = Object.entries(sheets).map(([n, rows]) => ({ n, rows, hdr: T.findHeaderRow(rows) })).filter(x => x.hdr >= 0).map(x => Object.assign(x, { map: T.suggestMap(x.rows[x.hdr]) })).map(x => Object.assign(x, T.toTasks(x.rows, x.hdr, x.map))).sort((p, q) => q.tasks.length - p.tasks.length)[0];
    if (!best || !best.tasks.length) { reply(best ? 'Every row in ' + f.name + ' is already closed (' + best.closed + '), so there is nothing to add.' : 'I could not find a column that looks like a task in ' + f.name + ', so Claude reads it instead.', null, 'Tasks'); return !!best; }
    const head = best.rows[best.hdr], label = k => (T.FIELDS.find(x => x[0] === k) || [k, k])[1], cols = Object.entries(best.map).map(([k, i]) => label(k) + ' ← “' + String(head[i]).trim() + '”').join(', ');
    const type = /\b(uat|test|defect|bug)/i.test(note + ' ' + f.name + ' ' + head.join(' ')) ? 'UAT Task' : /\b(issue|blocker)/i.test(note) ? 'Issue / Blocker' : 'Internal Action';
    const info = 'From ' + f.name + (Object.keys(sheets).length > 1 ? ', sheet “' + best.n + '”' : '') + '. Columns used: ' + cols + '. Other columns go into each task’s details.' + (best.closed ? ' ' + best.closed + ' row' + (best.closed > 1 ? 's' : '') + ' already closed in the tracker ' + (best.closed > 1 ? 'were' : 'was') + ' left out.' : '');
    await actPlan('addtasks', { body: { rows: best.tasks, type, source: f.name, known: asstMods() }, note: info, claude: claudeNote }, id); return true;
  }
  // a flow switch Claude asked for through the connector waits in the workshop (pendingFlowsOff), because only this page can read the imported configuration: it is applied when a team member opens the project
  function applyPending() {
    const p = S.ws && S.ws.pendingFlowsOff; if (!p || S.readonly) return; const mods = Object.keys(p).filter(k => p[k] === true); if (!mods.length) return; const done = [];
    mods.forEach(mod => { const ids = []; (F.flowsForModule(mod) || []).forEach(f => { if (f.origin !== 'existing' || f.edited) return; const e = F.editableFlow(f.id); if (e && e.enabled !== false) { e.enabled = false; e.offBy = 'pending'; ids.push(f.id); done.push(f.name); } }); p[mod] = { applied: ids }; });
    F.changed('State flows switched off (asked through Claude)', mods.join(', ')); if (done.length) reply('As asked through Claude, these state flows are now switched off in the design (kept, not deleted): ' + done.join(', ') + '. Undo the change in Claude, or switch them back on in the State flow builder.', null, 'Configuration');
  }
  // the project check (server action check): findings grouped by severity, each with what to do and a page to open. It also runs by itself, per person and project:
  // when the project opens or once a day (default), and it speaks only when there is a critical or high finding it has not shown before, so it is never noise. Off stops it.
  const SEVN = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low' }, FREQ = { open: 'each time you open the project', daily: 'once a day', off: 'never by itself' };
  const wKey = () => 'fwb.watch.' + S.project.id, wGet = () => { try { return JSON.parse(localStorage.getItem(wKey()) || '{}'); } catch (e) { return {}; } }, wSet = o => { try { localStorage.setItem(wKey(), JSON.stringify(Object.assign(wGet(), o))); } catch (e) { } if (!S.readonly) root.FWBApi.post(actUrl('watch'), { set: o }).catch(() => { }); };   // kept on the account too, so every browser agrees
  const freqBtns = () => Object.keys(FREQ).filter(f => f !== (wGet().freq || 'daily')).map(f => ({ label: 'Check ' + (f === 'off' ? 'never' : f === 'open' ? 'on open' : 'daily'), act: 'asstCheckFreq', attrs: { f } }));
  async function projectCheck(quiet) {
    let r; try { r = await root.FWBApi.post(actUrl('check'), {}); } catch (e) { if (!quiet) reply('The project check did not run: ' + (e.message || 'try again'), null, 'Project check'); return; }
    const all = r.groups.flatMap(g => g.items.map(x => Object.assign({ sev: g.sev }, x))), seen = new Set(wGet().seen || []);
    const fresh = all.filter(x => (x.sev === 'critical' || x.sev === 'high') && !seen.has(x.key)); wSet({ at: new Date().toISOString().slice(0, 10), seen: all.map(x => x.key) });
    if (quiet && !fresh.length) return;
    const show = quiet ? fresh : all, groups = ['critical', 'high', 'medium', 'low'].map(s => [s, show.filter(x => x.sev === s)]).filter(g => g[1].length);
    const text = !show.length ? 'Project check: nothing needs attention right now.' : (quiet ? 'Project check found something new.\n' : 'Project check: ' + r.total + ' finding' + (r.total > 1 ? 's' : '') + (r.why ? '. ' + r.why : '') + '\n')
      + groups.map(([s, xs]) => SEVN[s] + ' (' + xs.length + ')\n' + xs.slice(0, 5).map(x => '• ' + x.title + (x.action ? '. Do: ' + x.action : '')).join('\n') + (xs.length > 5 ? '\n• and ' + (xs.length - 5) + ' more' : '')).join('\n\n');
    const pages = navPages(), links = []; show.forEach(x => (x.links || []).forEach(l => { const pg = pages.find(p => p[0] === l.view); if (links.length < 3 && pg && !links.some(k => k.attrs.view === l.view)) links.push({ label: 'Open ' + pg[1], act: 'koOpen', attrs: { view: l.view } }); }));
    const fq = wGet().freq || 'daily'; reply(text + '\n\n' + (fq === 'off' ? 'It does not run by itself now; ask “check this project” any time.' : 'Runs by itself ' + FREQ[fq] + '; it speaks only about new critical or high findings.'), links.concat(freqBtns()), 'Project check');
  }
  function setFreq(f) { wSet({ freq: f }); reply('The project check now runs ' + FREQ[f] + (f === 'off' ? '. Ask “check this project” any time.' : ', and tells you only about new critical or high findings.'), null, 'Project check'); }
  V.ACT.asstCheckFreq = el => setFreq(el.getAttribute('data-f') || 'daily');
  let watchPid = '';
  function watchTick() { if (!team() || !S.project || !S.ws || watchPid === S.project.id) return; watchPid = S.project.id; const pid = S.project.id; setTimeout(() => { try { applyPending(); } catch (e) { /* optional */ } }, 3000);
    setTimeout(async () => { if (!S.project || S.project.id !== pid) return; try { const acc = await root.FWBApi.post(actUrl('watch'), {}); if (acc && Object.keys(acc).length) localStorage.setItem(wKey(), JSON.stringify(Object.assign(wGet(), acc))); } catch (e) { /* this browser's copy is used */ }
      const w = wGet(), f = w.freq || 'daily'; if (f === 'off' || (f === 'daily' && w.at === new Date().toISOString().slice(0, 10))) return; projectCheck(true); }, 6000); }   // after the page has settled; the account's settings win over this browser's
  V.ACT.asstCmdNo = el => { const id = el.getAttribute('data-id'), x = CMDS[id]; if (!x) return; delete CMDS[id]; x.m.actions = []; say('Cancelled. Nothing was changed.'); };
  V.ACT.asstCmdUndo = el => V.busy(el, async () => { const tid = el.getAttribute('data-id'); if (!tid || !I().get('task', tid)) { say('That task is already gone.'); return; } await I().del('task', tid); say('Removed the task again.'); });
  // voice (user, 16 Nov 2026): the mic turns speech into text in the message box with the browser's own speech service (Chrome or Edge); the person reads it and sends.
  // Windows + H (Windows dictation) works in the box too, in any browser.
  const SRec = () => (typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null);
  // recording (user, 13 Dec 2026, "let us know the system is capturing our voice, like a chat app"): while the mic is on, a bar above the box shows a
  // red dot, the time, a live sound level from the microphone and Done; the trash clears what was heard and keeps listening, and so does saying "clear that".
  // Accuracy: the language is chosen in the bar (kept on this computer), delivery terms are fixed after hearing and given to the browser as hints where it takes them (src/micwords.js).
  let rec = null, meter = null, micT = null, t0 = 0, base = '', kept = '', fin = '', cut = 0, nRes = 0;
  const MW = () => root.FWBMicWords || { TERMS: [], fix: t => t, isClear: () => false };
  const LANGS = [['en-IN', 'English (India)'], ['en-US', 'English (US)'], ['en-GB', 'English (UK)'], ['ar-SA', 'Arabic']];
  const micLang = () => { let v = ''; try { v = localStorage.getItem('fwb_mic_lang') || ''; } catch (e) { } if (v) return v; const nl = navigator.language || 'en-US'; let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { } return /^en/i.test(nl) && /Calcutta|Kolkata/.test(tz) ? 'en-IN' : nl; };
  const names = () => [S.project && S.project.name, S.project && S.project.customer].filter(Boolean);
  const TRASH = '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h12M8 6V4.5h4V6M6 6l.7 10h6.6L14 6M8.5 9v4.5M11.5 9v4.5"/></svg>';
  const recBar = () => { const L = micLang(), opts = LANGS.some(x => x[0] === L) ? LANGS : LANGS.concat([[L, L]]);
    return '<div class="as-rec" id="asRec" role="status" aria-live="polite"><button type="button" class="as-rec-x" data-act="asstMicClear" title="Clear what was heard and keep listening" aria-label="Clear what was heard">' + TRASH + '</button><span class="as-rec-dot" aria-hidden="true"></span><span class="as-rec-t" id="asRecT">0:00</span><span class="as-rec-w" id="asRecW" aria-hidden="true">' + '<i></i>'.repeat(16) + '</span><span class="as-rec-l" id="asRecL">Listening, speak now</span><select class="as-rec-lang" id="asRecLang" data-change="asstMicLang" aria-label="Speech language">' + opts.map(x => '<option value="' + esc(x[0]) + '"' + (x[0] === L ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</select><button type="button" class="as-rec-ok" data-act="asstMic">Done</button></div><p class="as-rec-tip" id="asRecTip">Say "clear that" to start again. Check the words, then press Send.</p>'; };
  const recEl = id => document.getElementById(id);
  const micTick = () => { if (!rec) return;
    if (!recEl('asRec')) { const row = document.querySelector('#asst .as-crow'); if (row) row.insertAdjacentHTML('beforebegin', recBar()); }   // a repaint of the panel puts the bar back
    const sec = Math.floor((Date.now() - t0) / 1000), T = recEl('asRecT'); if (T) T.textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
    const W = recEl('asRecW'); if (W && meter) { meter.a.getByteFrequencyData(meter.d); const bars = W.children; for (let i = 0; i < bars.length; i++) bars[i].style.transform = 'scaleY(' + (0.12 + meter.d[(i + 1) % meter.d.length] / 255 * 0.88).toFixed(2) + ')'; } };
  const meterOn = () => { const md = navigator.mediaDevices; if (!md || !md.getUserMedia || !(root.AudioContext || root.webkitAudioContext)) return;   // no meter: the bars keep their gentle idle motion
    md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(stream => { if (!rec) { stream.getTracks().forEach(t => t.stop()); return; }
      const C = new (root.AudioContext || root.webkitAudioContext)(), an = C.createAnalyser(); an.fftSize = 64; C.createMediaStreamSource(stream).connect(an); meter = { stream, C, a: an, d: new Uint8Array(an.frequencyBinCount) }; const el = recEl('asRec'); if (el) el.classList.add('live'); }).catch(() => { }); };
  const showTake = interim => { const box = recEl('asM'); if (!box) return; const t = MW().fix((base + kept + fin + (interim || '')).replace(/\s+/g, ' ').replace(/^\s+/, ''), names()); box.value = (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 4000); box.scrollTop = box.scrollHeight;
    const l = recEl('asRecL'); if (l) l.textContent = interim ? 'Hearing you' : 'Listening, speak now'; };
  const micOff = () => { if (rec) { const r = rec; rec = null; try { r.stop(); } catch (e) { } } clearInterval(micT); micT = null;
    if (meter) { try { meter.stream.getTracks().forEach(t => t.stop()); meter.C.close(); } catch (e) { } meter = null; }
    ['asRec', 'asRecTip'].forEach(id => { const el = recEl(id); if (el) el.remove(); });
    const b = recEl('asMic'); if (b) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); b.title = 'Speak'; } };
  V.ACT.asstMicClear = () => { kept = ''; fin = ''; cut = nRes; showTake(''); const l = recEl('asRecL'); if (l) l.textContent = 'Cleared, speak again'; const box = recEl('asM'); if (box) box.focus(); };
  V.ACT.asstMicLang = el => { try { localStorage.setItem('fwb_mic_lang', el.value); } catch (e) { } if (rec) { micOff(); V.ACT.asstMic(); } };
  V.ACT.asstMic = () => {
    if (rec) { micOff(); return; }
    const R = SRec(), box = recEl('asM'); if (!R || !box) { V.toast('This browser cannot turn speech into text. Use Chrome or Edge, or press Windows + H.', 6000, true); return; }
    const r = new R(); r.lang = micLang(); r.continuous = true; r.interimResults = true; r.maxAlternatives = 3;
    try { if (root.SpeechRecognitionPhrase && 'phrases' in r) r.phrases = MW().TERMS.concat(names()).map(t => new root.SpeechRecognitionPhrase(t, 5)); } catch (e) { }   // contextual hints, only in browsers that have them
    base = box.value ? box.value.replace(/\s*$/, ' ') : ''; kept = ''; fin = ''; cut = 0; nRes = 0;
    const best = x => x.isFinal ? Array.from(x).reduce((a, b) => (b.confidence || 0) > (a.confidence || 0) ? b : a, x[0]).transcript : x[0].transcript;
    r.onresult = e => { const res = Array.from(e.results); nRes = res.length; let f = '', interim = '';
      for (let i = cut; i < res.length; i++) { const w = best(res[i]); if (res[i].isFinal) { if (MW().isClear(w)) { kept = ''; f = ''; cut = i + 1; continue; } f += w; } else interim += w; }
      fin = f; showTake(interim); };
    r.onerror = e => { if (e.error === 'no-speech' && rec === r) return; micOff(); V.toast(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'The microphone is blocked. Allow it with the icon in the address bar, then press the mic again. Windows + H also types what you say.' : 'Speech to text stopped (' + e.error + '). Windows + H also types what you say.', 7000, true); };
    r.onend = () => { if (rec !== r) return; kept += fin; fin = ''; cut = 0; nRes = 0; try { r.start(); } catch (e) { micOff(); } };   // the browser stops after a pause; carry on until Done or Send
    try { r.start(); } catch (e) { V.toast('Could not start the microphone. Windows + H also types what you say.', 6000, true); return; }
    rec = r; spoke = true; t0 = Date.now(); const b = recEl('asMic'); if (b) { b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); b.title = 'Stop'; }
    micTick(); micT = setInterval(micTick, 90); meterOn(); box.focus();   // spoken words are read back before a change is sent
  };
  V.ACT.asstSend = a => V.busy(a, async () => {
    micOff();
    const box = document.getElementById('asM'), raw = box ? box.value.trim() : '', note = raw && st().quote ? ('Following up on "' + st().quote + '": ' + raw).slice(0, 4000) : raw; if (!note) { V.toast('Write your message first.', 3000, true); return; } if (J().guard()) return;
    st().quote = '';
    const k = J().K(), ask = k && Array.isArray(k.jobs) ? L().jobRows(k.jobs).find(j => j.status === 'needs_input') : null;   // when Claude has asked something, this box IS the answer
    if (ask) { const a3 = st(); a3.local = a3.local || []; const sent = { who: 'you', text: raw, at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), ts: Date.now(), pend: raw }; a3.local.push(sent); box.value = ''; a3.sig = ''; paint();   // your answer is a bubble at once
      try { await J().post('/jobs/' + encodeURIComponent(ask.id) + '/answer', { answers: [raw] }); } catch (e) { a3.local = a3.local.filter(x => x !== sent); box.value = raw; a3.sig = ''; paint(); throw e; } a3.sig = ''; J().load(true); V.toast('Sent. Claude will continue.', 3500); return; }
    if ((st().files || []).some(f => !f.id)) { V.toast('Wait until the files are attached, then send.', 4000, true); return; }
    if ((st().files || []).length) { const withFiles = (note + attNote()).slice(0, 4000), sheet = st().files.find(f => f.file && /\.(xlsx|xlsm|csv)$/i.test(f.name));
      const tried = !!(sheet && (TASKQ.test(note) || TESTQ.test(note)) && V.readSheets && V.trackerLogic);
      if (tried) { st().files = []; attPaint(); box.value = ''; if (await trackerTo(sheet, note, withFiles)) return; }   // a tracker: read here, previewed, confirmed
      st().files = []; attPaint(); await toClaude(withFiles, raw, { route: 'small' }, await liveClaude(), box, !tried); return; }   // any other file, or a layout it could not read: Claude reads it (your message already shows)
    if ((st().mode || 'auto') === 'auto' && V.chatCmd) { const c = V.chatCmd.match(note, { pages: navPages(), modules: asstMods(), today: new Date(), kickoffApproved: (F.doc('kickoff_pack') || {}).status === 'approved' }); if (c) { runCmd(c, note, box); return; } }
    if ((st().mode || 'auto') !== 'cl') { const q = V.quickFacts && V.quickFacts(note); if (q) { const a0 = st(); a0.local = a0.local || []; a0.open = true; box.value = ''; a0.local.push({ who: 'you', text: note, at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }); const r0 = { who: 'claude', via: 'app', topic: W().topicOf(note), text: q.text }; if (q.view && V[q.view] && V[q.view].html) r0.actions = [{ label: 'Open ' + ((navPages().find(p => p[0] === q.view) || [])[1] || q.view), act: 'koOpen', attrs: { view: q.view } }]; a0.local.push(r0); a0.sig = ''; paint(); return; } }   // an exact answer from the records: no AI, no wait
    let mode = st().mode || 'auto', plan = { route: mode === 'cl' ? 'small' : 'lookup', task: '', view: '' };
    youNow(note, box);   // your message shows now; who answers is decided after
    const liveP = mode === 'auto' ? liveClaude() : Promise.resolve(false);   // this person's Claude watcher runs: Claude answers in seconds, so in Auto it takes every question
    if (mode === 'auto') { const guess = { route: CHANGE.test(note) ? (BIGQ.test(note) ? 'heavy' : 'small') : 'lookup', task: '', view: '' };
      const routeP = root.FWBApi.post('/api/projects/' + S.project.id + '/assistant/route', { message: note.slice(0, 600), section: String(S.view || '') }).catch(() => null);   // the size decides who works: look-ups at once, changes by Claude
      // with the watcher on, every message goes to Claude anyway and the routing answer only sizes the job: it gets 1.5 s, not the 2-7 s it can take (measured live 30 Nov 2026)
      plan = (await ((await liveP) ? Promise.race([routeP, new Promise(r => setTimeout(r, 1500, null))]) : routeP)) || guess; }
    const live = mode === 'auto' && await liveP;
    if (!live && mode === 'auto' && Array.isArray(plan.parts) && plan.parts.length > 1) { await splitSend(note, plan, box); return; }   // several asks in one message: each goes to the right worker
    if (plan.route === 'unclear' && mode !== 'cl' && plan.question && (plan.options || []).length > 1) { const au = st(); au.local = au.local || []; au.open = true; box.value = ''; youBubble(note); au.local.push({ who: 'claude', text: plan.question, actions: plan.options.map(o => ({ label: o, act: 'asstQuick', attrs: { t: (note + ' (' + o + ')').slice(0, 590) } })) }); au.sig = ''; paint(); return; }   // not sure what is meant: one short question with tap answers, instead of a wrong guess
    if (!live && (mode === 'dsw' || (mode === 'auto' && plan.engine === 'deepseek'))) { await askRoutine(note, box, plan); return; }
    if (!live && (plan.route === 'lookup' || plan.route === 'help') && mode !== 'cl' && (mode === 'ds' || plan.engine !== 'claude')) { await askDeepSeek(note, box, plan); return; }
    const voice = spoke; spoke = false; const meant = meantOf(note, plan);
    // ask before acting (user, 24 Nov 2026): a change goes to Claude only after a Yes when the reading differs from the words, the words were spoken, or the change is risky; a plain question never waits
    if (mode === 'auto' && (plan.route === 'small' || plan.route === 'heavy') && (meant || voice || RISKY.test(note))) {
      const a1 = st(); a1.local = a1.local || []; a1.open = true; box.value = ''; youBubble(note); const id = 'p' + Date.now();
      PEND[id] = { note, raw, plan, live, m: say('I read this as: ' + (meant || note) + '. ' + (RISKY.test(note) ? 'This changes or sends something, so please check it first. ' : '') + 'Send it to Claude?', [{ label: 'Send to Claude', act: 'asstGo', attrs: { id }, primary: true }, { label: 'Edit', act: 'asstEdit', attrs: { id } }]) };
      return;
    }
    await toClaude(note, raw, plan, live, box, true);
  });
  // a change for Claude: the bubble shows at once, the job is written, and the chat says honestly when Claude starts
  const RISKY = /\b(send|e-?mail (the|to)|delete|remove all|sign-?off|approve|go-?live|production|invoice|price|fee)\b/i;
  const BIGQ = /\b(all|every|whole|entire|full|complete)\b[^]*\b(brd|guides?|deck|reports?|plan|documents?|modules?|test cases?|ftr|project)\b|\b(brd|deck|ftr|user guide|training guide|handover pack)\b/i;   // only when routing was cut short: a guess at a big job, so the notice says it takes minutes
  const meantOf = (note, plan) => (plan && plan.intent && plan.intent.toLowerCase().replace(/[^a-z0-9]/g, '') !== note.toLowerCase().replace(/[^a-z0-9]/g, '') ? plan.intent : '');
  let spoke = false; const PEND = {};
  async function toClaude(note, raw, plan, live, box, bubble) {
    const big = plan.route === 'heavy', meant = meantOf(note, plan); const a2 = st(); a2.open = true; a2.local = a2.local || [];
    const jobNote = (meant ? (note + '\n(Understood as: ' + meant + ')') : note + (V.quickHint && V.quickHint(note) ? '\n(Reading: ' + V.quickHint(note) + ')' : '')).slice(0, 4000);
    const sent = bubble ? youBubble(note, { pend: jobNote }) : null; if (sent) { if (box) box.value = ''; a2.sig = ''; paint(); }   // your message is a bubble at once (already, when Enter drew it); the job's own copy (same text as sent) replaces it
    try { await J().post('/jobs', { kind: 'chat', note: jobNote, ref: String(Date.now()), section: String(S.view || ''), size: big ? 'heavy' : 'small', tier: plan.tier || '' }); } catch (e) { if (sent) { a2.local = a2.local.filter(x => x !== sent); if (box) box.value = raw; } a2.sig = ''; paint(); throw e; }   // nothing was sent: the bubble goes and your words come back
    const paused = !live && V.helper && V.helper.off();
    // one line about the wait, never two: the watcher says "Claude starts in a few seconds" itself, and a paused queue shows its Activate Claude note on the request
    // a big task says so even with the watcher on (it takes minutes, not seconds), so nobody waits at the box wondering
    const txt = ((meant && bubble ? 'I read this as: ' + meant + '. ' : '') + (live || paused ? (big && live ? 'This is a big task: Claude plans it first, then does it in steps, so it takes a few minutes, not seconds. Keep working: every step shows here. ' : '') : (big ? 'This is a big task, so Claude takes it. ' : 'Claude takes this one. ') + etaText(big ? 'heavy' : 'small')) + lookNote(note) + (big ? usageNote() : '')).trim();
    if (txt) a2.local.push({ who: 'sys', ts: Date.now(), text: txt }); a2.sig = ''; J().load(true); paint();
  }
  V.ACT.asstGo = el => V.busy(el, async () => { const id = el.getAttribute('data-id'), x = PEND[id]; if (!x) return; if (J().guard()) return; delete PEND[id]; x.m.actions = [];
    const a = st(); const mine = [...(a.local || [])].reverse().find(m => m.who === 'you' && m.text === x.note && !m.pend); const meant = meantOf(x.note, x.plan);
    if (mine) mine.pend = (meant ? (x.note + '\n(Understood as: ' + meant + ')') : x.note + (V.quickHint && V.quickHint(x.note) ? '\n(Reading: ' + V.quickHint(x.note) + ')' : '')).slice(0, 4000);   // the bubble already shown goes once the job's copy arrives
    await toClaude(x.note, x.raw, x.plan, x.live && await liveClaude(), null, false); });
  V.ACT.asstEdit = el => { const id = el.getAttribute('data-id'), x = PEND[id]; if (!x) return; delete PEND[id]; x.m.actions = []; const box = document.getElementById('asM'); if (box) { box.value = x.raw; box.focus(); } say('Change the words and press Send. Nothing was sent to Claude.'); };
  // is this person's Claude watcher running? Checked only when they switched it on in this browser (no local-network check for anyone else); remembered for a minute
  let liveAt = 0, liveVal = false;
  async function liveClaude() { const W = root.FWBWatch; if (!W || !W.on || !W.on() || !W.alive) return false; if (Date.now() - liveAt < 60000) return liveVal; liveVal = await W.alive(); liveAt = Date.now(); return liveVal; }
  // a tapped answer to "what do you mean?" is sent as the message; "Ask Claude to look deeper" sends the same words to Claude as a job
  V.ACT.asstQuick = a => { const box = document.getElementById('asM'); if (!box) return; box.value = a.getAttribute('data-t') || ''; return V.ACT.asstSend(a); };
  V.ACT.asstEscalate = a => V.busy(a, async () => { const t = a.getAttribute('data-t') || ''; if (!t || J().guard()) return; const a2 = st(); a2.local = a2.local || []; a2.local.push({ who: 'you', text: t, at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), ts: Date.now(), pend: t }); a2.sig = ''; paint();
    await J().post('/jobs', { kind: 'chat', note: t, ref: String(Date.now()), section: String(S.view || ''), size: 'small' }); a2.local.push({ who: 'sys', ts: Date.now(), text: 'Sent to Claude. ' + etaText('small') }); a2.sig = ''; J().load(true); paint(); });
  // Enter sends the message; Shift+Enter makes a new line (changed 9 Nov 2026 at the user's request)
  document.addEventListener('keydown', e => { const t = e.target; if (t && t.id === 'asM' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); const b = document.querySelector('#asst .as-send'); if (b && !b.disabled) b.click(); } });
  V.ACT.asstPick = a => V.busy(a, async () => { const id = a.getAttribute('data-job'), v = a.getAttribute('data-v'); if (!id || !v || J().guard()) return; await J().post('/jobs/' + encodeURIComponent(id) + '/answer', { answers: [v] }); const a3 = st(); a3.sig = ''; J().load(true); });   // tapping an option answers like typing it
  // the mode: a chip under the message box that opens a small menu (Auto is the default)
  const MODES = [['auto', 'Auto', 'Picks the engine for you. While your Claude watcher runs, Claude answers everything in seconds; otherwise Project AI answers questions, DeepSeek does routine text work and Claude does changes. A change is read back to you first when the words were unclear, spoken or risky'], ['ds', 'Project AI', 'Answers from this project\'s records, instantly'], ['dsw', 'DeepSeek', 'Routine text work on what you paste: rewrite, summarise, reformat, extract'], ['cl', 'Claude', 'Claude reasons and does it, in any tab (about 5 minutes)']];
  function modeChip() { const c = document.getElementById('asMode'); if (!c) return; const m = MODES.find(x => x[0] === (st().mode || 'auto')) || MODES[0]; c.innerHTML = '<span class="as-dot ' + m[0] + '"></span>' + esc(m[1]) + '<svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8l5 5 5-5"/></svg>'; const mu = document.getElementById('asMenu'); if (mu) mu.innerHTML = MODES.map(x => '<button type="button" role="menuitemradio" aria-checked="' + (x[0] === m[0]) + '" class="as-mi' + (x[0] === m[0] ? ' on' : '') + '" data-act="asstPickMode" data-m="' + x[0] + '"><span class="as-dot ' + x[0] + '"></span><span><b>' + esc(x[1]) + '</b><small>' + esc(x[2]) + '</small></span></button>').join(''); }
  V.ACT.asstMode = () => { const mu = document.getElementById('asMenu'), c = document.getElementById('asMode'); if (!mu) return; mu.hidden = !mu.hidden; if (c) c.setAttribute('aria-expanded', String(!mu.hidden)); };
  V.ACT.asstPickMode = a => { st().mode = a.getAttribute('data-m') || 'auto'; modeChip(); const mu = document.getElementById('asMenu'); if (mu) mu.hidden = true; const c = document.getElementById('asMode'); if (c) c.setAttribute('aria-expanded', 'false'); };
  document.addEventListener('click', e => { const mu = document.getElementById('asMenu'); if (mu && !mu.hidden && !(e.target.closest && e.target.closest('.as-modewrap'))) mu.hidden = true; });
  V.ACT.asstSearch = () => { const a = st(); a.sq = !a.sq; if (!a.sq) a.q = ''; a.sig = ''; const s = document.querySelector('#asst .as-search'); if (s) { s.hidden = !a.sq; const i = document.getElementById('asQ'); if (a.sq && i) i.focus(); else if (i) i.value = ''; } paint(); };
  V.ACT.asstQuote = a => { const a1 = st(); a1.quote = String(a.getAttribute('data-q') || '').slice(0, 70); a1.sig = ''; paint(); const m = document.getElementById('asM'); if (m && a1.quote) m.focus(); };   // Reply under an answer: your next message says what it follows up on
  // the one Claude button (top bar): open the chat ready to type; the message carries the page you are on, so Claude works on it
  V.ACT.askClaude = () => { const a = st(); if (!a.open) { a.open = true; a.sig = ''; paint(); askUsage(); } setTimeout(() => { const m = document.getElementById('asM'); if (m) { const pg = (document.querySelector('.main h1') || {}).textContent || 'this page'; m.placeholder = 'What should Claude do on ' + pg.trim() + '? For example: export it as a document, analyse the file, update the solution.'; m.focus(); } }, 60); };
  // ---- the customer's Assistant (user, 30 Nov 2026: "no Claude assistant for customers; help them with Delivery Studio AI only, for their point of view") ----
  // Answers come from the customer's own project: quick facts from the records their browser holds (a real customer's browser only holds what they may see), else Delivery
  // Studio AI on the server with audience customer (POST /ai/ask leaves out every team-only document and record). No Claude, no jobs, no changes, no files. In the team's
  // Customer preview the quick facts are skipped, because a team member's browser holds team-only records too.
  const CSUGG = ['What is waiting for us?', 'What happens next and when?', 'What is the status of the BRD?'];
  function paintCust() {
    panel.hidden = tab.hidden = false; const a = st(); if (a.cinit !== S.project.id) { a.cinit = S.project.id; a.cl = []; } a.cl = a.cl || [];
    document.body.classList.toggle('asst-open', !!a.open); const tabH = FAB + '<span class="as-fab-t">Assistant</span>'; if (tab._h !== tabH) { tab._h = tabH; tab.className = ''; tab.innerHTML = tabH; tab.title = 'Ask about your project'; }
    const body = a.cl.length ? a.cl.map(m => '<section class="as-run"><div class="ki-feed as-feed">' + W().feed([m]) + '</div></section>').join('')
      : '<p class="as-empty">Ask about your project: what is waiting for you, what happens next, the plan dates, the BRD, UAT or training. Answers come from your project in Delivery Studio.</p><div class="as-sugg">' + CSUGG.map(q => '<button type="button" class="btn sm" data-act="custQuick" data-t="' + esc(q) + '">' + esc(q) + '</button>').join('') + '</div>';
    const bodyEl = panel.dataset.mode === 'cust' && panel.querySelector('.as-body');
    if (bodyEl) { if (bodyEl._b !== body) { bodyEl._b = body; morph(bodyEl, body); enterNew(bodyEl, false); bodyEl.scrollTop = bodyEl.scrollHeight; } return; }
    panel.dataset.mode = 'cust';
    panel.innerHTML = '<div class="as-head"><div class="as-t"><i class="as-logo" aria-hidden="true">' + SYM + '</i><span class="as-tt"><b>Assistant</b><small>Ask about your project</small></span></div><div class="as-hb"><button type="button" class="as-ib" data-act="asstToggle" aria-label="Close the assistant" title="Close"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 5l10 10M15 5L5 15"/></svg></button></div></div>'
      + '<div class="as-body">' + body + '</div><div class="as-comp"><div class="as-crow"><textarea id="asM" rows="2" maxlength="590" aria-label="Your question" placeholder="Ask about your project"></textarea><div class="as-tools">'
      + (SRec() ? '<button type="button" class="as-mic" id="asMic" data-act="asstMic" aria-pressed="false" aria-label="Speak your question" title="Speak"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2.5" width="6" height="10" rx="3"/><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5"/></svg></button>' : '')
      + '<button type="button" class="as-send" data-act="custSend" aria-label="Send" title="Send"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 16V4M5 9l5-5 5 5"/></svg></button></div></div></div>';
    const b0 = panel.querySelector('.as-body'); b0._b = body; enterNew(b0, true); b0.scrollTop = b0.scrollHeight;
  }
  V.ACT.custQuick = el => { const box = document.getElementById('asM'); if (!box) return; box.value = el.getAttribute('data-t') || ''; return V.ACT.custSend(el); };
  V.ACT.custSend = el => V.busy(el, async () => {
    micOff(); const box = document.getElementById('asM'), note = box ? box.value.trim() : ''; if (!note) { V.toast('Write your question first.', 3000, true); return; }
    const a = st(); a.open = true; a.cl = a.cl || []; box.value = ''; a.cl.push({ who: 'you', text: note, at: hhmm(), ts: Date.now() });
    const q = S.user.kind === 'customer' && !S.custPreview && V.quickFacts ? V.quickFacts(note) : null, pages = navPages().map(p => p[0]);
    if (q) { a.cl.push({ who: 'claude', via: 'app', topic: W().topicOf(note), text: q.text, actions: q.view && pages.includes(q.view) ? [{ label: 'Open the page', act: 'koOpen', attrs: { view: q.view } }] : [] }); paintCust(); return; }
    const wait = { who: 'claude', via: 'project', by: 'Delivery Studio AI', text: 'Looking it up in your project…', typing: true }; a.cl.push(wait); paintCust();
    const history = a.cl.filter(x => x !== wait && x.text && !x.typing).slice(-5, -1).map(x => ({ who: x.who === 'you' ? 'you' : 'assistant', text: String(x.text).slice(0, 220) }));
    try { const r = await root.FWBApi.post('/api/projects/' + S.project.id + '/ai/ask', { message: note.slice(0, 590), section: String(S.view || ''), audience: 'customer', history });
      wait.text = r.text + (r.escalate && !/project team/i.test(r.text) ? '\n\nYour project records do not settle this one: your Facilio project team can answer it.' : ''); wait.typing = false; wait.topic = W().topicOf(note, r.task); wait.from = W().fromLabels(r.sources); }
    catch (e) { wait.typing = false; wait.who = 'bad'; wait.text = 'Delivery Studio AI could not answer just now (' + String(e.message || 'try again').replace(/\.$/, '') + '). Try again in a moment, or ask your Facilio project team.'; }
    paintCust();
  });
  V.ACT.asstToggle =() => { const a = st(); a.open = !a.open; a.sig = ''; paint(); if (a.open) askUsage(); };
  V.ACT.asstUsage = () => { askUsage(); };
  document.addEventListener('input', e => { if (e.target && e.target.id === 'asM') { e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 140) + 'px'; } });   // the message box grows with the text
  document.addEventListener('input', e => { if (e.target && e.target.id === 'asQ') { st().q = e.target.value; st().sig = ''; paint(); } });
  V.assistantPaint = paint;
  V.asstViewOf = j => { const m = /Tab:\s*([a-z_]{2,24})\s*$/i.exec(String(j.summary || '')); if (m && V[m[1].toLowerCase()] && V[m[1].toLowerCase()].html) return m[1].toLowerCase(); return OPEN[j.kind] ? OPEN[j.kind][0] : ''; };   // the tab a finished job belongs to (the sidebar dot)
  setInterval(() => {   // every two seconds: keep the panel in step with the project that is open; ask for the jobs list now and then
    try { watchTick(); } catch (e) { /* the check is optional */ }
    // while Claude has a request of this project in hand the answer is fetched every 2 s, not every 14 s (a reply waited up to 14 s on the server, measured live 30 Nov 2026); idle, it stays 14 s.
    // A request left waiting for hours (Claude paused) goes back to the slow check.
    try { ticks++; if (team() && J()) { const k = J().K(), busy = Array.isArray(k.jobs) && k.jobs.some(j => j.status === 'claimed' || (['waiting', 'needs_input'].includes(j.status) && Date.now() - Date.parse(j.requestedAt || j.at || 0) < 15 * 6e4)); if (k.pid !== S.project.id || !k.jobs) J().load(false); else if (!k.loading && ((busy && !document.hidden) || (ticks % 7 === 0 && st().open))) J().load(true); } paint(); } catch (e) { /* the panel is optional: never break a page */ }
  }, 2000);
  // every Claude button shares J.post('/jobs'): when a request is sent the Assistant opens at once, so the person sees it was taken, what was asked, and how long it has waited
  V.asstRequested = () => { if (!team()) return; const a = st(); a.open = true; a.sig = ''; paint(); const b = panel && panel.querySelector('.as-body'); if (b) b.scrollTop = b.scrollHeight; };
})(typeof window !== 'undefined' ? window : globalThis);
