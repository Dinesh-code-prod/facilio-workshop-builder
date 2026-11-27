// Contract intake to BRD in one run (QA, 27 Nov 2026), on a new project of the local preview. The hand-offs between the stages had no test that ran
// both ends together (docs/reports/QA-FULL-PRODUCT-2026-11-27/): Claude's MSA extraction drafts the kick-off; opening the kick-off fills the project
// plan and the requirement sessions; Claude's transcript findings are confirmed by a person on Checks & validations; Send to the BRD makes them
// Confirmed requirements; the BRD carries them; a finding taken back takes its requirement back to Draft and out of the BRD; an approved BRD is locked.
// Claude's part is played through the real connector tools (POST /api/fn/api/ with x-work-mcp-tool), as tests/msa_extract.mjs does on the server.
// Usage: node build.mjs; node tests/ui/devserver.mjs 4173; PW_CHANNEL=msedge node tests/ui/journey-check.mjs [baseUrl]
import { chromium } from 'playwright';
const BASE = process.argv[2] || 'http://localhost:4173';
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined }); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message)); const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'ok   ' : 'FAIL ') + n + (d !== undefined && d !== '' ? '  (' + String(d).slice(0, 300) + ')' : '')); };
await p.goto(BASE + '/?nointro'); await p.waitForSelector('[data-act]', { state: 'attached' });
const api = (method, path, body) => p.evaluate(async ([m, u, bd]) => { const r = await fetch('/api/fn/api' + u, { method: m, headers: { 'content-type': 'application/json' }, body: bd === undefined ? undefined : JSON.stringify(bd) }); let d = null; try { d = await r.json(); } catch (e) { } return { status: r.status, data: d }; }, [method, path, body]);
const tool = (name, body) => p.evaluate(async ([n, bd]) => { const r = await fetch('/api/fn/api/', { method: 'POST', headers: { 'content-type': 'application/json', 'x-work-mcp': '1', 'x-work-mcp-tool': n }, body: JSON.stringify(bd) }); return { status: r.status, data: await r.json() }; }, [name, body]);
const doc = async s => ((await api('GET', `/projects/${pid}/docs/${s}`)).data || {}).data || {};
const go = async view => { await p.evaluate(v => { location.hash = '#/p/' + location.hash.split('/')[2] + '/' + v; }, view); await p.waitForTimeout(1500); };
const NAME = 'QA Journey ' + Date.now().toString(36);
const pid = (await api('POST', '/projects', { name: NAME, customer: 'Riverside QA' })).data.project.id;
await p.goto(`${BASE}/?nointro#/p/${pid}/msaintake`); await p.reload(); await p.waitForSelector('.sb-item, .mt-bar', { state: 'attached', timeout: 30000 }); await p.waitForTimeout(1500);

// 1. Contract intake: nothing is analysed by itself
check('1 Contract intake opens and says nothing is analysed yet', /Contract intake/.test(await p.textContent('main')) && !(await doc('kickoff_pack')).status, (await p.textContent('main h1')) || '');
// 2. Claude reads the MSA and saves the extraction into the project: the kick-off is drafted (zero-click path, _msaapi.mjs fillExisting)
const X = { customer: 'Riverside QA', projectName: NAME, contract: { start: '2026-12-01', end: '2027-03-31', durationDays: 120, term: '24 months', origin: 'contract' },
  scope: [{ text: 'Work order management', status: 'confirmed', origin: 'contract', source: { page: 4 } }, { text: 'Asset register', status: 'confirmed', origin: 'contract', source: { page: 4 } }, { text: 'Payroll', status: 'excluded', origin: 'contract', source: { page: 9 } }],
  modules: [{ name: 'Work Orders', origin: 'contract', source: { page: 4 } }, { name: 'Assets', origin: 'contract', source: { page: 4 } }],
  commitments: [{ text: 'Go-live within 120 days of kick-off', date: '2027-03-31', origin: 'contract', source: { page: 6 } }], deliverables: [{ text: 'Configured work order module', origin: 'contract', source: { page: 7 } }],
  customerResponsibilities: [{ text: 'Provide the asset list within 10 days', origin: 'contract', source: { page: 8 } }], facilioResponsibilities: [{ text: 'Run requirement workshops', origin: 'contract', source: { page: 8 } }],
  training: [{ text: 'Two admin training sessions', origin: 'contract' }], supportAndHandover: [{ text: '30 days hypercare', origin: 'contract' }] };
const ex = await tool('msa_extraction_save', { project: NAME, source: { system: 'sharepoint', ref: 'qa/Riverside MSA.pdf', label: 'Riverside MSA.pdf' }, extraction: X });
check('2 Claude\'s MSA extraction is saved and drafts the kick-off in the project', ex.status === 200 && ex.data.kickoffDrafted === true, ex.status + ' ' + JSON.stringify(ex.data).slice(0, 200));
const pack = await doc('kickoff_pack'); const pl0 = await doc('planner');
check('2b the kick-off pack is a draft (never approved by Claude) and the planner holds the contract scope', (pack.status || 'draft') === 'draft' && JSON.stringify(pl0).includes('Work order management'), 'status ' + pack.status);
// 3. Opening the kick-off fills the project plan and the requirement sessions (browser rules syncStruct / syncSessions in src/kickoff.js)
// the plan is built when the introduction renders, the sessions when the Requirement schedule renders (V.planSessions.html)
await p.reload(); await p.waitForTimeout(1500); await go('intro'); await p.waitForTimeout(2500); await go('rsplan'); { const tb = p.locator('[data-act="rsTab"][data-v="plan"]'); if (await tb.count()) await tb.first().click(); } await p.waitForTimeout(3000);
const struct = await doc('plan_struct'), pl1 = await doc('planner');
const nRows = (struct.rows || []).length, nSess = (pl1.sessions || []).length;
check('3 the project plan is built from the kick-off draft', nRows > 0, nRows + ' plan rows');
check('3b the requirement sessions are built from it, for the modules in scope', nSess > 0 && /work order/i.test(JSON.stringify(pl1.sessions)), nSess + ' sessions: ' + (pl1.sessions || []).map(s => s.title || s.name).slice(0, 6).join(' | '));
// 3c. A person changes a session; then the contract is analysed again (a new extraction version drafts the kick-off again). The person's sessions are kept
// and Checks & validations says the kick-off changed after them, until it is marked as checked (user, 27 Nov 2026: out-of-date warnings)
const sid = (pl1.sessions || [])[0] && pl1.sessions[0].id;
await p.evaluate(id => window.FWBViews.ACT.editSession({ getAttribute: () => id }), sid); await p.waitForSelector('#ss_title');
await p.fill('#ss_title', 'Work orders deep dive (renamed by the team)'); await p.click('#drawer [data-act="saveSession"]'); await p.waitForTimeout(2500);
const X2 = JSON.parse(JSON.stringify(X)); X2.modules.push({ name: 'Inventory', origin: 'contract', source: { page: 5 } }); X2.scope.push({ text: 'Inventory management', status: 'confirmed', origin: 'contract', source: { page: 5 } });
const ex2 = await tool('msa_extraction_save', { project: NAME, source: { system: 'sharepoint', ref: 'qa/Riverside MSA.pdf', label: 'Riverside MSA.pdf' }, extraction: X2, baseVersion: 1 });
const built2 = (await doc('kickoff_pack')).builtAt;
await p.reload(); await p.waitForTimeout(1500); await go('rsplan'); { const tb = p.locator('[data-act="rsTab"][data-v="plan"]'); if (await tb.count()) await tb.first().click(); } await p.waitForTimeout(3000);
const pl2 = await doc('planner');
check('3c the contract is analysed again (new kick-off draft) and the session the team renamed is kept, not replaced', ex2.status === 200 && built2 && built2 !== pack.builtAt && (pl2.sessions || []).some(s => /renamed by the team/.test(s.title || '')) && !!pl2.sessionsEditedAt, ex2.status + ' ' + (pl2.sessions || []).map(s => s.title).join(' | '));
await go('checks'); { const vt = p.locator('[data-act="chkTab"][data-v="validation"]'); if (await vt.count()) await vt.first().click(); } await p.waitForTimeout(1500);
const warnTxt = await p.textContent('main'); const ackBtn = p.locator('[data-act="chkAck"][data-k="sessions_vs_kickoff"]');
check('3d Checks & validations warns that the kick-off was drafted again after the sessions were changed, with Mark as checked', /drafted again on .* after the sessions were changed by hand/.test(warnTxt) && await ackBtn.count() > 0, (warnTxt.match(/The kick-off was drafted again[^.]*\./) || [''])[0]);
if (await ackBtn.count()) { await ackBtn.first().click(); await p.waitForTimeout(2500); }
check('3e Mark as checked hides it and is saved with the project', !(await p.locator('[data-act="chkAck"][data-k="sessions_vs_kickoff"]').count()) && ((await doc('workshop')).staleAck || {}).sessions_vs_kickoff === built2);
// 4. A session happens: Claude saves the transcript and what it shows (proposals only)
const tr = await tool('session_questions', { project: NAME, action: 'save_transcript', title: 'Work order session', date: '2026-12-03', source: 'file', ref: 'qa:wo1', text: 'Asha: how should urgent work orders be approved? Ravi: urgent work orders above 500 need the site manager to approve them.' });
const tid = tr.data && tr.data.transcriptId;
const fd = await tool('session_questions', { project: NAME, action: 'save_findings', transcriptId: tid, findings: [{ kind: 'ask', text: 'Urgent work orders above 500 need site manager approval', quote: 'urgent work orders above 500 need the site manager to approve them', speaker: 'Ravi', at: '00:00:12' }] });
check('4 Claude saves the session transcript and one finding, as a proposal to review', tr.status === 200 && fd.status === 200 && fd.data.added === 1, tr.status + ' / ' + fd.status + ' ' + JSON.stringify(fd.data).slice(0, 160));
const fid = ((await doc('rs_findings')).items || [])[0]?.id;
check('4b the finding waits for a person (status open), nothing reached the requirements yet', ((await doc('rs_findings')).items || [])[0]?.status === 'open' && !((await doc('workshop')).requirements || []).length);
// 5. A person confirms it on Checks & validations with the team's answer, then sends confirmed items to the BRD
await p.reload(); await p.waitForTimeout(1500); await go('rschecks'); await p.waitForTimeout(1200);
const ask = p.locator(`[data-act="rsAsk"][data-id="${fid}"][data-s="confirmed"]`);
check('5 Checks & validations lists the finding with Confirm', await ask.count() > 0, await ask.count() + ' buttons');
if (await ask.count()) { await ask.first().click(); await p.waitForSelector('#rs_sol'); await p.fill('#rs_sol', 'Two-level approval: supervisor, then site manager, above 500.'); await p.click('[data-act="rsAskSave"]'); await p.waitForTimeout(2500); }
const f1 = ((await doc('rs_findings')).items || []).find(x => x.id === fid) || {};
check('5b the finding is saved as confirmed, with who and the team\'s answer', f1.status === 'confirmed' && /Two-level approval/.test(f1.solution || '') && !!f1.by, f1.status + ' ' + (f1.by || ''));
let req = ((await doc('workshop')).requirements || []).find(r => r.source && r.source.finding === fid);
if (!req || req.status !== 'Confirmed') { const send = p.locator('[data-act="rsToBrd"]'); if (await send.count()) { await send.first().click(); await p.waitForTimeout(2500); } req = ((await doc('workshop')).requirements || []).find(r => r.source && r.source.finding === fid); }
check('5c the confirmed finding becomes a Confirmed requirement that keeps its quote and transcript (traceability)', req && req.status === 'Confirmed' && req.source.transcriptId === tid && /site manager/.test(req.source.quote || ''), req ? req.id + ' ' + req.status : 'no requirement');
// 6. The BRD carries the confirmed requirement
await go('brd'); await p.waitForTimeout(2000);
const brdText = async () => p.evaluate(() => JSON.stringify(window.FWBBrd.buildBlocks().blocks));
check('6 the BRD is built and carries the confirmed requirement and the team\'s answer', /Urgent work orders above 500/.test(await brdText()) && /Two-level approval/.test(await brdText()), req && req.id);
check('6b the BRD page shows it', /Urgent work orders above 500/.test(await p.textContent('main')));
// 7. Downstream change: the finding is taken back (dismissed); its requirement goes back to Draft and leaves the BRD, nothing is deleted
await go('rschecks'); await p.waitForTimeout(1200);
const dis = p.locator(`[data-act="rsDecide"][data-id="${fid}"][data-s="open"]`);   // a confirmed row offers Reopen
if (await dis.count()) { await dis.first().click(); await p.waitForTimeout(2500); }
const sendAgain = p.locator('[data-act="rsToBrd"]'); if (await sendAgain.count()) { await sendAgain.first().click(); await p.waitForTimeout(2000); }
const req2 = ((await doc('workshop')).requirements || []).find(r => r.source && r.source.finding === fid);
const f2 = ((await doc('rs_findings')).items || []).find(x => x.id === fid) || {};
check('7 a finding taken back takes its requirement back to Draft (kept, not deleted)', req2 && req2.status !== 'Confirmed', (req2 ? req2.status : 'requirement gone') + '; finding ' + f2.status + '; dismiss buttons ' + await dis.count());
await go('brd'); await p.waitForTimeout(1500);
check('7b the BRD no longer lists it as a confirmed requirement', !(await p.evaluate(() => window.FWBBrd.buildBlocks().blocks.some(x => x.t === 'table' && JSON.stringify(x.rows || []).includes('Urgent work orders above 500') && JSON.stringify(x.rows).includes('Confirmed')))));
// 8. Sign-off: an approved BRD cannot be changed through the API by anyone until the owner reopens it (server, api.mjs)
const cur = (await api('GET', `/projects/${pid}/docs/brddoc`)).data; const REV = Object.fromEntries(['intro', 'requirements', 'flows', 'fields', 'apps', 'contract'].map(k => [k, { by: 'QA', at: '2026-11-27' }]));
const ap = await api('PUT', `/projects/${pid}/docs/brddoc`, { data: Object.assign({}, cur.data || {}, { status: 'approved', review: REV, edits: { qa1: 'Signed text' } }), baseVersion: cur.version || 0 });
const v2 = (await api('GET', `/projects/${pid}/docs/brddoc`)).data;
const ch = await api('PUT', `/projects/${pid}/docs/brddoc`, { data: Object.assign({}, v2.data, { edits: { qa1: 'Changed after sign-off' } }), baseVersion: v2.version });
check('8 the owner approves the BRD after the review ticks; a later change to its text is refused until it is reopened', ap.status === 200 && ch.status === 403, ap.status + ' / ' + ch.status);
await p.reload(); await p.waitForTimeout(1500); await go('brd'); await p.waitForTimeout(1500);
check('8b the BRD page shows it approved and locked', /approved and locked/i.test(await p.textContent('main')));
check('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
await b.close(); console.log(res.filter(Boolean).length + '/' + res.length + ' journey checks passed'); process.exit(res.every(Boolean) ? 0 : 1);
