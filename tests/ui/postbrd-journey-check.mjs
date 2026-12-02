// After the BRD to go-live and handover in one run (QA, 30 Nov 2026), on a new project of the local preview: UAT test cases drafted from the confirmed
// requirements, a failed test logged as an issue, the FTR report and the UAT guide written by Claude, a video script for Comet, customer mail made a task
// and exported for Jira, the solution document written by Claude and brought in, the go-live decision. journey-check.mjs covers contract to BRD.
// Claude's part is played through the real connector tools (project_jobs, save_draft), as journey-check.mjs does. Report: docs/reports/QA-POST-BRD-2026-11-30.md
// Usage: node build.mjs; node tests/ui/devserver.mjs 4174; PW_CHANNEL=msedge node tests/ui/postbrd-journey-check.mjs [baseUrl]
import { chromium } from 'playwright';
import fs from 'node:fs';
const BASE = process.argv[2] || 'http://localhost:4173';
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined }); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true }); const p = await ctx.newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message)); const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'ok   ' : 'FAIL ') + n + (d !== undefined && d !== '' ? '  (' + String(d).slice(0, 300) + ')' : '')); };
// the Project assistant opens by itself when Claude work arrives (a saved draft, a finished job) and covers the page: keep it closed, this journey does not use it
await ctx.addInitScript(() => setInterval(() => { const a = window.FWB && window.FWB.S && window.FWB.S.ui && window.FWB.S.ui.asst; if (a && a.open && window.FWBViews) window.FWBViews.ACT.asstToggle(); }, 100));
await p.goto(BASE + '/?nointro'); await p.waitForSelector('[data-act]', { state: 'attached' });
const api = (method, path, body) => p.evaluate(async ([m, u, bd]) => { const r = await fetch('/api/fn/api' + u, { method: m, headers: { 'content-type': 'application/json' }, body: bd === undefined ? undefined : JSON.stringify(bd) }); let d = null; try { d = await r.json(); } catch (e) { } return { status: r.status, data: d }; }, [method, path, body]);
const tool = (name, body) => p.evaluate(async ([n, bd]) => { const r = await fetch('/api/fn/api/', { method: 'POST', headers: { 'content-type': 'application/json', 'x-work-mcp': '1', 'x-work-mcp-tool': n }, body: JSON.stringify(bd) }); let d = null; try { d = await r.json(); } catch (e) { } return { status: r.status, data: d }; }, [name, body]);
const putDoc = async (s, fn) => { const cur = (await api('GET', `/projects/${pid}/docs/${s}`)).data || {}; return api('PUT', `/projects/${pid}/docs/${s}`, { data: fn(cur.data || {}), baseVersion: cur.version || 0 }); };
const items = async k => (((await api('GET', `/projects/${pid}/items?kinds=${k}`)).data || {}).items || []).map(x => Object.assign({ id: x.id }, x.data || x));
const go = async view => { await p.evaluate(v => { location.hash = '#/p/' + location.hash.split('/')[2] + '/' + v; }, view); await p.waitForTimeout(1800); };
const main = async () => (await p.textContent('main')) || '';
const golive = async () => { await go('golivehc'); await p.waitForTimeout(800); return p.evaluate(() => Object.fromEntries(window.FWBViews.goliveLogic.rows().map(r => [r.id, r.state + ': ' + r.detail]))); };
const yes = async () => { const ok = p.locator('.dialog.cf [data-r="1"]'); await ok.waitFor({ timeout: 8000 }); await ok.click(); await p.waitForTimeout(1500); };
// Claude takes the newest waiting job of a kind, saves its draft and finishes it, as the Studio task on a teammate's PC does
const claude = async (kind, task, content) => {
  const l = await tool('project_jobs', { action: 'list', project: NAME }); const j = ((l.data && l.data.jobs) || []).find(x => x.kind === kind && /waiting|claimed/.test(x.status || 'waiting'));
  if (!j) return { ok: false, why: 'no waiting ' + kind + ' job: ' + l.status + ' ' + JSON.stringify(l.data).slice(0, 160) };
  const c = await tool('project_jobs', { action: 'claim', project: NAME, id: j.id }); const s = await tool('save_draft', { project: NAME, task, content });
  const f = await tool('project_jobs', { action: 'finish', project: NAME, id: j.id, status: 'done', summary: 'QA: ' + task + ' draft saved' });
  return { ok: c.status === 200 && s.status === 200 && f.status === 200, why: [c.status, s.status, f.status, JSON.stringify(s.data).slice(0, 160)].join(' '), draft: s.data && s.data.draftId };
};
const NAME = 'QA PostBRD ' + Date.now().toString(36);
const pid = (await api('POST', '/projects', { name: NAME, customer: 'Harbour QA' })).data.project.id;
const ME = await p.evaluate(() => (window.FWB && window.FWB.S.user && window.FWB.S.user.email) || '');
// the project as it stands after an approved BRD: Work Orders in scope, two confirmed requirements (one names a module outside the scope), an Org ID
await putDoc('planner', d => Object.assign(d, { scope: [{ id: 'sc1', text: 'Work order management', module: 'workorder', status: 'matched', source: 'msa' }] }));
await putDoc('workshop', d => Object.assign(d, { project: Object.assign({}, d.project || {}, { orgId: '400000077', facilioRegion: 'us' }), requirements: [
  { id: 'rq_q1', title: 'Work orders above 500 need approval', objective: 'The site manager approves costly work.', status: 'Confirmed', modules: ['workorder'], classification: 'Must', acceptance: 'A work order over 500 cannot start until it is approved.' },
  { id: 'rq_q2', title: 'Visitors sign in at reception', objective: 'Reception records every visitor.', status: 'Confirmed', modules: ['visitor'], classification: 'Should', acceptance: 'A visitor record exists for each visit.' }] }));
await p.goto(`${BASE}/?nointro#/p/${pid}/overview`); await p.reload(); await p.waitForSelector('main', { state: 'attached', timeout: 30000 }); await p.waitForTimeout(2500);

// 1. Go-live counts every confirmed requirement, also one under a module that is not in scope (it was counted nowhere before: "No confirmed requirement")
let gl = await golive();
check('1 go-live readiness counts both confirmed requirements', /^(gap|warn): 0 of 2 have a test case/.test(gl.cover || ''), gl.cover);
// 2. UAT: opening the UAT tab drafts a test case for each confirmed requirement
await go('delivery'); await p.click('[data-act="dlTab"][data-v="uat"]'); await p.waitForTimeout(4500);
let utc = await items('utc');
check('2 opening UAT drafts test cases from the confirmed requirements, the out-of-scope one included', utc.length >= 2 && ['rq_q1', 'rq_q2'].every(r => utc.some(c => JSON.stringify(c).includes(r))), utc.length + ' cases: ' + utc.map(c => c.title).join(' | '));
gl = await golive(); check('2b go-live now sees both requirements covered', /^ok: 2 of 2/.test(gl.cover || ''), gl.cover);
// 3. A tester records a failure and logs it: an Issue / Blocker task linked to the case; go-live shows it open
await go('delivery'); await p.click('[data-act="dlTab"][data-v="uat"]'); await p.waitForTimeout(1500);
const c1 = utc.find(c => JSON.stringify(c).includes('rq_q1')) || utc[0];
const sel = p.locator(`[data-change="utcStatus"][data-id="${c1.id}"]`);
if (await sel.count()) { await sel.selectOption('Failed'); await p.waitForTimeout(1500); }
const logBtn = p.locator(`[data-act="utcIssue"][data-id="${c1.id}"]`); if (await logBtn.count()) { await logBtn.click(); await p.waitForTimeout(2000); }
const c1b = (await items('utc')).find(c => c.id === c1.id) || {}; const issue = (await items('task')).find(t => t.id === c1b.issue) || {};
check('3 a failed test case is logged as an Issue / Blocker task, linked both ways', c1b.status === 'Failed' && issue.type === 'Issue / Blocker' && (issue.links || []).some(l => l.id === c1.id), c1b.status + ' / ' + (issue.title || 'no task'));
gl = await golive(); check('3b go-live shows the failed case and the open issue', /^warn: 1 failed/.test(gl.bad || '') && /^(warn|gap): 1 open/.test(gl.issues || ''), gl.bad + ' | ' + gl.issues);
// 4. FTR report: the button sends make_ftr; Claude writes the report; the page and go-live read it
await go('ftr'); await p.click('[data-act="ftrWrite"]'); await p.waitForTimeout(1500);
const FTR = 'FTR report for Harbour QA, written from the use cases and the test cases.\n\n## Work Orders\n\n### Use case: Approve costly work\n\n| ID | Test case | Steps | Expected | Result | Evidence |\n|---|---|---|---|---|---|\n| FT-1 | Approve a work order over 500 | Raise a 600 work order; submit | It waits for the site manager | Pass | screenshot 1 |\n| FT-2 | Start without approval | Raise a 600 work order; press Start | Start is refused | Fail | screenshot 2 |\n';
let cl = await claude('make_ftr', 'ftr', FTR); check('4 Claude takes the FTR job and saves the report as a draft', cl.ok, cl.why);
await p.reload(); await p.waitForTimeout(2500); await go('ftr'); await p.waitForTimeout(1500);
check('4b the FTR page shows the module, the test cases and their results', /Approve a work order over 500/.test(await main()) && /Start without approval/.test(await main()), (await main()).slice(0, 200));
gl = await golive(); check('4c go-live reads the FTR report: 1 of 2 passed, 1 failed', /^warn: 1 of 2 passed, 1 failed/.test(gl.ftr || ''), gl.ftr);
// 5. UAT guide: Claude writes it; the page shows the draft formatted (a table, not loose words and a row of dashes)
await api('POST', `/projects/${pid}/jobs`, { kind: 'make_guide', section: 'uat', note: 'QA' });
const UATG = '# UAT plan\n\nScope: Work Orders.\n\n| ID | Test case | Expected result |\n|---|---|---|\n| UT-1 | Approve a work order over 500 | It waits for the site manager |\n| UT-2 | Visitor signs in | A visitor record exists |\n\nTesters record the result of each case.\n' + 'Entry criteria: the build is deployed to the test org. '.repeat(3);
cl = await claude('make_guide', 'uat', UATG); check('5 Claude saves the UAT guide', cl.ok, cl.why);
await p.reload(); await p.waitForTimeout(2500); await go('uatguide'); await p.waitForTimeout(1500);
const ug = await p.evaluate(() => { const c = [...document.querySelectorAll('main .card')].find(x => /UT-1/.test(x.innerText)); return c ? { table: !!c.querySelector('table'), dashes: /-{5,}/.test(c.innerText), h: !!c.querySelector('h2,h3') } : null; });
check('5b the UAT guide page shows the draft with its heading and table', ug && ug.table && ug.h && !ug.dashes, JSON.stringify(ug));
gl = await golive(); check('5c go-live sees the UAT guide', /^ok:/.test(gl.uatguide || ''), gl.uatguide);
// 6. A video script for a Comet walkthrough: the make_guide recipe names a task save_draft accepts (it named vidguide, which was refused)
await api('POST', `/projects/${pid}/jobs`, { kind: 'make_guide', section: 'video', note: 'QA: approving a costly work order' });
const VID = '# Video script: approving a costly work order\n\nScene 1. The work order list. The presenter opens WO-1042 (sample data).\nScene 2. The Approve button. The site manager approves it.\n' + 'Say: only work above 500 waits for approval. '.repeat(4);
cl = await claude('make_guide', 'vidscript', VID); check('6 Claude saves the video script the guide recipe asks for', cl.ok, cl.why);
await p.reload(); await p.waitForTimeout(2500); await go('guides'); await p.waitForTimeout(2000);
await p.evaluate(() => { const a = window.FWB.S.ui.asst; if (a && a.open) window.FWBViews.ACT.asstToggle(); }); await p.waitForTimeout(400);   // the Project assistant slides over the page when Claude work runs; close it as a person would
const rv = p.locator('[data-act="tgReview"]'); if (await rv.count()) { await rv.first().click(); await p.waitForTimeout(1200); }
const drw = await p.evaluate(() => ((document.querySelector('.drawer') || {}).innerText || ''));
check('6b Drafts to review lists it as a Video script', /Video script/.test(drw), drw.slice(0, 200)); await p.keyboard.press('Escape');
// 7. Customer mail becomes a task when a person accepts it, and the Jira export keeps a mailed-in formula as text
const SUBJ = '=HYPERLINK("http://example.com","x") Harbour QA asset list for the work orders';
const mailOff = await p.evaluate(() => !!(window.FWBViews.featureHidden && window.FWBViews.featureHidden('mailtab')));   // Customer mail is switched off (src/features.js taskTools, 1 Dec 2026)
if (mailOff) { const r0 = await api('PUT', `/projects/${pid}/items/task/t_qa_mail`, { data: { title: 'Customer mail: Harbour QA asset list', status: 'To Do' } }); check('7 Customer mail is switched off: the task is made directly (mail steps skipped)', r0.status === 200, r0.status); }
else { const mt = await api('POST', `/projects/${pid}/mailtasks`, { mails: [{ messageId: 'qa-' + Date.now(), from: { name: 'Lee (Harbour)', email: 'lee@harbour.example' }, to: [ME], cc: [], subject: SUBJ, body: 'Please find the asset list for Harbour QA. Can you load it before the work order session?', receivedAt: new Date().toISOString() }] });
check('7 a customer mail to me is taken in as waiting mail', mt.status === 200 || mt.status === 201, mt.status + ' ' + JSON.stringify(mt.data).slice(0, 200));
await p.reload(); await p.waitForTimeout(2500); await go('mailtab'); await p.waitForTimeout(2500);   // the inbox list is kept 30 s (src/mailinbox.js load); the mail came in after it was read
const acc = p.locator('[data-act="mlAccept"]'); const nAcc = await acc.count(); if (nAcc) { await acc.first().click(); await p.waitForTimeout(800); if (await p.locator('.dialog.cf [data-r="1"]').count()) await yes(); await p.waitForTimeout(3000); }
check('7b accepting it makes a task', (await items('task')).some(t => /asset list/i.test(t.title || '')), nAcc + ' accept buttons'); }
const mtask = (await items('task')).find(t => /asset list/i.test(t.title || ''));
await go('tasks'); await p.waitForTimeout(2000);
if (mtask) await api('PUT', `/projects/${pid}/items/task/${mtask.id}`, { data: Object.assign({}, mtask, { id: undefined, priority: 'Low', title: SUBJ }) });   // a title typed or imported as it came, starting with =
await p.reload(); await p.waitForTimeout(2500); await go('tasks'); await p.waitForTimeout(2000);
const dlP = p.waitForEvent('download', { timeout: 15000 }).catch(() => null);
await p.evaluate(() => { const bt = document.querySelector('[data-act="tkExportJira"]'); if (bt) bt.click(); }); const dl = await dlP;
const csv = dl ? fs.readFileSync(await dl.path(), 'utf8') : ''; const row = csv.split(/\r?\n/).find(l => /asset list/i.test(l)) || '';
check('7c the Jira CSV keeps the mailed-in formula as text and uses Jira\'s Low priority', !!dl && /^"?'=HYPERLINK/.test(row) && /,Low,/.test(row), row.slice(0, 160) || 'no download');
// 8. Solution document: Write with Claude (Org ID set), Claude saves it, a person brings it in as its own document
await go('soldoc'); await p.waitForTimeout(2500); await p.click('[data-act="sdClaude"]'); await p.waitForTimeout(1500);
const SD = '# Solution Document QA\n\n## Work Orders\n\nWork orders above 500 wait for the site manager before they can start. The state flow has Submitted, Awaiting approval, Approved and In progress.\n\n## Roles\n\nThe site manager approves; technicians do the work.\n';
cl = await claude('build_solution_doc', 'soldoc', SD); check('8 Claude takes the solution document job and saves the document', cl.ok, cl.why);
await p.reload(); await p.waitForTimeout(2500); await go('soldoc'); await p.waitForTimeout(2500);
const use = p.locator('[data-act="sdUse"]'); const nUse = await use.count(); if (nUse) { await use.first().click(); await p.waitForTimeout(3000); }
const sdocs = ((await api('GET', `/projects/${pid}/docs/soldocs`)).data || {}).data || {};
check('8b Bring it in adds it as its own solution document, with Claude\'s title', nUse > 0 && (sdocs.list || []).some(x => /Solution Document QA/.test(x.name || '')), nUse + ' buttons; ' + (sdocs.list || []).map(x => x.name).join(' | '));
// 9. The go-live decision is recorded with a name and a date
await go('golivehc'); await p.waitForTimeout(1500); const dec = p.locator('[data-act="glDecide"][data-go="1"]');
if (await dec.count()) { await dec.click(); await yes(); }
const close = (await items('close')).find(x => x.id === 'golive') || {};
check('9 the go-live decision is saved with who and when', close.go === true && !!close.by && !!close.at, JSON.stringify(close).slice(0, 160));
check('10 no script errors on the way', !errs.length, errs.slice(0, 3).join(' ; '));
await api('DELETE', `/projects/${pid}`).catch(() => { });
console.log(res.filter(Boolean).length + '/' + res.length + ' passed'); await b.close(); process.exit(res.every(Boolean) ? 0 : 1);
