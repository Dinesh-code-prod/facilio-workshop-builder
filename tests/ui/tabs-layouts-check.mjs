// Tabs & Layouts in a browser against the local preview, modelled on Facilio Setup > Tabs and Layout:
// the standard menu follows the delivery workflow (forms, state flows, whiteboard, roles and the BRD draft sit together),
// any group can be renamed, given an icon, reordered or deleted (its tabs move, never vanish), tabs are edited in one dialog
// (label, group, shown, who sees it), layouts saved with the old group names are migrated, hiding a tab never removes access
// to the page itself (the server decides), the layout survives a reload, and Reset restores the standard menu.
// Usage: PW_CHANNEL=msedge node tests/ui/tabs-layouts-check.mjs [baseUrl] [outDir]   (PW_CHANNEL=msedge on this PC)
import { chromium } from 'playwright'; import fs from 'node:fs';
const BASE = process.argv[2] || 'http://localhost:4173'; const OUT = process.argv[3] || 'tests/ui/out'; fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined }); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage();
await ctx.addInitScript(() => { let v; Object.defineProperty(window, 'FWBViews', { configurable: true, get: () => v, set: x => { v = x; try { x.FEATURES = Object.assign({}, x.FEATURES, { orgPackage: true }); } catch (e) { } } }); });   // these pages are switched off in the app by default (src/features.js)
const SIDE = () => localStorage.setItem('fwb_navpos', 'side'); await ctx.addInitScript(SIDE);   // the side menu is the Expanded layout; staff default to the Compact rail since 24 Nov 2026 (V.navPref, src/shell.js)
const errs = []; p.on('pageerror', e => errs.push(e.message)); const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'ok   ' : 'FAIL ') + n + (d ? '  (' + d + ')' : '')); };
await p.goto(BASE + '/'); await p.waitForSelector('[data-act]');
const newProject = name => p.evaluate(async name => { const r = await fetch('/api/fn/api/projects', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, customer: 'Acme' }) }); return (await r.json()).project.id; }, name);
const pid = await newProject('Layouts test');
await p.evaluate(async pid => { await fetch(`/api/fn/api/projects/${pid}/members`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'viewer.person@facilio.com', role: 'viewer' }) }); }, pid);
const navWas = await p.evaluate(() => window.FWBViews.navPref('staff')); await p.evaluate(() => window.FWBViews.setNavPref('side', 'staff'));   // the Text format draws the side menu these checks read (fwb_navpos alone no longer picks it); put back at the end
await p.goto(BASE + `/#/p/${pid}/workspace`); await p.reload(); await p.waitForSelector('.tl-grid'); await p.waitForTimeout(600);
const menu = () => p.evaluate(() => window.FWBViews.navFor().flatMap(g => g.items.map(i => i[0])));   // the side menu draws only the open group's pages, so read the menu it draws from
const groups = () => p.evaluate(() => window.FWBViews.navFor().map(g => [g.g, g.items.map(i => i[0])]));
const allIds = () => p.evaluate(() => [...new Set(window.FWBViews.wsApply(window.FWBViews.navBase(), { role: 'owner' }).flatMap(g => g.items.map(i => i[0])).concat(window.FWB.doc('workspace').hidden || []))].sort().join(',')); // shown plus deliberately hidden
const drag = async (src, dst) => { await p.locator(dst).scrollIntoViewIfNeeded(); await p.locator(src).scrollIntoViewIfNeeded(); const a = await p.locator(src).boundingBox(), t = await p.locator(dst).boundingBox(); await p.mouse.move(a.x + 30, a.y + a.height / 2); await p.mouse.down(); await p.mouse.move(a.x + 50, a.y + a.height / 2 + 8, { steps: 5 }); await p.mouse.move(t.x + 40, t.y + t.height / 2, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(500); };
const navIds = (o) => p.evaluate(o => window.FWBViews.wsApply(window.FWBViews.navBase(), o).flatMap(g => g.items.map(i => i[0])), o);
const pick = async g => { await p.click(`.tl-g[data-g="${g}"] .tl-gsel`); await p.waitForTimeout(250); };
const allBefore = await allIds();

check('menu item is called Tabs & Layouts', /Tabs & Layouts/.test(await p.textContent('.sidebar')));
// a busy stage is several main tabs that share its number, no main tab over four pages (src/shell.js NAV; user, 13 and 16 Nov 2026), replacing one design group with sub-headings
let grps = await groups(); const gOf0 = id => (grps.find(g => g[1].includes(id)) || [''])[0];
check('forms, state flows, whiteboard, roles, notifications, solution, mockup, KPIs and the BRD sit in the stage 3 and 4 groups', ['whiteboard', 'flow', 'modules', 'roles', 'notifications', 'solmap', 'mockup', 'slakpi', 'brd'].every(v => /^[234]\. /.test(gOf0(v))), ['flow', 'solmap', 'brd'].map(gOf0).join(', '));
check('no stage group holds more than four pages', grps.filter(g => /^\d\. /.test(g[0])).every(g => g[1].length <= 4), grps.filter(g => g[1].length > 4).map(g => g[0]).join(', '));
check('the side menu draws every group heading', (await p.$$eval('.sidebar .sb-title', e => e.length)) === grps.length);
{ const st = grps.map(g => g[0]).filter(n => /^\d\. /.test(n)), no = st.map(n => parseInt(n, 10)); check('groups follow the delivery order: Home, then the stages in number order', grps[0][0] === 'Home' && no.every((n, i) => !i || n >= no[i - 1]) && st.length >= 6, grps.map(g => g[0]).slice(0, 9).join(' > ')); }
check('the side menu draws a section heading above each part', (await p.$$eval('.sidebar .sb-sec', e => e.map(x => x.textContent))).length >= 4);
check('groups list with search, and the tabs of the selected group as cards', (await p.$$('.tl-g')).length > 8 && (await p.$$('.tl-row')).length > 0);
await p.fill('#wsQ', 'hyper'); await p.waitForTimeout(300); const found = await p.$$eval('.tl-g .tl-gn', e => e.map(x => x.textContent)); check('group search finds groups by tab name', found.length >= 1 && found.length < 6, found.join(', ')); await p.fill('#wsQ', ''); await p.waitForTimeout(300);
await p.screenshot({ path: `${OUT}/tabs-layouts-web.png` });

// hide on the web
await pick('5. UAT & FTR'); check('tab actions (edit, remove) are visible without hovering the card (src/theme.css)', await p.$eval('.tl-row[data-wsid="kpi"] .tl-rt', e => getComputedStyle(e).opacity) === '1');
await p.hover('.tl-row[data-wsid="kpi"]'); await p.waitForTimeout(250); check('hovering a card shows edit and remove', await p.$eval('.tl-row[data-wsid="kpi"] .tl-rt', e => getComputedStyle(e).opacity) === '1' && !!(await p.$('.tl-row[data-wsid="kpi"] [data-act="wsHideTab"]')));
await p.click('.tl-row[data-wsid="kpi"] [data-act="wsHideTab"]'); await p.waitForTimeout(500);
check('remove takes the tab out of the menu but keeps it listed (greyed) so it can be shown again', !(await menu()).includes('kpi') && !!(await p.$('.tl-row.off[data-wsid="kpi"] [data-act="wsShowTab"]')));

// new group with a name and an icon
await p.click('[data-act="wsNewGroup"]'); await p.fill('#wsg_n', 'Customer reporting'); await p.click('.tl-ic[data-k="l:mail"]'); await p.screenshot({ path: `${OUT}/tabs-layouts-new-group.png` }); await p.click('[data-act="wsGroupSave"]'); await p.waitForTimeout(400);
check('a new empty tab group appears and is selected', await p.$eval('.tl-g.on .tl-gn', e => e.textContent) === 'Customer reporting');
check('the chosen icon is kept for the new group', await p.evaluate(() => window.FWB.doc('workspace').gi['Customer reporting'] === 'l:mail'));
await pick('5. UAT & FTR');
await drag('.tl-row[data-wsid="ftr"] .tl-rn', '.tl-g[data-g="Customer reporting"]');
grps = await groups();
check('dragging a tab onto a group moves it there', (grps.find(g => g[0] === 'Customer reporting') || [0, []])[1].includes('ftr'), JSON.stringify(grps.find(g => g[0] === 'Customer reporting')));
await p.evaluate(() => window.scrollTo(0, 0)); await drag('.tl-g[data-g="1. Contract & plan"] .tl-gn', '.tl-g[data-g="3. Solution design"] .tl-gn'); let order = await p.evaluate(() => window.FWBViews.navFor().map(g => g.g));
check('dragging a group onto another reorders them', order.indexOf('2. Requirement sessions') < order.indexOf('1. Contract & plan'), order.slice(0, 3).join(' > '));
await pick('Customer reporting'); const at0 = order.indexOf('Customer reporting'); await p.click('[data-act="wsGroupStep"][data-d="-1"]'); await p.waitForTimeout(400); order = await p.evaluate(() => window.FWBViews.navFor().map(g => g.g));
check('Move group up (keyboard-friendly) moves the group one place', order.indexOf('Customer reporting') === at0 - 1, at0 + ' -> ' + order.indexOf('Customer reporting'));

// rename a standard group and change its icon
await pick('3. Solution design'); await p.click('.tl-mh [data-act="wsGroupEdit"]'); await p.fill('#wsg_n', 'Design & BRD'); await p.click('.tl-ic[data-k="l:doc"]'); await p.click('[data-act="wsGroupSave"]'); await p.waitForTimeout(500);
check('a standard group can be renamed; the side menu shows the new heading', /Design & BRD/.test(await p.textContent('.sidebar')) && !/3\. Solution Design & Configuration/.test(await p.textContent('.sidebar')));
check('a renamed group keeps its tabs and its new icon', await p.evaluate(() => { const g = window.FWBViews.navFor().find(x => x.g === 'Design & BRD'); return !!g && ['solmap', 'mockup', 'slakpi'].every(v => g.items.some(i => i[0] === v)) && g.ik === 'l:doc'; }));
// sub-heading of one tab changed in the edit dialog
await p.click('.tl-row[data-wsid="slakpi"] [data-act="wsRename"]', { force: true }); await p.waitForTimeout(250); await p.fill('#ws_sub', 'Write the BRD'); await p.click('[data-act="wsRenameGo"]'); await p.waitForTimeout(400);
await p.evaluate(() => { window.FWB.S.ui.navShut = Object.fromEntries(window.FWBViews.navFor().map(g => [g.g, false])); window.FWBViews.render(); }); await p.waitForTimeout(400);
check('edit tab: a sub-heading set in the dialog is kept and the side menu draws it above the tab', await p.evaluate(() => { const g = window.FWBViews.navFor().find(x => x.g === 'Design & BRD'); const t = g.items.find(t => t[0] === 'slakpi'); return t[3] === 'Write the BRD' && [...document.querySelectorAll('.sidebar .sb-sub')].some(x => /Write the BRD/.test(x.textContent)); }));
await p.screenshot({ path: `${OUT}/tabs-layouts-renamed.png` });

// edit a tab in one dialog: label, group and who sees it
await pick('PMO'); await p.click('.tl-row[data-wsid="governance"] [data-act="wsRename"]'); await p.waitForTimeout(250);
await p.fill('#ws_l', 'Governance'); await p.selectOption('#ws_w', 'owner'); await p.selectOption('#ws_g', 'Customer reporting'); await p.click('[data-act="wsRenameGo"]'); await p.waitForTimeout(500);
grps = await groups(); const cr = grps.find(g => g[0] === 'Customer reporting');
check('edit tab: renamed and moved to the chosen group', cr && cr[1].includes('governance') && await p.evaluate(() => window.FWBViews.navFor().flatMap(g => g.items).find(i => i[0] === 'governance')[1] === 'Governance'));
check('owner-only tab: still in the owner menu, not in a viewer menu', (await navIds({ role: 'owner' })).includes('governance') && !(await navIds({ role: 'viewer' })).includes('governance'));

// delete a standard group: its tabs move to the chosen group, nothing is lost
await pick('2. Requirement sessions'); await p.click('.tl-g[data-g="2. Requirement sessions"]'); await p.hover('.tl-g[data-g="2. Requirement sessions"]'); await p.click('.tl-g[data-g="2. Requirement sessions"] [data-act="wsGroupDel"]'); await p.waitForTimeout(250);
await p.selectOption('#wsg_to', '1. Contract & plan'); await p.click('[data-act="wsGroupDelGo"]'); await p.waitForTimeout(500);
grps = await groups(); const ko = grps.find(g => g[0] === '1. Contract & plan');
check('deleting a group removes it from the menu', !grps.some(g => g[0] === '2. Requirement sessions'));
check('its tabs moved to the chosen group', ko && ['onboarding', 'workshop', 'rstrans'].every(v => ko[1].includes(v)), JSON.stringify(ko));
check('no tab was lost by moving, renaming or deleting', (await allIds()) === allBefore);

// reload: the layout persists
await p.waitForTimeout(1500); await p.reload(); await p.waitForSelector('.tl-grid'); await p.waitForTimeout(800);
check('the layout survives a reload', !(await menu()).includes('kpi') && (await p.evaluate(() => window.FWBViews.navFor().some(g => g.g === 'Customer reporting') && window.FWBViews.navFor().some(g => g.g === 'Design & BRD') && !window.FWBViews.navFor().some(g => g.g === '2. Requirement sessions'))));

// the viewer: menu without the owner-only tab, but the page itself still opens (the menu is not access control)
const v = await b.newContext({ viewport: { width: 1440, height: 900 } }); await v.addInitScript(SIDE); await v.addCookies([{ name: 'dev_user', value: 'viewer.person@facilio.com', url: BASE }]); const vp = await v.newPage(); vp.on('pageerror', e => errs.push(e.message));
await vp.goto(BASE + `/#/p/${pid}/brd`); await vp.reload(); await vp.waitForSelector('.sidebar', { timeout: 15000 }); await vp.waitForTimeout(800);
const vmenu = await vp.evaluate(() => window.FWBViews.navFor().flatMap(g => g.items.map(i => i[0])));
check('a viewer does not see the owner-only tab in the menu', !vmenu.includes('governance') && vmenu.length > 5);
check('a viewer sees the renamed group but cannot edit the layout', /Design & BRD/.test(await vp.textContent('.sidebar')) && await vp.evaluate(async () => { window.FWBViews.go('workspace'); await new Promise(r => setTimeout(r, 600)); return !document.querySelector('[data-act="wsNewGroup"]') && !document.querySelector('[data-act="wsGroupDel"]'); }));
await vp.evaluate(() => window.FWBViews.go('governance')); await vp.waitForTimeout(800); check('the page itself still opens read-only for the viewer (server rules decide access)', /Governance/.test(await vp.textContent('.page-header h1').catch(() => '')));
await v.close();

// reset
await p.click('[data-act="wsReset"]'); await p.click('.dialog .btn.danger, [role="dialog"] .btn.danger, .confirm .btn.danger, .dialog .btn.primary').catch(() => { }); await p.waitForTimeout(600);
check('Reset restores the standard menu (deleted and renamed groups come back)', (await menu()).includes('kpi') && (await p.evaluate(() => { const n = window.FWBViews.navFor().map(g => g.g); return !n.includes('Customer reporting') && n.includes('2. Requirement sessions') && n.includes('3. Solution design'); })));

// a layout saved with the group names used before the regrouping lands in the matching new groups
const pid2 = await newProject('Old layout');
await p.goto(BASE + `/#/p/${pid2}/workspace`); await p.reload(); await p.waitForSelector('.tl-grid'); await p.waitForTimeout(600);
await p.evaluate(() => { const w = window.FWB.doc('workspace'); Object.keys(w).forEach(k => delete w[k]); Object.assign(w, { hidden: ['kpi'], labels: { brd: 'BRD' }, move: { ftr: '7. FTR & KPI Documentation', delivery: 'Process & State Flows' }, order: { '2. Workshops': ['rstrans'], '3. Requirements': ['rschecks', 'rsplan'] }, groupOrder: ['Project', '10. Hypercare', '1. Kick-off & Discovery'], groups: ['My extras'], custom: [{ id: 'p1', label: 'Escalations', group: '11. Support Handover & 12. Closure', body: '# Hi' }], mobile: { hidden: [], groupOrder: [] }, roles: {} }); window.FWB.changed('Old layout', '', { section: 'workspace' }); });
await p.waitForTimeout(1500); await p.reload(); await p.waitForSelector('.tl-grid'); await p.waitForTimeout(800);
grps = await groups(); const names = grps.map(g => g[0]); const gOf = id => (grps.find(g => g[1].includes(id)) || [''])[0];
check('old layout: no old group names remain', !names.some(n => /^(2\. Workshops|3\. Requirements|4\. BRD & Approvals|5\. Configuration & Implementation|7\. FTR|10\. Hypercare|Process & State Flows)$/.test(n)), names.join(' | '));
check('old layout: moved tabs land in the matching new groups', gOf('ftr') === '5. UAT & FTR' && gOf('delivery') === '3. Solution design' && gOf('cx_p1') === '7. Go-live & handover', [gOf('ftr'), gOf('delivery'), gOf('cx_p1')].join(', '));
check('old layout: the standard group order leads (the saved one predates the current groups) and the order inside merged groups is kept', names.slice(0, 3).join(',') === 'Home,PMO,1. Contract & plan' && (grps.find(g => g[0] === '2. Requirement sessions') || [0, []])[1][0] === 'rstrans', JSON.stringify(grps.find(g => g[0] === '2. Requirement sessions')));
check('old layout: labels, hidden tabs and an extra (empty) group are kept', !(await menu()).includes('kpi') && await p.evaluate(() => window.FWBViews.navFor().flatMap(g => g.items).find(i => i[0] === 'brd')[1] === 'BRD') && !!(await p.$('.tl-g[data-g="My extras"]')));

const pp = await b.newPage({ viewport: { width: 390, height: 844 } }); await pp.goto(BASE + `/#/p/${pid}/workspace`); await pp.reload(); await pp.waitForSelector('.tl-grid', { timeout: 15000 }).catch(() => { });
check('phone: no sideways scrolling on Tabs & Layouts', await pp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth <= 1)); await pp.screenshot({ path: `${OUT}/tabs-layouts-phone.png` }); await pp.close();
check('no page errors', !errs.length, errs.slice(0, 2).join(' | '));
await p.evaluate(v => window.FWBViews.setNavPref(v, 'staff'), navWas).catch(() => { });
console.log(`${res.filter(Boolean).length}/${res.length} checks passed`); await b.close();
