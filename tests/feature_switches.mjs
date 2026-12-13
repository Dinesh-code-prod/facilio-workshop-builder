// Feature switches (src/features.js, user 1 Dec 2026: the Studio is for the Facilio team only for now). Checks: which pages are off by default, that a switch
// turned on brings them back, that custom pages go with Tabs & Layouts, that Tabs & Layouts cannot show a hidden page, where a link to a hidden page lands,
// and that the server pauses the task reminders and the mail search while Tasks are off. NOT checked here: the screens in a browser (tests/ui/master-ds-check.mjs).
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
let n = 0; const t = async (name, fn) => { await fn(); n++; console.log('  ok  ' + name); };
globalThis.FWBViews = {}; await import('../src/features.js'); const V = globalThis.FWBViews;

await t('the customer side, the showcase, the intros, Tickets, Support Desk, Customer mail and the admin Dashboard are off by default (Tasks are back, 2 Dec 2026; Tabs & Layouts and its custom pages are back, 13 Dec 2026)', () => {
  for (const id of ['custintro', 'prepare', 'learnlib', 'integguide', 'guide', 'portal', 'custpreview', 'seefacilio', 'dashboards', 'explore', 'demokit', 'adm_discover', 'openingintro', 'roadmap', 'discoverlogin', 'loginflow', 'mailtab', 'supportdesk', 'tickets', 'adm_dashboard']) assert.ok(V.featureHidden(id), id + ' is hidden');
  for (const id of ['workspace', 'cx_abc']) assert.ok(!V.featureHidden(id), id + ' is shown');
});
await t('the delivery pages stay on (the switch ids never clash with a page that stays)', () => {
  for (const id of ['projdash', 'lifecycle', 'statusrep', 'msaintake', 'intro', 'onboarding', 'workshop', 'rstrans', 'rschecks', 'whiteboard', 'solmap', 'mockup', 'slakpi', 'flow', 'modules', 'roles', 'notifications', 'brd', 'governance', 'changes', 'ftr', 'uatguide', 'delivery', 'kpi', 'guides', 'golivehc', 'handover', 'soldoc', 'resources', 'docs', 'trace', 'claudesetup', 'transfers', 'webframe', 'teamhelp', 'whatsnew', 'feedback', 'privacy', 'settings', 'templates', 'welcome', 'adm_projects', 'adm_assistant']) assert.ok(!V.featureHidden(id), id + ' stays');
});
await t('turning a switch on brings its pages back, and custom pages come back with Tabs & Layouts', () => {
  V.FEATURES.taskTools = true; V.FEATURES.layouts = true; assert.ok(!V.featureHidden('tasks') && !V.featureHidden('mailtab') && !V.featureHidden('workspace') && !V.featureHidden('cx_abc'));
  V.FEATURES.taskTools = false; V.FEATURES.layouts = false; assert.ok(V.featureHidden('mailtab') && V.featureHidden('cx_abc'));
  assert.ok(!V.featureHidden('tasks') && !V.featureHidden('taskpage'), 'Tasks are back for whoever wants them (user, 2 Dec 2026), whatever taskTools says');
});
await t('the menu, layouts and links all go through the switch: navBase filters, Tabs & Layouts uses the standard menu while it is off, links land on the Dashboard', () => {
  const shell = read('src/shell.js'); assert.match(shell, /V\[id\] && !\(V\.featureHidden && V\.featureHidden\(id\)\)/, 'navBase'); assert.match(shell, /OFF_ACTS = \{ tkOpenGlobal: 'tickets', custPreview: 'custpreview'/, 'buttons outside the menu');
  assert.match(read('src/templates.js'), /V\.wsApply = \(groups, opt\) => \{ const w = V\.featureHidden && V\.featureHidden\('workspace'\) \? wsNorm\(\{\}\) : ws\(\);/, 'a saved layout cannot show or hide pages while Tabs & Layouts is off');
  assert.match(read('src/workshubs.js'), /if \(V\.featureHidden && V\.featureHidden\(r\)\) return \['cfginputs', 'pkgan', 'orgpkg'\]\.includes\(r\) \? 'solution' : 'projdash';/, 'a link to a hidden page lands on the Dashboard');
});
await t('every hidden menu page is still listed in NAV, so turning the switch on is enough to bring it back', () => {
  const shell = read('src/shell.js'); const nav = shell.slice(shell.indexOf('const NAV = ['), shell.indexOf('const CUSTOMER_NAV'));
  for (const id of ['tasks', 'mailtab', 'supportdesk', 'custintro', 'prepare', 'learnlib', 'seefacilio', 'dashboards', 'explore', 'demokit', 'integguide', 'guide', 'portal', 'workspace']) assert.ok(nav.includes("['" + id + "', "), id);
});
await t('Otto nudges about tasks again (assigned, due, overdue, a morning list); the daily stage task run, ticket reminders and the hourly mail search stay off', async () => {
  const saved = process.env.FWB_TASKS_ON; delete process.env.FWB_TASKS_ON; const M = await import('../work/server/_missed.mjs?off'); assert.equal(M.TOOLS_PAUSED, true); if (saved !== undefined) process.env.FWB_TASKS_ON = saved;
  assert.match(read('work/server/_jobsapi.mjs'), /const MAIL_OFF = !\(globalThis\.process && process\.env && process\.env\.FWB_TASKS_ON === '1'\);/);
  const api = read('work/server/api.mjs'); assert.ok(api.includes('await morningBriefs(s, ps, today);') && !api.includes('if (!TASKS_PAUSED)') && api.includes('if (!TOOLS_PAUSED && Date.now() <= t0 + 13000) try { await taskRun(') && api.includes("tasks: await itemsOf(p.id, 'task')"));   // Tasks are back with Otto nudges (user, 2 Dec 2026); the stage task run stays off
});
await t('the sign-in page shows the grown tree alive (ambient mode): no step markers, labels or chrome, not a dialog, fully grown from the first frame', () => {
  const lf = read('src/animation/loginflow.js'), ti = read('src/animation/treeintro.js');
  assert.ok(lf.includes('V.treeIntro({ ambient: h })'), 'mounted on the sign-in page');
  for (const x of ['if (!AMB) for (const n of nodes) {', 'if (!AMB) layoutLabels(', "o.removeAttribute('role');", 'if (AMB) { T = END; CLK = WPTS[WPTS.length - 1][0]; }', 'if (AMB && !o.isConnected) { cleanup(); return; }']) assert.ok(ti.includes(x), x);
});
console.log(n + ' feature switch checks passed');
