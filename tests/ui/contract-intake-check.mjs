// Contract intake (9 Nov 2026) in a real browser: nothing is analysed until the person presses Analyse contracts (the page shows the four steps and the state), the questions (in the Workshop room since 16 Nov 2026) are
// grouped by module, and the Solution page has a Core / Connected switch. Usage: node tests/ui/contract-intake-check.mjs [baseUrl]   (set PW_CHANNEL=msedge if needed)
import { chromium } from 'playwright';
const BASE = process.argv[2] || 'http://localhost:4173';
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined }); const p = await (await b.newContext({ viewport: { width: 1400, height: 1000 } })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message)); const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'ok   ' : 'FAIL ') + n + (d ? '  (' + d + ')' : '')); };
await p.goto(BASE + '/?nointro'); await p.waitForSelector('[data-act]');
const pid = await p.evaluate(async () => (await (await fetch('/api/fn/api/demo-project')).json()).id);
const api = (m, path, body) => p.evaluate(async ([pid, m, path, body]) => { const r = await fetch(`/api/fn/api/projects/${pid}${path}`, { method: m, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); return r.ok ? r.json() : { error: r.status }; }, [pid, m, path, body]);
const keep = {}; for (const k of ['msa_text', 'rs_questions']) { const r = await api('GET', '/docs/' + k); keep[k] = { data: r.data || null, version: r.version == null ? -1 : r.version }; }
const putDoc = async (k, data) => { const r = await api('GET', '/docs/' + k); return api('PUT', '/docs/' + k, { data, baseVersion: r.version == null ? -1 : r.version }); };
await putDoc('msa_text', { docs: [{ id: 'd1', role: 'msa', label: 'Master agreement', name: 'Test MSA.pdf', at: '2026-11-09T10:00:00Z', pages: [{ n: 1, text: 'The Supplier shall provide work order management for fourteen towers.' }, { n: 2, text: 'Integration with SAP through an API.' }], status: 'read' }], analysis: { at: '2026-11-01T10:00:00Z', by: 'Sam', fingerprint: 'an older set of documents' } });
await putDoc('rs_questions', { items: [
  { id: 'qb_1', order: 1, state: 'kept', text: 'Which of the fourteen towers run two shifts, and who hands the open work orders over between them?', category: 'workflow', track: 'core', module: 'workorder', why: 'handover rules', ref: 'MSA 1 p.1', quote: 'work order management for fourteen towers', priority: 'must', expected: 'names and times', history: [] },
  { id: 'qb_2', order: 2, state: 'kept', text: 'Which SAP version receives the purchase orders, who owns the API access, and what happens when it is down?', category: 'integration', track: 'connected', module: 'workorder', why: 'interface ownership', ref: 'MSA 1 p.2', quote: 'Integration with SAP through an API', priority: 'must', expected: 'version, owner, fallback', history: [] },
  { id: 'qb_3', order: 3, state: 'suggested', text: 'Which exclusions in Schedule B change the go-live scope?', category: 'scope', track: 'core', module: '', why: 'scope boundary', ref: '', quote: '', priority: 'should', expected: '', history: [] }], summaries: [] });
await p.goto(BASE + `/?nointro#/p/${pid}/msaintake`); await p.reload(); await p.waitForSelector('.md-card', { timeout: 25000 }); await p.waitForTimeout(1200);
const intake = await p.evaluate(() => ({ steps: [...document.querySelectorAll('.md-steps .md-st')].map(x => x.textContent.replace(/\s+/g, ' ').trim()), bar: (document.querySelector('.md-an') || {}).className || '', msg: (document.querySelector('.md-an-t') || {}).textContent || '', btn: (document.querySelector('[data-act="mdAnalyse"]') || {}).textContent || '' }));
check('four steps are shown: add, analyse, review the kick-off, questions and solutions', intake.steps.length === 4 && /Add the contract documents/.test(intake.steps[0]) && /Analyse contracts/.test(intake.steps[1]) && /Questions and solutions/.test(intake.steps[3]), intake.steps.join(' | '));
check('documents changed since the last analysis: the page says so and offers Analyse contracts (nothing re-reads by itself)', /stale/.test(intake.bar) && /changed since the last analysis/i.test(intake.msg) && /Analyse contracts/.test(intake.btn), intake.bar + ' | ' + intake.btn);
await p.click('[data-act="mdAnalyse"]'); await p.waitForTimeout(800);
const dlg = await p.evaluate(() => document.body.innerText); check('pressing it asks first and says what will be read (documents and pages)', /Analyse the contracts/.test(dlg) && /1 document/.test(dlg) && /2 pages/.test(dlg));
await p.getByRole('button', { name: 'Analyse', exact: true }).last().click().catch(() => { }); await p.waitForTimeout(2500);
const after = await api('GET', '/docs/msa_text'); check('after "Analyse" the analysis is stamped with who and when, for exactly these documents', after.data && after.data.analysis && after.data.analysis.by && after.data.analysis.fingerprint !== 'an older set of documents', JSON.stringify(after.data && after.data.analysis).slice(0, 100));
// questions: the Questions tab is part of the Workshop room now (user, 16 Nov 2026, src/shell.js go()): the old link lands there, and the bank's questions are listed by module
await p.goto(BASE + `/?nointro#/p/${pid}/rsquestions`); await p.reload(); await p.waitForSelector('.ws-side', { timeout: 25000 }); await p.waitForTimeout(1200);
const q1 = await p.evaluate(() => ({ view: window.FWB.S.ui.view, groups: [...document.querySelectorAll('.ws-side .ws-sg')].map(g => ({ h: (g.querySelector('.ws-sgh b') || {}).textContent || '', qs: [...g.querySelectorAll('.ws-si')].map(x => x.getAttribute('aria-label') || '') })) }));
const grpOf = re => q1.groups.findIndex(g => g.qs.some(x => re.test(x)));
check('the old Questions link opens the Workshop room', q1.view === 'workshop', q1.view);
check('the bank questions are there, grouped by module: the two work order ones together (a planned session shows only its own modules, so the contract-wide one is not asserted)', grpOf(/fourteen towers run two shifts/) >= 0 && grpOf(/fourteen towers run two shifts/) === grpOf(/SAP version receives/) && /Work Order/.test(q1.groups[grpOf(/SAP version receives/)].h), JSON.stringify(q1.groups.map(g => g.h + ' ' + g.qs.length)));
// solution: the same switch over the list of areas
await p.goto(BASE + `/?nointro#/p/${pid}/solution`); await p.reload(); await p.waitForSelector('.cs-sol-tseg', { timeout: 25000 }); await p.waitForTimeout(800);
const s1 = await p.evaluate(() => [...document.querySelectorAll('.cs-sol-g h3')].map(x => x.textContent)); await p.click('.cs-sol-tseg button:nth-child(3)'); await p.waitForTimeout(300); const s2 = await p.evaluate(() => [...document.querySelectorAll('.cs-sol-g h3')].map(x => x.textContent));
check('Solution: Connected lists only the Integrations and Connected apps areas', s2.length >= 1 && s2.every(x => /Integrations|Connected apps/.test(x)) && s1.length > s2.length, s1.join(',') + ' -> ' + s2.join(','));
await p.click('.cs-sol-tseg button:nth-child(2)'); await p.waitForTimeout(300); const s3 = await p.evaluate(() => [...document.querySelectorAll('.cs-sol-g h3')].map(x => x.textContent)); check('Core hides them', s3.length >= 1 && !s3.some(x => /Integrations|Connected apps/.test(x)), s3.join(','));
// put the demo project back as it was
for (const k of ['msa_text', 'rs_questions']) { const r = await api('GET', '/docs/' + k); await api('PUT', '/docs/' + k, { data: keep[k].data || {}, baseVersion: r.version == null ? -1 : r.version }); }
check('no page errors', errs.length === 0, errs.slice(0, 2).join(' | '));
console.log(res.filter(Boolean).length + '/' + res.length + ' checks passed'); await b.close(); process.exit(res.every(Boolean) ? 0 : 1);
