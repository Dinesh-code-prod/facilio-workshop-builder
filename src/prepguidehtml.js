/* Pre-session guide as one self-contained HTML file the team e-mails to the customer before the requirement sessions (user, 1 Dec 2026: "a html guide before the
   requirement session which can help the customer"; the customer pages are switched off, so this is how the customer gets them). It joins what already exists:
   the Learn & Prepare text (kept here and read by src/prepare.js), the session plan (src/sessionhtml.js), the standard module guides of the modules in scope (src/guidelib.js:
   what it is for, who should join, what to bring, the questions we will ask) and what the contract review says (document contract_prep). Nothing is invented.
   Pure code (tests/prep_guide_html.mjs). build(d) is the whole page. */
(function (root) {
  'use strict';
  const arr = x => (Array.isArray(x) ? x : []);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const K = () => root.FWBKickoffDeck || (typeof require === 'function' ? require('./kickoffhtml.js') : null);
  const SH = () => root.FWBSessionHtml || (typeof require === 'function' ? require('./sessionhtml.js') : null);
  const STAGES = [
    ['Kick-off', 'We agree the goals, the people and the plan. You confirm who joins which session.'],
    ['Requirement sessions', 'Workshops where you show us how work is done today. You confirm what we heard.'],
    ['Design and configuration', 'We set Facilio up from what you confirmed. You review the design and the forms.'],
    ['Testing and go-live', 'Your team tries the real scenarios (UAT) and signs off. Then we go live together.'],
    ['Support and handover', 'We stay close while your team settles in, then hand over the guides and the support route.']
  ];
  const CHECK = [
    'Read the topic of the session in the Workshop Schedule.',
    'Bring the people who do this work every day, not only managers.',
    'Collect examples: a recent work order, a form, a report, a spreadsheet.',
    'Write down what goes wrong today. This is the most useful input we get.',
    'Note who approves what, and how fast it must happen.',
    'After the session, check the summary we share and tell us what is wrong.'
  ];
  const BRING = [
    ['Sites and locations', 'The buildings, floors and areas you maintain.'],
    ['Assets', 'A list or export of equipment, with the fields you track.'],
    ['People and roles', 'Who raises requests, who works on them, who approves.'],
    ['Your process today', 'How a request becomes a closed job, even if it is on paper.'],
    ['Approvals and SLAs', 'Who signs off, and the response and fix times you promise.'],
    ['Reports you use', 'The reports and dashboards your managers look at.'],
    ['Vendors and teams', 'Contractors, crafts and shifts that take jobs.']
  ];
  const WORDS = [
    ['Work order', 'A job to be done, from the request to the closed record.'],
    ['Asset', 'A piece of equipment or a space you maintain.'],
    ['PPM', 'Planned preventive maintenance: jobs created on a schedule.'],
    ['Service request', 'A request raised by a tenant, guest or colleague.'],
    ['Stateflow', 'The steps a record moves through, such as Assigned, In progress, Closed.'],
    ['Role', 'What a person is allowed to see and do.'],
    ['SLA', 'The response and fix time you commit to.'],
    ['Approval', 'A decision someone must give before a record moves on.'],
    ['Form', 'The screen where information is captured.'],
    ['UAT', 'User acceptance testing: your team checks Facilio against real scenarios.']
  ];
  const css = '.pg-nav{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px}.pg-nav a{text-decoration:none}.pg-card{background:#fff;border:1px solid #DCE4F3;border-radius:14px;padding:20px 22px}'
    + '.pg-hd{background:#1D1A5E;border-radius:14px;padding:24px 22px}.pg-hd h1,.pg-hd p{color:#fff!important}.pg-hd .meta{color:#C9DCFF!important;font-size:14px}'
    + '.pg-steps{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:10px}.pg-steps li{display:flex;gap:12px;align-items:flex-start}.pg-n{flex:none;width:28px;height:28px;border-radius:50%;background:#0024D6;color:#fff;display:grid;place-items:center;font-weight:600;font-size:14px}'
    + '.pg-2{display:grid;grid-template-columns:1fr 1fr;gap:16px}@media(max-width:700px){.pg-2{grid-template-columns:1fr}}.pg-muted{color:#4A5784;font-size:14px}.pg-chk li{margin:4px 0}'
    + '.pg-mod{border-top:1px solid #DCE4F3;padding-top:14px;margin-top:14px}.pg-mod:first-of-type{border-top:0;margin-top:0;padding-top:0}dl.pg-w{margin:0}dl.pg-w dt{font-weight:600;margin-top:8px}dl.pg-w dd{margin:0;color:#4A5784;font-size:14px}'
    + '.pg-fp h3{font-size:18px;margin:16px 0 4px}.pg-fp ul{padding-left:20px}.pg-fp li{margin:3px 0}'
    + '.pg-shots{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin:6px 0 4px}.pg-shot{margin:0;border:1px solid #DCE4F3;border-radius:10px;overflow:hidden;background:#FAFAFA}.pg-shot img{display:block;width:100%;height:auto}.pg-shot figcaption{padding:6px 10px;font-size:13px;color:#4A5784}'
    + '.pg-vids{display:grid;gap:8px;margin:6px 0 4px}.pg-vid{display:flex;gap:12px;align-items:flex-start;padding:10px 12px;border:1px solid #DCE4F3;border-radius:10px;text-decoration:none;color:#192432}.pg-vid:hover{border-color:#0024D6}.pg-play{flex:none;width:28px;height:28px;border-radius:50%;background:#0024D6;color:#fff;display:grid;place-items:center;font-size:11px}.pg-vs{display:block;font-size:13px}'
    + '@media print{.pg-nav{display:none}.pg-card,.pg-hd{break-inside:avoid;-webkit-print-color-adjust:exact;print-color-adjust:exact}}';
  const ul = (l, f) => (arr(l).length ? '<ul class="pg-chk">' + arr(l).map(x => '<li>' + f(x) + '</li>').join('') + '</ul>' : '');
  const pair = x => '<b>' + esc(x[0]) + '</b>' + (x[1] ? ' <span class="pg-muted">' + esc(x[1]) + '</span>' : '');
  /** one module of the scope: its standard guide (what it is for, who should join, what to bring, the questions we will ask) and the contract's own questions for it */
  /** d.videos / d.vbase: the public Facilio videos (src/guidelib.js VIDEOS, opened on videos.facilio.com); d.shots: { moduleKey: [{ label, src }] } real Facilio screens as data: pictures, so the e-mailed file needs nothing from outside */
  const vidLink = (v, vb) => '<a class="pg-vid" href="' + esc(vb + v.p) + '" target="_blank" rel="noopener"><span class="pg-play" aria-hidden="true">&#9654;</span><span><b>' + esc(v.t) + '</b>' + (v.d ? ' <span class="pg-muted">' + esc(v.d) + '</span>' : '') + (v.s ? '<span class="pg-muted pg-vs">' + esc(v.s) + '</span>' : '') + '</span></a>';
  function moduleHtml(m, contractQs, d) {
    d = d || {}; const vids = arr(m.videos).map(k => (d.videos || {})[k]).filter(v => v && v.p).slice(0, 3); const shots = arr((d.shots || {})[m.key]).filter(x => x && /^data:image[/]/.test(String(x.src || '')));
    const qs = arr(m.form).flatMap(s => arr(s.questions).map(q => q.q)).filter(Boolean);
    return '<div class="pg-mod"><h3>' + esc(m.name) + '</h3>' + (m.tagline ? '<p class="pg-muted">' + esc(m.tagline) + '</p>' : '') + (arr(m.about)[0] ? '<p>' + esc(m.about[0]) + '</p>' : '')
      + '<div class="pg-2"><div><h4>Who should join</h4>' + ul(m.people, p => esc(Array.isArray(p) ? p[1] : p)) + '</div><div><h4>What to bring</h4>' + ul(m.bring, pair) + '</div></div>'
      + (shots.length ? '<h4>What it looks like in Facilio</h4><div class="pg-shots">' + shots.map(x => '<figure class="pg-shot"><img src="' + esc(x.src) + '" alt="' + esc(x.label) + '"><figcaption>' + esc(x.label) + '</figcaption></figure>').join('') + '</div>' : '')
      + (vids.length ? '<h4>Watch before the session</h4><div class="pg-vids">' + vids.map(v => vidLink(v, d.vbase || '')).join('') + '</div>' : '')
      + (qs.length ? '<h4>Questions we will ask</h4>' + ul(qs, esc) : '') + (arr(contractQs).length ? '<h4>From your contract</h4>' + ul(contractQs, x => esc(x.q || x)) : '') + '</div>';
  }
  /** d.forProject: the approved part Claude wrote for this contract, as HTML the page already made safe (V.md escapes the text); left out when there is none.
      d: { customer, project, consultant, sessionData (src/sessionhtml.js body data, optional), modules: [module guide objects], byModule: { key: [{ q }] }, contract: { scope, mine, out, assumed } } */
  function body(d) {
    const cust = d.customer || 'your team'; const sd = d.sessionData; const mods = arr(d.modules); const c = d.contract || {}; const by = d.byModule || {};
    const hasSess = sd && arr(sd.sessions).length; const hasCon = ['scope', 'mine', 'out', 'assumed'].some(k => arr(c[k]).length);
    const fp = String(d.forProject || ''); const nav = [['start', 'Start here'], fp && ['project', 'For your project'], hasSess && ['sessions', 'Your sessions'], ['ready', 'Get ready'], mods.length && ['modules', 'Your modules'], hasCon && ['contract', 'From your contract'], ['words', 'Words you will hear']].filter(Boolean);
    const con = (t, k, note) => (arr(c[k]).length ? '<div><h4>' + esc(t) + '</h4>' + (note ? '<p class="pg-muted">' + esc(note) + '</p>' : '') + ul(c[k], x => esc(x.text || x)) + '</div>' : '');
    return '<div class="pg-hd"><p class="meta">' + esc(cust) + ' × Facilio' + (d.project ? ' · ' + esc(d.project) : '') + '</p><h1>Before your requirement sessions</h1><p>What to read, who to bring and what we will ask, so every session is useful.</p></div>'
      + '<nav class="pg-nav" aria-label="Sections">' + nav.map(x => '<a href="#' + x[0] + '">' + esc(x[1]) + '</a>').join('') + '</nav>'
      + '<section class="pg-card" id="start"><h2>What Facilio is</h2><p>Facilio is where your team manages assets, work orders, planned maintenance, service requests, inspections and reports. This project sets it up around how <b>' + esc(cust) + '</b> works.</p>'
      + (d.videos && d.videos.tour && d.vbase ? '<div class="pg-vids">' + vidLink(d.videos.tour, d.vbase) + '</div>' : '')
      + '<h4>The road ahead</h4><ol class="pg-steps">' + STAGES.map((s, i) => '<li><span class="pg-n">' + (i + 1) + '</span><div><b>' + esc(s[0]) + '</b><div class="pg-muted">' + esc(s[1]) + '</div></div></li>').join('') + '</ol></section>'
      + (fp ? '<section class="pg-card pg-fp" id="project"><h2>For your project</h2>' + fp + '</section>' : '')
      + (hasSess ? '<section id="sessions"><style>' + SH().css + '</style>' + SH().body(sd) + '</section>' : '')
      + '<section class="pg-card" id="ready"><div class="pg-2"><div><h2>Before each session</h2>' + ul(CHECK, esc) + '</div><div><h2>What to bring</h2>' + ul(BRING, pair) + '</div></div></section>'
      + (mods.length ? '<section class="pg-card" id="modules"><h2>Your modules</h2><p class="pg-muted">The parts of Facilio in your project. Please read the one your session is about before it starts.</p>' + mods.map(m => moduleHtml(m, by[m.key], d)).join('') + '</section>' : '')
      + (hasCon ? '<section class="pg-card" id="contract"><h2>From your contract</h2><div class="pg-2">' + con('Included in your project', 'scope') + con('Your team is responsible for', 'mine', 'Please plan who does this and by when.') + con('Not part of this project', 'out', 'Tell us if you need any of it; it can become a change request.') + con('We are assuming', 'assumed', 'Tell us if any of this is not true.') + '</div></section>' : '')
      + '<section class="pg-card" id="words"><h2>Words you will hear</h2><dl class="pg-w">' + WORDS.map(w => '<dt>' + esc(w[0]) + '</dt><dd>' + esc(w[1]) + '</dd>').join('') + '</dl></section>'
      + '<p class="pg-muted">Questions at any time? Reply to this e-mail' + (d.consultant ? ' or ask ' + esc(d.consultant) : ' or ask your Facilio consultant') + ', or raise it in the next session.</p>';
  }
  function build(d) { return K().pageShell({ title: (d.customer || 'Customer') + ' × Facilio: Before your requirement sessions', css, body: '<main>' + body(d) + '</main>' }); }
  const api = { build, body, css, STAGES, CHECK, BRING, WORDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FWBPrepGuide = api;
})(typeof window !== 'undefined' ? window : globalThis);
