// Approval state rules on the server (QA, 27 Nov 2026): the BRD (main and a second BRD) and the kick-off pack move Draft -> Approved -> reopened only
// as the page allows. Who may approve or reopen, approval only after every part is ticked off, and an approved BRD's text locked for every role
// (the page locks it; before this the API let an editor change a signed-off BRD). Stand-in platform as tests/access_probe.mjs.
import assert from 'node:assert/strict';
import handler from '../work/server/api.mjs';

let n = 0; const t = async (name, fn) => { await fn(); n++; console.log('  ok  ' + name); };
const store = new Map();
const mkctx = email => ({ viewer: { email, role: 'viewer' }, app: { name: 'fwb' }, llm: async () => ({}), secrets: { async get() { throw new Error('no secret'); } },
  db: { async get(c, k) { const r = (store.get(c) || new Map()).get(k); return r ? { key: k, value: JSON.parse(r) } : null; }, async put(c, k, v) { if (!store.has(c)) store.set(c, new Map()); store.get(c).set(k, JSON.stringify(v)); return { key: k }; }, async delete(c, k) { (store.get(c) || new Map()).delete(k); },
    async list(c, o = {}) { const keys = [...(store.get(c) || new Map()).keys()].sort().filter(k => !o.prefix || k.startsWith(o.prefix)); return { items: keys.map(k => ({ key: k, value: JSON.parse(store.get(c).get(k)) })), cursor: null }; } },
  files: {} });
const as = async (e, m, p, b) => { const r = await handler({ method: m, path: p.replace(/^\/api/, ''), query: '', headers: {}, text: async () => b === undefined ? '' : JSON.stringify(b) }, mkctx(e)); return { status: r.status, data: await r.json() }; };
const OWN = 'sam.k@facilio.com', ED = 'kim.r@facilio.com';
const pid = (await as(OWN, 'POST', '/api/projects', { name: 'States', customer: 'C' })).data.project.id;
assert.equal((await as(OWN, 'POST', `/api/projects/${pid}/members`, { email: ED, role: 'editor' })).status, 201);
const DOC = `/api/projects/${pid}/docs/brddoc`, KO = `/api/projects/${pid}/docs/kickoff_pack`;
const ticks = ids => Object.fromEntries(ids.map(k => [k, { by: 'Sam', at: '2026-11-27' }]));
const REVIEW = ticks(['intro', 'requirements', 'flows', 'fields', 'apps', 'contract']);
const cur = async () => (await as(OWN, 'GET', DOC)).data;
const put = async (who, data) => as(who, 'PUT', DOC, { data, baseVersion: (await cur()).version });

await t('a draft BRD: an editor edits it, but cannot approve it (403); the owner cannot approve before every part is ticked off (409)', async () => {
  assert.equal((await put(ED, { status: 'draft', edits: { b1: 'First text' } })).status, 200);
  assert.equal((await put(ED, { status: 'approved', review: REVIEW, edits: { b1: 'First text' } })).status, 403);
  assert.equal((await put(OWN, { status: 'approved', review: ticks(['intro']), edits: { b1: 'First text' } })).status, 409);
  assert.equal((await cur()).data.status, 'draft');
});
await t('the owner approves; then nobody, the owner included, changes its text, inserted blocks, hidden blocks or figure sizes (403)', async () => {
  assert.equal((await put(OWN, { status: 'approved', review: REVIEW, edits: { b1: 'First text' } })).status, 200);
  const base = { status: 'approved', review: REVIEW, edits: { b1: 'First text' } };
  for (const who of [ED, OWN]) for (const change of [{ edits: { b1: 'Changed' } }, { inserts: { b1: [{ id: 'i1', t: 'p', text: 'x' }] } }, { hidden: { b2: true } }, { figSize: { f1: 'wide' } }]) {
    const r = await put(who, Object.assign({}, base, change)); assert.equal(r.status, 403, who + ' ' + JSON.stringify(change)); assert.match(r.data.error, /approved and locked/);
  }
  assert.equal((await cur()).data.edits.b1, 'First text');
});
await t('an approved BRD still records exports, review ticks and logos (they are not its text)', async () => {
  assert.equal((await put(ED, { status: 'approved', review: REVIEW, edits: { b1: 'First text' }, exports: [{ fmt: 'docx', at: '2026-11-27' }], logos: { customer: { fileId: 'f1' } } })).status, 200);
  assert.equal((await cur()).data.exports.length, 1);
});
await t('an editor cannot reopen it (403); the owner reopens it and edits in the same save; then the editor edits again', async () => {
  assert.equal((await put(ED, { status: 'draft', review: REVIEW, edits: { b1: 'Sneaky' } })).status, 403);
  assert.equal((await put(OWN, { status: 'draft', review: REVIEW, edits: { b1: 'Reopened text' } })).status, 200);
  assert.equal((await put(ED, { status: 'draft', review: REVIEW, edits: { b1: 'Editor again' } })).status, 200);
});
await t('a second BRD (brddoc.docs) has its own state: approving it locks only it, the main BRD stays editable', async () => {
  const main = (await cur()).data; const two = { status: 'approved', review: REVIEW, edits: { x: 'Second BRD text' } };
  assert.equal((await put(OWN, Object.assign({}, main, { list: [{ id: 'main' }, { id: 'b2' }], docs: { b2: two } }))).status, 200);
  assert.equal((await put(ED, Object.assign({}, (await cur()).data, { docs: { b2: Object.assign({}, two, { edits: { x: 'Changed' } }) } }))).status, 403);
  assert.equal((await put(ED, Object.assign({}, (await cur()).data, { edits: { b1: 'Main still open' } }))).status, 200);
});
await t('a stale save is refused, not overwritten (version check)', async () => {
  const v = (await cur()).version; assert.equal((await as(ED, 'PUT', DOC, { data: Object.assign({}, (await cur()).data, { edits: { b1: 'A' } }), baseVersion: v })).status, 200);
  const r = await as(ED, 'PUT', DOC, { data: Object.assign({}, (await cur()).data, { edits: { b1: 'B' } }), baseVersion: v }); assert.equal(r.status, 409, 'second save on the old version');
});
await t('the kick-off pack: an editor cannot approve it; the owner approves only with every section ticked off and no open change request', async () => {
  const kv = async () => (await as(OWN, 'GET', KO)).data.version;
  assert.equal((await as(ED, 'PUT', KO, { data: { status: 'approved' }, baseVersion: await kv() })).status, 403);
  assert.equal((await as(OWN, 'PUT', KO, { data: { status: 'approved', review: ticks(['scope']) }, baseVersion: await kv() })).status, 409);
  assert.equal((await as(OWN, 'PUT', `/api/projects/${pid}/docs/kickoff_cr`, { data: { items: [{ id: 'c1', status: 'open' }] }, baseVersion: 0 })).status, 200);
  const all = ticks(['scope', 'dates', 'gaps', 'deck', 'sessions']);
  assert.equal((await as(OWN, 'PUT', KO, { data: { status: 'approved', review: all }, baseVersion: await kv() })).status, 409, 'open change request');
  assert.equal((await as(OWN, 'PUT', `/api/projects/${pid}/docs/kickoff_cr`, { data: { items: [{ id: 'c1', status: 'dismissed' }] }, baseVersion: 1 })).status, 200);
  assert.equal((await as(OWN, 'PUT', KO, { data: { status: 'approved', review: all }, baseVersion: await kv() })).status, 200);
  assert.equal((await as(ED, 'PUT', KO, { data: { status: 'approved', review: all, note: 'changed' }, baseVersion: await kv() })).status, 403, 'editor changing an approved kick-off');
});
console.log(n + ' approval state checks passed');
