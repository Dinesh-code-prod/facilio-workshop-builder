/* Workshop plan page tools (view rsplan; the cards are drawn by src/sessionhtml.js, the sessions live in the planner document and are edited with the Requirement Session Planner drawer, src/planner.js):
   the bar (Add a session, Import a plan, Export to Excel, HTML or PDF), the guide on how to fill a session, and the drafts Claude made from an imported plan (apply to the plan, or replace it).
   Import: the person gives Claude a plan in any layout; the file is stored as a project file (category plan_source, team only) and a job import_workshop_plan asks Claude to read it
   and save a draft with the sessions (rules and checks: src/wsplanlogic.js, tests/workshop_plan.mjs). Nothing changes in the plan until a person applies the draft. */
(function (root) {
  'use strict';
  const F = root.FWB; const { S, esc } = F; const V = root.FWBViews; const ACT = V.ACT; const I = () => V.items; const SH = () => root.FWBSessionHtml; const LG = () => root.FWBWsPlan; const API = () => root.FWBApi;
  const ro = () => S.readonly || V.isCustomer();
  const slug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'project';
  const drafts = () => (I().list('ai') || []).filter(x => x.task === 'workshop' && x.content && !((F.doc('planner') || {}).appliedDrafts || []).includes(x.id)).map(x => ({ rec: x, plan: LG().parseDraft(x.content) })).filter(x => x.plan).sort((a, b) => String(b.rec._created || '').localeCompare(String(a.rec._created || ''))).slice(0, 3);
  const guide = () => '<details class="card wp-guide"><summary><b>How to fill a session</b><span class="small muted"> Each field and what it becomes in the plan</span></summary><div class="card-b"><ul class="wp-g">'
    + '<li><b>Title and workshop items</b> The session name and the modules it covers, for example "Work Order Management and Planned Maintenance".</li>'
    + '<li><b>Modules covered</b> Tick the modules in scope. They show as the session subtitle, and a module in no session is flagged.</li>'
    + '<li><b>Date, start time and duration</b> The date the customer should block. Leave the date empty for a session that only happens if needed.</li>'
    + '<li><b>Workshop details</b> One agenda point per line. Start a new group with the module name on its own line; the points under it are numbered through the whole session.</li>'
    + '<li><b>Required stakeholders</b> The roles you need in the room (not names): Head of Facilities, Technicians lead, Customer IT.</li>'
    + '<li><b>Preparation required</b> What the customer should bring or decide before the session, such as asset lists or approval rules.</li></ul>'
    + '<p class="small muted" style="margin:8px 0 0">The plan is a draft until you share it. Add a session with the button above; edit or copy one from its card. Export the plan to Excel, HTML or PDF, or import a plan you already have.</p></div></details>';
  /** the bar above the plan; d is the plan data (kickoff.js sessData) */
  function bar(d) {
    const ss = d.sessions || []; const pts = SH().rows(d).agenda.length; const w = ro();
    return '<div class="wp-bar"><div class="wp-l"><b>' + ss.length + ' session' + (ss.length === 1 ? '' : 's') + '</b><span class="muted small">' + pts + ' agenda point' + (pts === 1 ? '' : 's') + '</span></div><div class="wp-r">'
      + (w ? '' : '<button type="button" class="btn primary" data-act="newSession">+ Add a session</button><button type="button" class="btn" data-act="wpImport" title="Give Claude a plan in any layout: it builds the sessions for you to review">Import a plan</button>')
      + (ss.length ? '<span class="seg wp-exp" role="group" aria-label="Export the plan"><button type="button" data-act="exportPlan" title="The standard Facilio workshop-plan template, filled with these sessions">Excel</button>' + (w ? '' : '<button type="button" data-act="plEdOpen" data-from="' + ((F.doc('planner') || {}).exportEdit ? 'saved' : 'fresh') + '" title="Open the Excel in the Studio, change anything, then download it or save the edited copy to the project">Edit Excel</button>') + '<button type="button" data-act="koSessDl">HTML</button><button type="button" data-act="wpPdf">PDF</button></span><button type="button" class="btn" data-act="wpPrepGuide" title="One HTML file to e-mail to the customer before the sessions: the sessions, what to bring, the modules in scope and the questions from the contract">Pre-session guide</button>' : '') + '</div></div>';
  }
  // the part of the pre-session guide that follows this contract (user, 1 Dec 2026): Claude writes it (job prep_guide, AI task prepguide), a project owner approves it, the guide includes it
  const prepDrafts = () => (I().list('ai') || []).filter(x => x.task === 'prepguide' && x.content && x.status !== 'rejected').sort((a, b) => String(b._created || '').localeCompare(String(a._created || '')));
  const prepLatest = () => prepDrafts().find(x => x.status === 'approved') || null;
  const prepJob = () => { const J = V.studioJobs, k = J && J.K && J.K(); return k && k.pid === S.project.id ? (k.jobs || []).find(j => j.kind === 'prep_guide' && ['waiting', 'claimed'].includes(j.status)) : null; };
  const noRefs = t => String(t || '').replace(/\s?\[S\d+\]/g, '');   // the customer copy has no [S#] source marks
  function prepCard() {
    if (ro()) return ''; const l = prepDrafts(), d = l[0], ok = prepLatest(), job = prepJob(), owner = S.project.role === 'owner';
    const state = job ? 'Claude is writing it now. The draft shows here when it is saved.' : d && d.status === 'approved' ? 'Approved by ' + esc(d.approvedBy || 'the owner') + (d.approvedAt ? ' on ' + esc(V.fmtDate(String(d.approvedAt).slice(0, 10))) : '') + '. It is in the Pre-session guide.'
      : d ? 'Claude\'s draft is ready. Read it' + (owner ? ' and approve it' : '; a project owner approves it') + ' before it goes to the customer.' + (ok ? ' Until then the guide keeps the version approved earlier.' : '') : 'Ask Claude to write the part that follows this contract: the project in plain words, the modules and connected apps it names, what to prepare for each session, the customer\'s responsibilities and the open questions. You approve it before it goes out.';
    return '<div class="card wp-prep"><div class="card-h"><b>Pre-session guide: the part for this contract</b><span class="small muted">Added to the standard guide the customer gets</span></div><div class="card-b"><p class="small" style="margin:0 0 10px">' + state + '</p>'
      + (d ? '<details class="wp-prep-d"><summary class="small">Read ' + (d.status === 'approved' ? 'the approved text' : 'the draft') + '</summary><div class="small" style="margin-top:8px">' + (V.md ? V.md(noRefs(d.content)) : esc(noRefs(d.content))) + '</div></details>' : '')
      + '<div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap">' + (d && d.status !== 'approved' && owner ? '<button type="button" class="btn sm primary" data-act="wpPrepApprove" data-id="' + esc(d.id) + '">Approve</button>' : '')
      + (job ? '' : '<button type="button" class="btn sm' + (d ? '' : ' primary') + '" data-act="wpPrepAsk">' + (d ? 'Ask Claude again' : 'Ask Claude to write it') + '</button>') + '</div></div></div>';
  }
  function draftsCard() {
    const l = ro() ? [] : drafts(); if (!l.length) return prepCard();
    return prepCard() + '<div class="card wp-drafts"><div class="card-h"><b>Plans Claude built from your files</b><span class="small muted">Review them, then add them to the plan</span></div><div class="card-b">' + l.map(x => '<div class="ev-row" style="align-items:center;gap:8px"><span class="ev-t"><b>' + esc(x.rec.title || 'Imported plan') + '</b> <span class="xs muted">' + x.plan.sessions.length + ' session' + (x.plan.sessions.length === 1 ? '' : 's') + ' · ' + esc(V.fmtDate(String(x.rec._created || '').slice(0, 10))) + '</span><div class="xs muted">' + esc(x.plan.sessions.slice(0, 3).map(s => s.title).join(' · ')) + (x.plan.sessions.length > 3 ? ' …' : '') + '</div></span><button type="button" class="btn sm primary" data-act="wpApply" data-id="' + esc(x.rec.id) + '" data-m="add">Add to the plan</button><button type="button" class="btn sm" data-act="wpApply" data-id="' + esc(x.rec.id) + '" data-m="replace">Replace the plan</button></div>').join('') + '</div></div>';
  }
  V.wsplan = { bar, guide, draftsCard, mount() { I().load(['ai']); } };
  const download = (name, blob) => V.download(name, blob);

  // PDF: the HTML plan opens in its own tab, ready to print; the print dialog saves it as a PDF (the page hides the buttons and keeps each session on one page)
  ACT.wpPdf = () => { try { const w = window.open(URL.createObjectURL(new Blob([SH().build(Object.assign(V.planSessionData(), { edit: false }))], { type: 'text/html' })), '_blank'); if (!w) { V.toast('The browser blocked the new tab. Allow pop-ups for this site and try again.', 6000, true); return; } w.addEventListener('load', () => setTimeout(() => { try { w.print(); } catch (e) { /* the person can print the tab by hand */ } }, 400)); V.toast('In the print window choose "Save as PDF".', 6000); } catch (e) { V.toast('The PDF could not be prepared: ' + (e.message || 'error'), 6000, true); } };
  // Pre-session guide (user, 1 Dec 2026): one HTML file to e-mail to the customer before the sessions: the sessions, what to bring, the modules in scope and the contract's questions (src/prepguidehtml.js)
  V.prepGuideData = () => {
    if (V.msaQuestions) try { V.msaQuestions.refresh(); } catch (e) { /* the guide still builds without the contract questions */ }
    const L = root.FWBLearn || { MODS: [], BY: {}, forModule: () => null }; const sd = Object.assign(V.planSessionData(), { edit: false }); const cp = F.doc('contract_prep') || {}; const by = cp.byModule || {};
    const said = sd.sessions.map(x => [].concat(x.modules || [], x.items || [], x.itemsText || '', x.title || '').join(' ')).join(' ').toLowerCase();
    const keys = new Set(Object.keys(by).filter(k => (by[k] || []).length && L.BY[k]));
    sd.sessions.forEach(x => (x.modules || []).forEach(m => { const g = L.forModule(m); if (g) keys.add(g.key); }));
    L.MODS.forEach(m => { if ([m.name, m.short].some(n => n && said.includes(String(n).toLowerCase().replace(/s$/, '')))) keys.add(m.key); });   // sessions named by the module's words
    const fp = prepLatest();   // only an approved draft goes to the customer
    return { customer: S.project.customer, project: S.project.name, consultant: S.user && S.user.name, sessionData: sd, modules: L.MODS.filter(m => keys.has(m.key)), byModule: by, contract: cp.prepare || {}, forProject: fp && V.md ? V.md(noRefs(fp.content)) : '', videos: L.VIDEOS || {}, vbase: L.VBASE || '' };
  };
  ACT.wpPrepAsk = a => V.busy(a, async () => {
    const J = V.studioJobs; if (!J || J.guard()) return;
    const r = await J.post('/jobs', { kind: 'prep_guide', section: 'rsplan', note: 'Pre-session guide for ' + (S.project.customer || 'the customer') }); V.toast(r.duplicate ? 'That request is already waiting.' : 'Sent to Claude. Its draft shows here for you to read and approve.', 7000); J.load(true); V.render();
  });
  ACT.wpPrepApprove = a => V.busy(a, async () => {
    await API().post('/api/projects/' + S.project.id + '/ai/' + encodeURIComponent(a.getAttribute('data-id')) + '/decision', { decision: 'approve' }); await I().load(['ai'], true); V.toast('Approved. The Pre-session guide now includes it.', 5000); V.render();
  });
  // real Facilio screens for each module of the scope (the Facilio screens library, public/demokit/shots), put into the file so the e-mailed guide shows them offline
  const SHOTS = { wo: [['app-maintenance-maintenance-workorder-all', 'Work order list'], ['app-maintenance-maintenance-workorder-all-1101-overview', 'A work order']], asset: [['app-maintenance-asset-assets-all', 'Asset list'], ['app-maintenance-asset-assets-all-1201-overview', 'An asset']],
    ppm: [['app-maintenance-asset-assets-all-1201-overview-tabname-maintenance', 'Planned maintenance on an asset']], fsm: [['app-fsm-dispatch-dispatcher', 'Dispatcher console'], ['app-fsm-work-serviceorder', 'Service orders']],
    sr: [['app-maintenance-procurement-quote-all-3601-overview', 'A quote sent for approval']], vendor: [['app-maintenance-procurement-quote-all', 'Quotes']], budget: [['app-maintenance-procurement-invoice-all', 'Invoices']] };
  const shotsFor = async mods => { const out = {}; for (const m of mods) for (const [id, label] of SHOTS[m.key] || []) { try { const r = await fetch('demokit/shots/' + id + '.webp'); if (!r.ok) continue; const b = await r.blob(); const src = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(b); }); (out[m.key] = out[m.key] || []).push({ label, src }); } catch (e) { /* a missing picture leaves that screen out; the guide still builds */ } } return out; };
  ACT.wpPrepGuide = a => V.busy(a, async () => { try { const d = V.prepGuideData(); d.shots = await shotsFor(d.modules); V.download('before-your-sessions-' + F.slug(S.project.customer || 'customer') + '.html', new Blob([root.FWBPrepGuide.build(d)], { type: 'text/html' })); V.toast('Saved. Attach the file to your e-mail to ' + (S.project.customer || 'the customer') + (d.modules.length ? '' : '. No module of the scope was found in the sessions, so the module pages are left out') + '.', 7000); } catch (e) { V.toast('The guide could not be built: ' + (e.message || 'error'), 6000, true); } });
  ACT.wpImport = () => V.busy(null, async () => {
    const J = V.studioJobs; if (ro() || !J || J.guard()) return; const f = (await V.pickFile('.xlsx,.xlsm,.xls,.csv,.docx,.pdf,.txt,.md,.html,.htm,.eml,.png,.jpg,.jpeg'))[0]; if (!f) return;
    try { V.loading(true, 'Uploading ' + f.name + '…'); const rec = await API().uploadFile(S.project.id, f, 'plan_source', { from: 'workshop-plan' }); V.loading(false);
      const r = await J.post('/jobs', { kind: 'import_workshop_plan', section: 'rsplan', note: f.name, ref: rec.id }); V.toast(r.duplicate ? 'That request is already waiting.' : 'Sent to Claude. The plan it builds shows here as a draft for you to review.', 7000); J.load(true); }
    catch (e) { V.loading(false); V.toast(e.message || 'The file could not be sent', 7000, true); }
  });
  ACT.wpApply = a => V.busy(a, async () => {
    const rec = I().get('ai', a.getAttribute('data-id')); const plan = rec && LG().parseDraft(rec.content); const mode = a.getAttribute('data-m') === 'replace' ? 'replace' : 'add'; if (!plan) { V.toast('That draft could not be read as a plan.', 5000, true); return; }
    if (mode === 'replace' && !(await V.confirmDialog('Replace the plan', 'All ' + (F.doc('planner').sessions || []).length + ' sessions now in the plan are replaced by the ' + plan.sessions.length + ' in this draft. Sessions are not kept anywhere else.', 'Replace', true))) return;
    const d = F.doc('planner'); const r = LG().apply(d.sessions || [], plan, mode, F.uid); d.sessions = r.sessions; if (plan.planNotes.length) d.sessionPlanNotes = (mode === 'replace' ? [] : (d.sessionPlanNotes || [])).concat(plan.planNotes);
    d.appliedDrafts = (d.appliedDrafts || []).concat(rec.id); F.changed('Workshop plan imported', r.added + ' session' + (r.added === 1 ? '' : 's') + (mode === 'replace' ? ' (plan replaced)' : ' added'), { section: 'planner' }); V.toast(r.added + ' session' + (r.added === 1 ? '' : 's') + (mode === 'replace' ? ' now make up the plan.' : ' added to the plan.'), 5000);
  });
})(typeof window !== 'undefined' ? window : globalThis);
