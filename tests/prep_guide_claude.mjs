// The part of the pre-session guide that follows each contract, written by the person's Claude (user, 1 Dec 2026): the job prep_guide asks Claude, the AI task prepguide
// gives Claude the contract sources and the instruction, save_draft keeps Claude's text as an unapproved draft, and only a project owner approves it. The page
// (src/wsplan.js) puts only an approved draft into the guide, without the [S#] source marks. Runs the real server on a stand-in platform; no real Claude.
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { KINDS } from '../work/server/_jobs.mjs';
import handler from '../work/server/api.mjs';
let n = 0; const t = async (name, fn) => { await fn(); n++; console.log('  ok  ' + name); };
const store = new Map();
const mkctx = email => ({ viewer: { email, role: 'viewer' }, app: { name: 'fwb' }, llm: async () => ({ choices: [{ message: { content: 'x' } }] }), secrets: { async get() { throw new Error('no secret'); } }, teams: { async send() { return { delivered: 0 }; } }, broadcast: async () => { },
  db: { async get(c, k) { const r = (store.get(c) || new Map()).get(k); return r ? { key: k, value: JSON.parse(r) } : null; }, async put(c, k, v) { if (!store.has(c)) store.set(c, new Map()); store.get(c).set(k, JSON.stringify(v)); return { key: k }; },
    async delete(c, k) { (store.get(c) || new Map()).delete(k); }, async list(c, o = {}) { const keys = [...(store.get(c) || new Map()).keys()].sort().filter(k => !o.prefix || k.startsWith(o.prefix)); return { items: keys.map(k => ({ key: k, value: JSON.parse(store.get(c).get(k)) })) }; } },
  files: { async uploadUrl() { return { url: 'https://x/put', file_id: 'f' }; }, async url() { return { url: 'https://x/get' }; }, async put() { return { file_id: 'p' }; }, async get() { return { text: async () => '' }; }, async delete() { } } });
const as = async (email, method, path, body, headers) => { const [p, q] = path.split('?'); const r = await handler({ method, path: p.replace(/^\/api/, ''), query: q || '', headers: headers || {}, text: async () => (body === undefined ? '' : JSON.stringify(body)) }, mkctx(email)); return { status: r.status, data: await r.json() }; };
const tool = (email, name, body) => as(email, 'POST', '/api/', body, { 'x-work-mcp': '1', 'x-work-mcp-tool': name });
const SAM = 'sam.k@facilio.com', KIM = 'kim.r@facilio.com';
const pid = (await as(SAM, 'POST', '/api/projects', { name: 'Al Test', customer: 'Acme' })).data.project.id;
assert.equal((await as(SAM, 'POST', `/api/projects/${pid}/members`, { email: KIM, role: 'editor' })).status, 201);
const TEXT = '## Your project in plain words\nThis contract sets up work orders and planned maintenance for three towers [S1].\n\n## Before each session\n- Session 1: bring the asset register and the SLA matrix [S2].\n- Session 2: bring the vendor list [S2].\n\n## Questions to think about\n- Who approves jobs above the cost limit?\n';

await t('the job asks Claude for this contract\'s part and names the task it saves under', async () => {
  assert.ok(KINDS.prep_guide, 'job kind prep_guide'); assert.match(KINDS.prep_guide.recipe, /get_task_pack with task prepguide/); assert.match(KINDS.prep_guide.recipe, /save_draft \(task prepguide/); assert.match(KINDS.prep_guide.recipe, /approves it before it goes into the guide/);
});
await t('Claude gets the contract sources and an instruction that keeps commercial and legal terms out', async () => {
  const r = await tool(KIM, 'get_task_pack', { project: pid, task: 'prepguide' }); assert.equal(r.status, 200, JSON.stringify(r.data).slice(0, 300));
  const j = JSON.stringify(r.data); assert.match(j, /Never include prices, fees, payment terms/); assert.match(j, /Before each session/);
});
await t('save_draft keeps Claude\'s text as an unapproved draft; an editor cannot approve it, the owner can', async () => {
  const s = await tool(KIM, 'save_draft', { project: pid, task: 'prepguide', content: TEXT }); assert.equal(s.status, 200, JSON.stringify(s.data)); assert.equal(s.data.status, 'draft'); const id = s.data.draftId;
  assert.match(s.data.url, /\/#\/p\/[^/]+\/rsplan$/,'the reply links to Requirement schedule, not the hidden Deliverables page'); assert.match(s.data.message, /Requirement schedule page .* project owner to approve/);
  assert.notEqual((await as(KIM, 'POST', `/api/projects/${pid}/ai/${id}/decision`, { decision: 'approve' })).status, 200, 'an editor cannot approve');
  const a = await as(SAM, 'POST', `/api/projects/${pid}/ai/${id}/decision`, { decision: 'approve' }); assert.equal(a.status, 200, JSON.stringify(a.data)); assert.equal(a.data.item.data.status, 'approved');
});
await t('the page asks, shows the draft and puts only an approved draft into the guide, without the [S#] marks', async () => {
  const w = fs.readFileSync(new URL('../src/wsplan.js', import.meta.url), 'utf8');
  assert.ok(w.includes("kind: 'prep_guide'") && w.includes('data-act="wpPrepAsk"') && w.includes('data-act="wpPrepApprove"'));
  assert.match(w, /const prepLatest = \(\) => prepDrafts\(\)\.find\(x => x\.status === 'approved'\)/, 'only an approved draft');
  assert.match(w, /forProject: fp && V\.md \? V\.md\(noRefs\(fp\.content\)\) : ''/, 'escaped by V.md, source marks taken out');
});
console.log(n + ' pre-session guide (Claude) checks passed');
