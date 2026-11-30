// Builders and document import (QA, 30 Nov 2026; docs/reports/QA-POST-BRD-2026-11-30.md). A customer's own Service Request document is imported on the
// module's page (Import a document, job import_module_spec); Claude, played through the real connector tools, reads it and proposes a custom picklist
// "Building Wing", a change to the existing Service Request form and a notification; a person applies each; the BRD and the Solution document carry them
// (a builder notification used to break the BRD's module chapters: channels is an object).
// Usage: node build.mjs; node tests/ui/devserver.mjs 4174; PW_CHANNEL=msedge node tests/ui/builders-import-check.mjs [baseUrl]
import { chromium } from 'playwright';
const BASE = process.argv[2] || 'http://localhost:4173';
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined }); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message)); const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'ok   ' : 'FAIL ') + n + (d !== undefined && d !== '' ? '  (' + String(d).slice(0, 300) + ')' : '')); };
await p.goto(BASE + '/?nointro'); await p.waitForSelector('[data-act]', { state: 'attached' });
const api = (method, path, body) => p.evaluate(async ([m, u, bd]) => { const r = await fetch('/api/fn/api' + u, { method: m, headers: { 'content-type': 'application/json' }, body: bd === undefined ? undefined : JSON.stringify(bd) }); let d = null; try { d = await r.json(); } catch (e) { } return { status: r.status, data: d }; }, [method, path, body]);
const tool = (name, body) => p.evaluate(async ([n, bd]) => { const r = await fetch('/api/fn/api/', { method: 'POST', headers: { 'content-type': 'application/json', 'x-work-mcp': '1', 'x-work-mcp-tool': n }, body: JSON.stringify(bd) }); let d = null; try { d = await r.json(); } catch (e) { } return { status: r.status, data: d }; }, [name, body]);
const putDoc = async (s, fn) => { const cur = (await api('GET', `/projects/${pid}/docs/${s}`)).data || {}; return api('PUT', `/projects/${pid}/docs/${s}`, { data: fn(cur.data || {}), baseVersion: cur.version || 0 }); };
const go = async view => { await p.evaluate(v => { location.hash = '#/p/' + location.hash.split('/')[2] + '/' + v; }, view); await p.waitForTimeout(2000); };
const ws = () => p.evaluate(() => JSON.parse(JSON.stringify({ add: ((window.FWB.S.ws.fieldOps || {}).serviceRequest || {}).add || [], form: (window.FWB.S.ws.formOps || {})['serviceRequest::servicerequestform'] || null, nts: window.FWB.S.ws.notifications || [] })));
const NAME = 'QA Builders ' + Date.now().toString(36);
const pid = (await api('POST', '/projects', { name: NAME, customer: 'Harbour QA' })).data.project.id;
await putDoc('planner', d => Object.assign(d, { scope: [{ id: 'sc1', text: 'Service requests', module: 'serviceRequest', status: 'matched', source: 'msa' }] }));
await putDoc('workshop', d => Object.assign(d, { requirements: [{ id: 'rq_b1', title: 'Requests record the building wing', objective: 'Dispatch by wing.', status: 'Confirmed', modules: ['serviceRequest'], classification: 'Must', acceptance: 'Every request has a wing.' }] }));
await p.goto(`${BASE}/?nointro#/p/${pid}/module/serviceRequest`); await p.reload(); await p.waitForSelector('main', { state: 'attached', timeout: 30000 }); await p.waitForTimeout(3000);
await p.evaluate(() => { const a = window.FWB.S.ui.asst; if (a && a.open) window.FWBViews.ACT.asstToggle(); });

// 1. The module page offers Import a document; the customer's file goes to Claude as an import job for this module
const imp = p.locator('[data-act="dsImport"]'); check('1 the Service Request page offers Import a document', await imp.count() > 0);
if (await imp.count()) { const fc = p.waitForEvent('filechooser', { timeout: 8000 }).catch(() => null); await imp.first().evaluate(el => el.click()); const ch = await fc;
  if (ch) await ch.setFiles({ name: 'Harbour SR form.csv', mimeType: 'text/csv', buffer: Buffer.from('Section,Field,Type,Required,Options\nDetails,Building Wing,Picklist,Yes,North|South|East\nDetails,Zone,Lookup,No,\nNotifications,Tell the requester when resolved,Email+WhatsApp,On Resolved,Requester\n') }); await p.waitForTimeout(3500); }
const jl = await tool('project_jobs', { action: 'list', project: NAME }); const job = ((jl.data && jl.data.jobs) || []).find(j => j.kind === 'import_module_spec');
// 2. Claude takes it (the claim carries the request: the file and the module), can fetch the file, proposes what it adds or changes, finishes
let ok2 = false, why2 = 'no job';
if (job) { const c = await tool('project_jobs', { action: 'claim', project: NAME, id: job.id }); const rq = (c.data && c.data.request) || {};
  check('1b the import job is for module:serviceRequest and carries the file', rq.section === 'module:serviceRequest' && !!rq.ref && /Harbour SR form\.csv/.test(rq.note || ''), JSON.stringify(rq).slice(0, 200));
  const fu = await tool('project_jobs', { action: 'file_urls', project: NAME, fileId: rq.ref });
  const sv = await tool('session_questions', { project: NAME, action: 'save_design', proposals: [
    { kind: 'field', module: 'Service Request', name: 'Building Wing', fieldType: 'Picklist', required: true, options: ['North', 'South', 'East'], why: 'The customer form has it', quote: 'Building Wing,Picklist,Yes', source: 'Harbour SR form.csv' },
    { kind: 'form', module: 'Service Request', name: 'servicerequestform', sections: [{ name: 'Details', fields: [{ field: 'Building Wing', required: true }, { field: 'Zone' }] }], why: 'Their form layout' },
    { kind: 'notification', module: 'Service Request', name: 'Tell the requester when resolved', trigger: 'state', state: 'Resolved', channels: ['email', 'whatsapp'], recipients: ['Requester'], subject: 'Your request is resolved', why: 'Row 4' }] });
  const f = await tool('project_jobs', { action: 'finish', project: NAME, id: job.id, status: 'done', summary: '3 proposals: 1 field, 1 form, 1 notification' });
  ok2 = c.status === 200 && fu.status === 200 && sv.status === 200 && f.status === 200; why2 = [c.status, fu.status, JSON.stringify(fu.data).slice(0, 80), sv.status, JSON.stringify(sv.data).slice(0, 120), f.status].join(' '); }
check('2 Claude claims it, fetches the imported file and saves three proposals', ok2, why2);
// 3. The module page shows them; a person applies each
await p.reload(); await p.waitForTimeout(3500); await p.evaluate(() => { const a = window.FWB.S.ui.asst; if (a && a.open) window.FWBViews.ACT.asstToggle(); });
const cards = await p.evaluate(() => [...document.querySelectorAll('.ds-p')].map(c => ({ t: c.innerText.split('\n').slice(0, 2).join(' | '), id: (c.querySelector('[data-act="dsApply"]') || {}).getAttribute ? c.querySelector('[data-act="dsApply"]').getAttribute('data-id') : '' })));
check('3 the Service Request page lists the three proposals; the form one says it changes the existing form', cards.length === 3 && cards.some(c => /Changes this form/.test(c.t)), JSON.stringify(cards.map(c => c.t)));
for (const k of ['A custom field', 'Changes this form', 'A notification']) { const c = cards.find(x => x.t.includes(k)); if (c) { await p.evaluate(id => document.querySelector(`[data-act="dsApply"][data-id="${id}"]`).click(), c.id); await p.waitForTimeout(2500); } }
const w = await ws();
const wing = w.add.find(x => /building wing/i.test(x.label || x.name)) || {};
check('3b the field is on Service Request: a required picklist with the three wings', /picklist/i.test(wing.type || '') && wing.required === true && (wing.options || []).length === 3, JSON.stringify(wing).slice(0, 200));
check('3c the existing Service Request form now has it, required', !!w.form && JSON.stringify(w.form.sections).includes(wing.name) && w.form.sections.some(s => s.fields.some(f => f.field === wing.name && f.required)), JSON.stringify(w.form || {}).slice(0, 200));
const nt = w.nts.find(x => /resolved/i.test(x.name)) || {};
check('3d the notification is in the Notification builder: on Resolved, by e-mail and WhatsApp, to the requester', nt.module === 'serviceRequest' && nt.trigger === 'state' && nt.channels && nt.channels.email && nt.channels.whatsapp && (nt.recipients || []).includes('Requester'), JSON.stringify(nt).slice(0, 200));
// 4. Downstream: the Notifications page, the BRD and the Solution document carry them
await go('notifications'); check('4 the Notifications page lists it', /Tell the requester when resolved/.test(await p.textContent('main')));
await go('brd'); await p.waitForTimeout(1500);
const blocks = await p.evaluate(() => JSON.stringify(window.FWBBrd.buildBlocks().blocks));
check('4b the BRD has the Service Request chapter with the field, the form and the notification (its channels in words)', /Building Wing/.test(blocks) && /Tell the requester when resolved/.test(blocks) && /Email, WhatsApp/.test(blocks), (blocks.match(/.{0,80}Tell the requester.{0,80}/) || [''])[0]);
await go('soldoc'); await p.waitForTimeout(2500); const sd = await p.textContent('main');
check('4c the Solution document carries the same field and notification', /Building Wing/.test(sd) && /Tell the requester when resolved/.test(sd));
check('5 no script errors on the way', !errs.length, errs.slice(0, 3).join(' ; '));
await api('DELETE', `/projects/${pid}`).catch(() => { });
console.log(res.filter(Boolean).length + '/' + res.length + ' passed'); await b.close(); process.exit(res.every(Boolean) ? 0 : 1);
