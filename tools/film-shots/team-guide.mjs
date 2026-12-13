// Shot list for the Team Guide film (public/films/team-guide.js; plan docs/plans/GUIDE-FILMS-CLAUDE-AND-TEAM-PLAN-2026-11-26.md): the projects home, the
// New project drawer, every menu page in the order of the 1 Dec 2026 sidebar (Expanded sidebar, so the page's entry is marked), what a click on a page's main
// button opens (<id>+), the Project plan and Pre-session guide of Kick-off, plan and schedule, Jira in Project Settings and the Assistant. Pages switched off in
// src/features.js are not taken (their old screens are in archive/hidden-tabs/films/). Boxes per page: <id>:nav (its sidebar entry), <id>:h (the title),
// <id>:act (the page's main button). The film moves the mouse to these boxes and clicks them. Run with tools/film-capture.mjs team-guide on a copy of the local data.
const PAGES = ['projdash', 'lifecycle', 'pmo', 'governance', 'changes', 'statusrep', 'trace', 'msaintake', 'intro', 'onboarding', 'workshop', 'rstrans', 'rschecks', 'whiteboard', 'solmap',
  'mockup', 'slakpi', 'flow', 'modules', 'roles', 'notifications', 'brd', 'ftr', 'uatguide', 'delivery', 'kpi', 'guides', 'golivehc', 'handover', 'soldoc', 'resources', 'docs', 'claudesetup', 'transfers',
  'webframe', 'teamhelp', 'whatsnew', 'feedback', 'privacy', 'settings', 'templates'];
// pages whose main button opens something worth showing: the film clicks it and cuts to this screen
const OPENS = ['changes'];
const boxes = id => ({ [id + ':nav']: 'nav.sidebar .sb-item.active', [id + ':h']: '.main h1', [id + ':act']: '.main .page-header .btn.primary' });
// the sidebar scrolls on its own: bring the open group into view at the same height for each of its pages (its title 170 px below the sidebar's top),
// so the film clicks the next tab where it really is and the menu does not jump between the tabs of one group
const menuTo = async (p, h) => { await p.evaluate(() => { const a = document.querySelector('nav.sidebar .sb-item.active'), n = document.querySelector('nav.sidebar'); if (!a || !n) return; const s = [n, ...n.querySelectorAll('*')].find(x => x.scrollHeight > x.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(x).overflowY)); if (!s) return;
  const t = (a.closest('.sb-group') || a).querySelector('.sb-title') || a; s.scrollTop = 0; const d = t.getBoundingClientRect().top - s.getBoundingClientRect().top - 170; if (d > 0) s.scrollTop = d; }); await h.settle(300); };
const tab = words => async (p, h) => { await menuTo(p, h); await p.evaluate(w => { const b = [...document.querySelectorAll('.main button')].find(x => x.textContent.trim() === w); if (b) b.click(); }, words); await h.settle(1500); };
// more boxes on a page's own screen: where the film clicks next (Project Settings > People & access opens Jira)
const MORE = { settings: { 'settings:access': '[data-act="setTab"][data-v="access"]' } };
const page = id => ({ key: id, view: id, prep: menuTo, pos: Object.assign(boxes(id), MORE[id]) });
const opened = id => ({ key: id + '+', view: id, prep: async (p, h) => { await menuTo(p, h); const b = await p.$('.main .page-header .btn.primary'); if (b) { await b.click(); await h.settle(1800); } }, pos: { [id + '+:drawer']: '.drawer' } });
const fab = async (p, h) => { await menuTo(p, h); await p.evaluate(() => { const f = document.querySelector('.as-fab-i'); const b = f && f.closest('button, [data-act]'); if (b) b.click(); }); await h.settle(1200); };
const home = async (p, h) => { await p.click('header.navbar >> text=Projects'); await h.settle(2500); };
// screens taken right after a page's own screen: [after page, shot]
const EXTRA = {
  intro: [{ key: 'introplan', view: 'intro', prep: tab('Project plan'), pos: { 'intro:plan': ['text', 'Project plan', '.main'], 'introplan:rs': ['text', 'Requirement schedule', '.main'] } },
    { key: 'prepguide', view: 'rsplan', prep: menuTo, top: ['.card.wp-prep', 170], pos: { 'prepguide:card': '.card.wp-prep', 'prepguide:ask': ['text', 'Ask Claude to write it', '.wp-prep'], 'prepguide:html': ['text', 'Pre-session guide', '.wp-bar'] } }] };
export default { id: 'team-guide', format: 'webp', quality: 30, shots: [
  { key: 'projects', view: 'projdash', prep: home, pos: { 'projects:new': '[data-act="newProject"]', 'projects:guide': ['text', 'Team guide'], 'projects:demo': ['text', 'Demo: Riverside Towers'] } },
  { key: 'newproj', view: 'projdash', prep: async (p, h) => { await home(p, h); await p.click('[data-act="newProject"]'); await h.settle(1500); },
    pos: { 'newproj:drawer': '.drawer', 'newproj:name': ['text', 'Project name', '.drawer'], 'newproj:what': ['text', 'What are you delivering', '.drawer'] } },
  { key: 'newproj2', view: 'projdash', prep: async (p, h) => { await home(p, h); await p.click('[data-act="newProject"]'); await h.settle(1500);
      await p.evaluate(() => { const e = [...document.querySelectorAll('.drawer *')].find(x => /^Contract/.test((x.textContent || '').trim()) && x.children.length < 3); if (!e) return; e.scrollIntoView({ block: 'start' }); let sc = e.parentElement; while (sc && sc.scrollHeight <= sc.clientHeight + 4) sc = sc.parentElement; if (sc) sc.scrollTop -= 110; }); await h.settle(800); },   // the Contract heading and the whole drop box below the drawer's header
    pos: { 'newproj2:msa': ['text', 'Drop your MSA here', '.drawer'], 'newproj2:od': ['text', 'Load the OneDrive project folders with Claude', '.drawer'], 'newproj2:create': ['text', 'Create project', '.drawer'] } },
  ...PAGES.flatMap(id => [page(id), ...(OPENS.includes(id) ? [opened(id)] : []), ...(EXTRA[id] || [])]),
  { key: 'assistant', view: 'webframe', prep: fab, pos: { 'assistant:fab': '.as-fab-i', 'assistant:msg': 'textarea[placeholder="Message Claude"]' } }] };
