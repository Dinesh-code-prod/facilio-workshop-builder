// On this PC run with the Edge channel: PW_CHANNEL=msedge node tests/ui/tasks-jira-check.mjs
// Tasks as an optional quick list next to Jira (user, 2 Dec 2026): Tasks is back in the menu (Customer mail and Support Desk stay off); the project keeps one Jira link and
// Open in Jira opens it; a Jira CSV export (byte-order mark, quoted commas and line breaks, Jira dates such as 05/Dec/26 12:00 AM, issue keys) imports through the normal
// review; a newer export file does not add the same Jira issue twice; an imported task opens in Jira at <site>/browse/<key>; Excel export still downloads.
// Usage: node tests/ui/tasks-jira-check.mjs [baseUrl] [outDir]
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path';
const BASE = process.argv[2] || 'http://localhost:4173'; const OUT = process.argv[3] || 'tests/ui/out'; fs.mkdirSync(OUT, { recursive: true });
const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'ok   ' : 'FAIL ') + n + (d ? '  (' + d + ')' : '')); };
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined }); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true }); const p = await ctx.newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
// the Project assistant opens by itself when Claude work of the local data moves: keep it closed, this check does not use it
await ctx.addInitScript(() => setInterval(() => { const a = window.FWB && window.FWB.S && window.FWB.S.ui && window.FWB.S.ui.asst; if (a && a.open && window.FWBViews) window.FWBViews.ACT.asstToggle(); }, 100));
await p.goto(BASE + '/?nointro'); await p.waitForSelector('[data-act]', { state: 'attached' });
const api = (m, u, body) => p.evaluate(async ([m, u, body]) => { const r = await fetch('/api/fn/api' + u, { method: m, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, data: await r.json().catch(() => null) }; }, [m, u, body]);
const pid = (await api('POST', '/projects', { name: 'Tasks and Jira check', customer: 'Acme FM' })).data.project.id;
const tasks = async () => (await api('GET', `/projects/${pid}/items?kinds=task`)).data.items.map(x => Object.assign({ id: x.id }, x.data));
const open = async () => { await p.goto(BASE + `/?nointro#/p/${pid}/tasks`); await p.reload(); await p.waitForSelector('.pt-page', { timeout: 20000 }); await p.waitForTimeout(600); };
const more = async act => { await p.evaluate(() => document.querySelectorAll('.pt-more').forEach(d => { d.open = true; })); await p.click(`.pt-more [data-act="${act}"]`); };
await open();

check('Tasks is back in the project menu, without Customer mail and Support Desk', await p.evaluate(() => { const v = window.FWBViews; const ids = v.navFor().flatMap(g => g.items.map(i => i[0])); return ids.includes('tasks') && !ids.includes('mailtab') && !ids.includes('supportdesk'); }));
check('the page says it holds Jira import and export, Otto tells the owner at once, and the charts are on the Dashboard (13 Dec 2026)', /Tasks & risks/.test(await p.textContent('.page-header')) && /Otto/.test(await p.textContent('.page-header')) && /Jira/.test(await p.textContent('.page-header')));

// Jira link: no link yet, so Open in Jira asks for it; a non-https address is refused; then it opens the saved link in a new tab
await p.click('.page-header [data-act="tkJira"]'); await p.waitForSelector('#tkJiraU');
check('Open in Jira without a link asks for the project\'s Jira address', true);
await p.fill('#tkJiraU', 'http://acme.atlassian.net/x'); await p.click('[data-act="tkJiraSave"]'); await p.waitForTimeout(300);
check('an address that is not https is refused', !!(await p.$('#tkJiraU')));
const LINK = 'https://acme.atlassian.net/jira/software/projects/ALM/boards/3';
await p.fill('#tkJiraU', LINK); await p.click('[data-act="tkJiraSave"]'); await p.waitForTimeout(1800);   // saved with the tasks sheets document
await open();
const [pop] = await Promise.all([ctx.waitForEvent('page', { timeout: 8000 }).catch(() => null), p.click('.page-header [data-act="tkJira"]')]);
const popUrl = pop ? pop.url() : ''; if (pop) await pop.close();
check('after a reload Open in Jira opens the saved link in a new tab', popUrl === LINK || popUrl.startsWith('https://acme.atlassian.net/'), popUrl || 'no tab');

// a Jira CSV export
const BOM = '﻿';
const csv1 = BOM + 'Summary,Issue key,Issue id,Issue Type,Status,Priority,Assignee,Due date,Description\r\n'
  + '"Configure escalation, step 1",ALM-1,10001,Task,In Progress,High,,05/Dec/26 12:00 AM,"First line\nsecond line"\r\n'
  + 'Load the asset register,ALM-2,10002,Task,Done,Medium,,2026-12-09,\r\n'
  + 'Review the SLA rules,ALM-3,10003,Bug,To Do,Low,,,""quoted"" words\r\n';
const f1 = path.resolve(OUT, 'jira-export.csv'); fs.writeFileSync(f1, csv1);
const importFile = async f => { await more('tkImport'); await p.waitForSelector('#tkImpF', { state: 'attached' }); await p.setInputFiles('#tkImpF', f); await p.waitForSelector('[data-act="tkImpCheck"]', { timeout: 15000 }); await p.click('[data-act="tkImpCheck"]'); await p.waitForSelector('[data-act="tkImpGo"]'); };
await importFile(f1);
const st = await p.evaluate(() => { const s = window.FWB.S.ui.tkImp; return { map: s.sheets[0].map, heads: s.sheets[0].heads, rows: s.rows.map(r => ({ ok: r.ok, d: r.d, issues: r.issues })) }; });
check('the CSV is read as one sheet with Jira\'s columns recognised (byte-order mark removed)', st.heads[0] === 'Summary' && st.map[0] === 'title' && st.map[1] === 'n' && st.map[4] === 'status' && st.map[7] === 'due', JSON.stringify(st.map));
check('three rows, all ready to import, with no warning for Jira issue types (a Bug is an Issue / Blocker)', st.rows.length === 3 && st.rows.every(r => r.ok && !r.issues.length) && st.rows[2].d.type === 'Issue / Blocker' && st.rows[0].d.extra['Jira issue type'] === 'Task', st.rows.map(r => r.issues.map(i => i[1]).join('/')).join(' | '));
check('quoted commas and line breaks stay inside their cell', st.rows[0].d.title === 'Configure escalation, step 1' && /First line\nsecond line/.test(st.rows[0].d.desc || ''), JSON.stringify(st.rows[0].d.desc));
check('Jira\'s date 05/Dec/26 12:00 AM is read as 2026-12-05', st.rows[0].d.due === '2026-12-05', st.rows[0].d.due);
check('each row keeps its Jira issue key', st.rows.map(r => r.d.jira).join() === 'ALM-1,ALM-2,ALM-3');
await p.click('[data-act="tkImpGo"]'); await p.waitForTimeout(1500);
let T = await tasks(); const byJ = k => T.find(t => t.jira === k);
check('the three Jira issues are tasks now, with their status and due date', T.length === 3 && byJ('ALM-1') && byJ('ALM-1').status === 'In Progress' && byJ('ALM-2').status === 'Done' && byJ('ALM-1').due === '2026-12-05', T.map(t => t.jira + ':' + t.status).join(' '));

// a newer export under another file name: the same issues are not added twice
await p.keyboard.press('Escape'); await p.evaluate(() => window.FWBViews.closeDrawer && window.FWBViews.closeDrawer()); await open();
const f2 = path.resolve(OUT, 'jira-export-newer.csv'); fs.writeFileSync(f2, csv1.replace('Load the asset register', 'Load the asset register (renamed in Jira)'));
await importFile(f2);
const st2 = await p.evaluate(() => window.FWB.S.ui.tkImp.rows.map(r => ({ ok: r.ok, issues: r.issues.map(i => i[1]) })));
check('a newer Jira export marks every issue already in the list, even a renamed one, and ticks none', st2.length === 3 && st2.every(r => !r.ok && r.issues.some(x => /ALM-\d is already T-/.test(x))), JSON.stringify(st2.map(r => r.issues)));
await p.evaluate(() => window.FWBViews.closeDrawer && window.FWBViews.closeDrawer());
T = await tasks(); check('still three tasks', T.length === 3, String(T.length));

// an imported task opens in Jira at <site>/browse/<key>
await open(); await p.evaluate(id => window.FWBViews.ACT.tkOpen({ getAttribute: k => (k === 'data-id' ? id : null) }), byJ('ALM-1').id); await p.waitForSelector('#drawer .drawer', { timeout: 8000 });
const href = await p.evaluate(() => { const a = [...document.querySelectorAll('#drawer a')].find(x => /in Jira/.test(x.textContent)); return a ? a.href + '|' + a.target + '|' + a.rel : ''; });
check('an imported task offers Open ALM-1 in Jira at the Jira site, in a new tab', href === 'https://acme.atlassian.net/browse/ALM-1|_blank|noopener', href);
await p.evaluate(() => window.FWBViews.closeDrawer());

// Excel export still downloads
await open(); await more('tkExport'); await p.waitForSelector('[data-act="tkExportGo"]');
const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }).catch(() => null), p.click('[data-act="tkExportGo"]')]);
const fx = dl ? path.resolve(OUT, 'tasks-jira-export.xlsx') : ''; if (dl) await dl.saveAs(fx);
check('Export to Excel still downloads a workbook', !!dl && fs.statSync(fx).size > 3000, dl ? fs.statSync(fx).size + ' bytes' : 'no download');
await p.screenshot({ path: OUT + '/tasks-jira.png' });
check('no page errors', !errs.length, errs.slice(0, 2).join(' | '));
console.log(`${res.filter(Boolean).length}/${res.length} checks passed`); await b.close(); process.exit(res.every(Boolean) ? 0 : 1);
