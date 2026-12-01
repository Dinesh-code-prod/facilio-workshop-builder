/* The Team Guide film (user, 26 Nov 2026; plan docs/plans/GUIDE-FILMS-CLAUDE-AND-TEAM-PLAN-2026-11-26.md; retaken 2 Dec 2026 for the 1 Dec 2026 sidebar): how to
   create a project, every tab of the sidebar in menu order, the Pre-session guide, Jira, the Assistant and Otto in Teams, made like a screen recording of the
   real Studio (the demo project, Expanded sidebar): the mouse goes to the exact entry and button and clicks, the screen the click opens fades in, a few words
   beside the mouse say what it is for. Every tab is also a clip of its own (FWBFilms['tg-<page id>']) that the Team Guide shows under its stage. Pages switched
   off in src/features.js have no clip (the old ones are in archive/hidden-tabs/films/). Screens: public/films/team-guide/ (WebP, taken by tools/film-capture.mjs
   with tools/film-shots/team-guide.mjs, boxes in tools/film-shots/team-guide.pos.json) and two of the Contract intake film. */
(function (root) {
  'use strict';
  const K = root.FWBFilmKit, { C, fin, rr, tx, tick, cursor, fade, pulse, label, track } = K;
  // the sidebar entry of each page on its own screen (its top, in px; x 8, w 273, h 36; the next entry of an open group is 37 px lower) (team-guide.pos.json).
  // Each group's pages were taken with the menu at the same place, so the next tab of a group sits on the current screen 37 px below this one
  const NAV = { projdash: 198, lifecycle: 227, pmo: 231, governance: 268, changes: 305, statusrep: 342, trace: 379, msaintake: 270, intro: 307, onboarding: 270, workshop: 307, rstrans: 344,
    rschecks: 381, whiteboard: 270, solmap: 307, mockup: 344, slakpi: 381, flow: 270, modules: 307, roles: 344, notifications: 381, brd: 270, ftr: 273, delivery: 310, kpi: 347, guides: 426,
    golivehc: 393, handover: 430, soldoc: 467, resources: 471, docs: 508, claudesetup: 513, transfers: 550, webframe: 587, teamhelp: 517, whatsnew: 554, feedback: 591, privacy: 628,
    settings: 632, templates: 669 };
  const ROW = 37, nav = id => [8, NAV[id], 273, 36];
  // the page title's top left on its screen: after the click the mouse glides there, so the words sit on the page they explain (team-guide.pos.json; the BRD
  // page opens scrolled to its checks, so the mouse goes to Before approval)
  const AT75 = ['lifecycle', 'pmo', 'governance', 'changes', 'statusrep', 'trace', 'resources', 'docs', 'transfers', 'whatsnew', 'feedback', 'privacy'], SET = ['claudesetup', 'webframe', 'settings', 'templates'];
  const HEAD = { projdash: [328, 175], brd: [353, 85], teamhelp: [345, 92] };
  const head = id => { const p = HEAD[id] || (SET.includes(id) ? [609, 75] : AT75.includes(id) ? [345, 75] : [345, 93]); return [p[0], p[1], 360, 25]; };
  // where the camera looks for a page (default: the title); Facilio tools embeds sites that do not open on a copy, so it stays on the page's top
  const LOOK = { webframe: [900, 150, 760] };
  // what each tab is for, in the team's words: [part, group, what the group is for, pages]. A page is [id, the page as the menu names it, what it does,
  // clicks on it: [[where, the screen it opens, the words]]]; a beat object among the pages is a clip of its own that starts where the page before it ended
  const GROUPS = [
    ['Project', 'Home', 'Where the project stands', [['projdash', 'Dashboard', 'Where the project stands today, in numbers'], ['lifecycle', 'Project cycle', 'Every stage, closed only from real records']]],
    ['Project', 'PMO', 'Track the project: risks, changes, reports', [['pmo', 'PMO overview', 'Where you stand: risks, sign-offs, milestones'], ['governance', 'Governance & RAID', 'Sign-offs, risks, decisions, actions, minutes'],
      ['changes', 'Change Requests', 'Anything outside the signed scope', [[[970, 158, 161, 32], 'changes+', 'New change request', 'Never change the scope silently']]],
      ['statusrep', 'Status reports', 'Weekly and monthly reports from live records'], ['trace', 'Traceability & quality', 'Every requirement traced to design and tests']]],
    ['Discover and define', '1. Contract & plan', 'Agree what is delivered, by when and by whom', [
      ['msaintake', 'Contract intake', 'The signed MSA and order forms, read together', [[[1103, 136, 132, 32], 'contract-intake/docs.jpg', 'Upload the MSA', 'Then every amendment and order form'], [[1091, 136, 144, 32], 'contract-intake/analysed.jpg', 'Analyse contracts', 'Claude drafts the kick-off, plan and questions']]],
      ['intro', 'Kick-off, plan and schedule', 'The kick-off deck, the plan, the session schedule', [[[528, 197, 103, 40], 'introplan', 'Project plan', 'Import the Excel plan, or plan in Timeline & planning']]],
      { clip: 'tg-prepguide', clipTitle: 'Pre-session guide', clipSub: 'Claude writes the part for this contract; an owner approves it', d: 11.4, clicks: [
        { at: [636, 197, 171, 40], t: 1.1, then: 'prepguide', say: ['Requirement schedule', 'The sessions in order, with what each needs'] },
        { at: [347, 290, 139, 24], t: 4.4, say: ['Ask Claude to write it', 'The part for this contract; an owner approves it'], cam: [760, 260, 980] },
        { at: [1043, 104, 145, 32], t: 7.8, say: ['Pre-session guide', 'One HTML file to e-mail the customer'], cam: [900, 220, 980] }] }]],
    ['Discover and define', '2. Requirement sessions', 'Run the sessions; nothing said is lost', [['onboarding', 'Data onboarding', 'Facilio data templates, checked sheet by sheet'], ['workshop', 'Workshop room (live call)', 'Ask the prepared questions during the call'],
      ['rstrans', 'Transcripts & requirements', 'Claude finds the promises and asks; you confirm'], ['rschecks', 'Checks & validations', 'Confirm what reaches the BRD and test cases']]],
    ['Design and build', '3. Solution design', 'The solution, process by process', [['whiteboard', 'Process whiteboard', 'Draw the process with the customer'], ['solmap', 'Solution', 'The whole design per module, in one tree'],
      ['mockup', 'Mockup (Meteor)', 'Screens the customer sees before the build'], ['slakpi', 'KPIs & SLA', 'Service levels and KPIs for the BRD and FTR']]],
    ['Design and build', '3. Module design', 'How each module works', [['flow', 'State flow builder', 'Statuses, and who may press each button'], ['modules', 'Forms & templates', 'Modules and fields, from the requirements'],
      ['roles', 'Roles & access', 'Who can see and do what'], ['notifications', 'Notifications', 'Who is told what, and when']]],
    ['Design and build', '4. BRD & sign-off', 'Agree it and sign it', [['brd', 'BRD Draft', 'Drafted from confirmed requirements; you approve']]],
    ['Design and build', '5. UAT & FTR', 'Prove it works', [['ftr', 'FTR Report', 'Claude writes it; you check each result'], ['delivery', 'Build & test tracker', 'Build status, UAT test cases and issues'], ['kpi', 'KPI Workbooks', 'The workbooks the customer reports on']]],
    ['Launch and support', '6. Training guides', 'Leave the customer able to run it', [['guides', 'Guides & Videos', 'Ask Claude for user, UAT or training guides']]],
    ['Launch and support', '7. Go-live & handover', 'Go live, then hand over cleanly', [['golivehc', 'Go-live & hypercare', 'The go-live verdict, then issues after launch'], ['handover', 'Handover & Closure', 'Owners, support handover, lessons, close'],
      ['soldoc', 'Solution document', 'The client-ready description of what was built']]],
    ['Project', 'Files & links', 'Notes, links and the project folder', [['resources', 'Notes & Links', 'Notes and links kept with the project'], ['docs', 'Documents & Files', 'The project folder in SharePoint']]],
    ['Integrations & admin', 'Claude & tools', 'Connect Claude; approve what it read', [['claudesetup', 'Claude setup', 'Connect your own Claude, once'], ['transfers', 'Transfers', 'Approve what Claude read; start from a contract'],
      ['webframe', 'Facilio tools', 'Meteor, Comet and the support desk, inside the Studio'],
      { clip: 'tg-assistant', clipTitle: 'The Assistant', d: 8.4, clicks: [{ at: [1222, 662, 28, 28], t: 1.1, then: 'assistant', say: ['The Assistant', 'On every page, bottom right'], cam: [900, 330, 1000] },
        { at: [581, 521, 654, 44], t: 3.9, type: ['What is waiting on the customer?', [585, 524, 560, 38]], say: ['Ask in your own words', 'Answers at once; big work goes to Claude'], cam: [900, 400, 1000] }] }]],
    ['Integrations & admin', 'Help', 'Learn, ask, tell us', [['teamhelp', 'Team Guide', 'These films, tab by tab'], ['whatsnew', "What's new", 'What changed in the Studio, newest first'],
      ['feedback', 'Feedback', 'Tell the Studio team what to fix or add'], ['privacy', 'Privacy & data', 'What is kept, for how long, who can see it']]],
    ['Integrations & admin', 'Settings', 'Details, people, Jira and templates', [['settings', 'Project Settings', 'Details, people, the SharePoint folder'],
      { clip: 'tg-jira', clipTitle: 'Jira', clipSub: 'Link the project to its Jira project; Otto tells people about their issues', d: 11.2, clicks: [
        { at: [715, 158, 133, 40], t: 1.1, then: 'jira', say: ['People & access', 'The team, the customer and Jira'], cam: [900, 300, 1000] },
        { at: [903, 148, 140, 40], t: 4.3, type: ['RVT', [905, 150, 136, 36]], say: ['Jira project key', 'Jira sends its issue updates here; no Jira sign-in'], cam: [900, 220, 900] },
        { at: [1051, 164, 44, 24], t: 7.8, say: ['Save', 'Otto tells people about their Jira issues in Teams'], cam: [900, 220, 900] }] },
      ['templates', 'Templates', 'The standard documents a project starts from']]]];

  // ---- Otto in Teams (user, 26 Nov 2026: "create UI like this same and match with project used in guide"): Otto's chat as people see it in Teams, drawn
  // in its layout (a dark chat: your message on the right, Otto's answer on the left with bold labels and lists, the tools line, the message box), with the
  // demo project's own data (Demo: Riverside Towers, as its Dashboard shows it). Since 1 Dec 2026 Otto sends Jira work (work/server/_jira.mjs) and the plan
  // timeline's nudges (work/server/_nudges.mjs), worded as those send them; task reminders are paused ----
  const D = { bg: '#1F1F1F', bar: '#292929', otto: '#292929', me: '#2B2B40', ink: '#FFFFFF', dim: '#ADADAD', line: '#3D3D3D', link: '#7F85F5', accent: '#7F85F5' };
  const DETAILS = [['p', 'Here are the Demo: Riverside Towers project details:'], ['b', 'Customer:', 'Riverside Facilities (demo)'], ['b', 'Start and end dates:', '24 Oct 2026 to 22 Jan 2027 (go-live)'],
    ['b', 'Team:', 'Raj Mehta, Meera Shah (Facilio)'], ['b', 'Stage:', '5 of 7 · UAT & FTR, plan 30% done'], ['b', 'Requirements:', '6, 3 confirmed'], ['b', 'BRD:', 'in draft, 4 of 6 checks ticked'],
    ['b', 'Risks and issues:', '3 open'], ['b', 'UAT:', '8 test cases, 3 passed'], ['gap'], ['pb', 'Next on the plan:', 'UAT & Feedback, from 2 Jan 2027'], ['tools', 'project_overview']];
  const JIRA_NEW = [['pbig', 'RVT-128 · Build the work order state flow'], ['p', 'Assigned to you in Jira.'], ['b', 'Status:', 'To Do'], ['b', 'Due:', '2026-12-05'], ['b', 'Priority:', 'High'], ['btns', ['Open in Jira']]];
  const NUDGE = [['pbig', '2 things need attention · Demo: Riverside Towers'], ['p', '2 high.'], ['h', 'Needs attention'], ['li', 'BRD sign-off was planned for 2026-11-25 and is not recorded'],
    ['sub', 'Next: check what blocks BRD approval and agree a sign-off date.'], ['li', '2 plan steps recorded as not done after the end date'], ['sub', 'Next: review the plan with the owner and record a new date or the reason.'],
    ['b', 'Project health:', 'Overdue'], ['btns', ['Open in Delivery Studio']]];
  const MORNING = [['pbig', '3 Jira issues (1 overdue) · Demo: Riverside Towers'], ['p', 'Some of your Jira work is past its due date.'], ['h', 'Your Jira issues'], ['li', 'RVT-121 · Collect the asset list · overdue since 2026-11-30'],
    ['li', 'RVT-131 · Prepare UAT scripts · due 2026-12-04'], ['li', 'RVT-128 · Build the work order state flow · due 2026-12-05'], ['btns', ['Open RVT-121 in Jira']]];
  // one Otto answer laid out at x, y, width w: returns its height and its buttons; draw = false only measures
  function answer(g, x, y, w, blocks, draw) { let yy = y + 30; const bs = [], T = (s, xx, sz, col, wt) => { if (draw) tx(g, s, xx, yy, sz, col, wt); };
    for (const b of blocks) {
      if (b[0] === 'gap') { yy += 10; continue; }
      if (b[0] === 'p' || b[0] === 'pbig') { T(b[1], x + 20, b[0] === 'pbig' ? 18 : 16, D.ink, b[0] === 'pbig' ? 700 : 400); yy += b[0] === 'pbig' ? 30 : 26; continue; }
      if (b[0] === 'h') { yy += 6; T(b[1], x + 20, 16, D.ink, 700); yy += 26; continue; }
      if (b[0] === 'sub') { T(b[1], x + 62, 15, D.dim, 400); yy += 26; continue; }
      if (b[0] === 'pb') { g.font = `700 16px ${K.FONT}`; const lw = b[1] ? g.measureText(b[1] + ' ').width : 0; T(b[1], x + 20, 16, D.ink, 700); T(b[2], x + 20 + lw, 16, D.ink, 400); yy += 28; continue; }
      if (b[0] === 'b' || b[0] === 'li') { if (draw) { g.beginPath(); g.arc(x + 48, yy - 5, 3, 0, Math.PI * 2); g.fillStyle = D.ink; g.fill(); }
        if (b[0] === 'b') { g.font = `700 16px ${K.FONT}`; const lw = g.measureText(b[1] + ' ').width; T(b[1], x + 62, 16, D.ink, 700); T(b[2], x + 62 + lw, 16, D.ink, 400); } else T(b[1], x + 62, 16, D.ink, 400); yy += 26; continue; }
      if (b[0] === 'tools') { yy += 8; T('[tools used for this reply: ' + b[1] + ']', x + 20, 15, D.ink, 400); yy += 24; if (draw) { tx(g, 'via', x + 20, yy, 15, D.ink, 400); tx(g, 'facilio-delivery-studio', x + 48, yy, 15, D.link, 400); g.fillStyle = D.link; g.fillRect(x + 48, yy + 3, 156, 1); } yy += 26; continue; }
      if (b[0] === 'btns') { yy += 4; let bx = x + 20; b[1].forEach((s, i) => { g.font = `600 14px ${K.FONT}`; const bw = g.measureText(s).width + 30;
        if (draw) { rr(g, bx, yy - 22, bw, 34, 6, i === 0 ? D.accent : '#3A3A3A', null); tx(g, s, bx + bw / 2, yy, 14, '#fff', 600, 'center'); } bs.push([bx, yy - 22, bw, 34]); bx += bw + 10; }); yy += 24; }
    }
    return { h: yy - y, bs }; }
  // the chat: your message (right), then Otto's answer (left, with the time); `p` 0..1 how far the answer has arrived; returns the answer's buttons
  function chat(g, me, blocks, p, typed, stamp) {
    g.fillStyle = D.bg; g.fillRect(0, 0, K.W, K.H); g.fillStyle = D.bar; g.fillRect(0, 0, K.W, 58); g.fillStyle = D.line; g.fillRect(0, 58, K.W, 1);
    rr(g, 26, 12, 34, 34, 8, '#0E7C66'); tx(g, 'O', 43, 35, 18, '#fff', 700, 'center'); tx(g, 'Otto', 78, 36, 20, D.ink, 700); tx(g, 'Chat', 148, 35, 15, D.ink, 600); g.fillStyle = D.accent; g.fillRect(146, 54, 34, 3); tx(g, 'About', 196, 35, 15, D.dim, 400);
    // the message box
    rr(g, 212, 640, 1024, 48, 6, '#292929', null); g.fillStyle = D.accent; g.fillRect(216, 686, 1016, 2); tx(g, typed || 'Type a message', 232, 670, 16, typed ? D.ink : D.dim, 400);
    g.font = `400 16px ${K.FONT}`; const mw = me ? g.measureText(me).width + 36 : 0, ans = answer(g, 0, 0, 900, blocks, false), top = me ? 96 : 84, aTop = top + (me ? 64 : 0);
    const scroll = Math.max(0, aTop + ans.h + 20 - 620) * K.ease(p);   // the chat scrolls up as the answer comes in
    g.save(); g.beginPath(); g.rect(0, 59, K.W, 575); g.clip(); g.translate(0, -scroll);
    if (me) { tx(g, stamp, 1236, top - 10, 12, D.dim, 400, 'right'); rr(g, 1236 - mw, top, mw, 42, 8, D.me); tx(g, me, 1236 - mw + 18, top + 27, 16, D.ink, 400); }
    let bs = []; if (p > 0) fade(g, Math.min(1, p * 3), () => { rr(g, 164, aTop + 8, 36, 36, 8, '#0E7C66'); tx(g, 'O', 182, aTop + 32, 18, '#fff', 700, 'center'); tx(g, 'Otto   ' + stamp, 222, aTop, 13, D.dim, 400);
      rr(g, 212, aTop + 8, 900, ans.h + 10, 8, D.otto); bs = answer(g, 212, aTop + 12, 900, blocks, true).bs.map(b => [b[0], b[1] - scroll, b[2], b[3]]); });
    g.restore(); return bs; }
  // Otto writes first: one message arrives, the mouse goes to its button and presses it
  function notice(g, l, blocks, stamp, say) { const bs = chat(g, '', blocks, fin(l, 0.3, 0.8), '', stamp), b = bs[0] || [232, 220, 100, 34], p = track([[0, 900, 560], [3.2, 900, 560], [4.9, b[0] + b[2] / 2, b[1] + b[3] / 2]], l);
    cursor(g, p[0], p[1], l > 4.9 && l < 5.4 ? (l - 4.9) / 0.5 : 0); pulse(g, b[0] + b[2] / 2, b[1] + b[3] / 2, (l - 4.9) / 0.7); label(g, 1240, 548, say[0], say[1], fin(l, 1.2, 0.4) - fin(l, say[2] - 0.6, 0.3)); }
  function otto(g, lt) {
    const type = (s, t0, d) => s.slice(0, Math.round(s.length * fin(lt, t0, d)));
    if (lt < 12.5) {   // ask for a project's details
      const q = 'can i get the project details for riverside towers', sent = lt > 3.3; chat(g, sent ? q : '', DETAILS, fin(lt, 4.2, 1.6), sent ? '' : type(q, 0.6, 2.2), '9:12 AM');
      const p = track([[0, 900, 560], [2.6, 900, 560], [3.1, 1210, 664]], lt); cursor(g, p[0], p[1], lt > 3.1 && lt < 3.6 ? (lt - 3.1) / 0.5 : 0); pulse(g, 1210, 664, (lt - 3.1) / 0.7);
      label(g, 1240, 548, 'Ask Otto about a project', 'It answers from the Studio, through the connector', fin(lt, 6.2, 0.4) - fin(lt, 12, 0.3));
    } else if (lt < 21.5) notice(g, lt - 12.5, JIRA_NEW, '10:02 AM', ['A Jira issue assigned to you', 'Otto tells you once, in Teams', 9]);
    else if (lt < 31) notice(g, lt - 21.5, NUDGE, '9:00 AM', ['When the plan slips', 'Late steps, BRD sign-off, go-live: from the plan timeline', 9.5]);
    else { const l = lt - 31; chat(g, '', MORNING, fin(l, 0.3, 0.8), '', '8:00 AM'); label(g, 1240, 548, 'Every morning', 'Your Jira issues due within 3 days or overdue', fin(l, 1, 0.4)); }
  }
  function firstDay(g, lt) {
    g.fillStyle = C.bg; g.fillRect(0, 0, K.W, K.H); tx(g, 'Your first day', 120, 190, 40, C.ink, 700); tx(g, 'Three things, in this order', 120, 230, 20, C.text);
    [['Open Demo: Riverside Towers', 'A practice project with data in every tab'], ['Set up Claude', 'Claude & tools > Claude setup: watch its film, about three minutes'], ['Watch the clip of the tab you are on', 'Help > Team Guide: every tab has one, in menu order']].forEach(([a, b], i) => fade(g, fin(lt, 0.6 + i * 1.2, 0.5), () => {
      const y = 290 + i * 96; rr(g, 120, y, 760, 76, 16, C.page, C.line); tick(g, 160, y + 38, 16, fin(lt, 1 + i * 1.2, 0.5), C.blue); tx(g, a, 194, y + 34, 20, C.ink, 600); tx(g, b, 194, y + 58, 15, C.text); }));
  }

  // ---- the beats, in menu order ----
  const beats = [{ card: ['Delivery Studio', 'The Team Guide film', 'Create a project, every tab of the menu, the Assistant and Otto in Teams: the mouse shows where to click.'], d: 3.4 },
    { scr: 'projects', d: 4.6, clip: 'tg-welcome', clipTitle: 'Your projects', clipSub: 'Every customer project in one place', clicks: [{ at: [452, 565, 376, 155], t: 1.2, say: ['Every customer project, in one place', 'Practise in Demo: Riverside Towers'], cam: [640, 420, 1180] }] },
    { card: ['Start', 'Create a project', 'From the projects home'], d: 2.2 },
    { scr: 'projects', d: 9.2, clip: 'tg-create', clipTitle: 'Create a project', clipSub: 'Name, customer, currency and the signed MSA', clicks: [{ at: [93, 288, 134, 40], t: 1.1, then: 'newproj', say: ['New project', 'Name, customer and currency'], cam: [640, 330, 1000] },
      { at: [273, 212, 734, 40], t: 3.7, type: ['Riverside Towers CAFM', [275, 214, 730, 36]], say: ['Project name', 'Then the customer and the currency'], cam: [640, 330, 1000] },
      { at: [273, 516, 734, 40], t: 6.6, say: ['What are you delivering?', 'A CMMS implementation, or AI agents'], cam: [640, 440, 1000] }] },
    { scr: 'newproj2', d: 9.4, clicks: [{ at: [273, 160, 734, 46], t: 0.9, say: ['Drop the signed MSA', 'Claude reads it and drafts plan, sessions, kick-off'], cam: [640, 300, 1000] },
      { at: [273, 313, 282, 24], t: 3.6, say: ['No file to hand?', 'Claude lists the OneDrive project folders'], cam: [640, 330, 1000] },
      { at: [888, 642, 119, 32], t: 6.2, then: 'projdash', say: ['Create project', 'It opens on its Dashboard'] }] }];
  for (const [part, gname, gsub, pages] of GROUPS) {
    beats.push({ card: [part, gname, gsub], d: 2.2 });
    let end = null, prev = null;   // the screen the last beat of this group ended on, and the page it showed
    pages.forEach(pg => {
      if (!Array.isArray(pg)) { const b = Object.assign({ scr: end }, pg); beats.push(b); end = b.clicks.filter(c => c.then).map(c => c.then).pop() || end; return; }
      const [id, name, does, acts] = pg, same = !!prev, clicks = [{ at: same ? [8, NAV[prev] + ROW, 273, 36] : nav(id), t: 1.0, then: same ? id : null }, { at: head(id), t: 2.1, look: true, say: [name, does], cam: LOOK[id] }]; let tt = 4.6;
      (acts || []).forEach(([at, then, s1, s2]) => { clicks.push({ at, t: tt, then, say: [s1, s2] }); tt += 3.2; });
      beats.push({ scr: same ? end : id, d: acts ? 5.4 + 3.2 * acts.length : 5.6, clip: 'tg-' + id, clipTitle: name, clicks });
      end = (acts || []).map(a => a[1]).pop() || id; prev = id;
    });
  }
  beats.push({ card: ['Every day', 'Otto in Teams', 'Project answers, Jira work and plan reminders come to you'], d: 2.2 }, { draw: otto, d: 38, clip: 'tg-otto', clipTitle: 'Otto in Teams', clipSub: 'Ask about a project; Jira work and plan reminders in Teams' },
    { card: ['Next', 'Your first day', ''], d: 2 }, { draw: firstDay, d: 6.5, clip: 'tg-firstday', clipTitle: 'Your first day', clipSub: 'Three things to do first' });

  const FILES = [...new Set(beats.flatMap(b => [b.scr, ...(b.clicks || []).map(c => c.then)]).filter(Boolean))];
  K.recording({ id: 'team-guide', title: 'The Team Guide film: every tab of Delivery Studio', sc: K.screens('team-guide', FILES, 'webp'), FILES, beats });
})(typeof window !== 'undefined' ? window : globalThis);
