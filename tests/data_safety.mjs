// Data safety (user, 30 Nov 2026; work/server/_safety.mjs): a deleted record goes to the Recycle bin and an owner restores it; someone who is not an owner cannot
// delete more than 10 records in 10 minutes nor cut a quarter of the requirements in one save; earlier document versions are kept and an owner restores one;
// the owners are told when the brake is hit; a new member is a viewer unless the owner chooses. Stand-in platform as tests/notify.mjs.
import assert from 'node:assert/strict';
import handler from '../work/server/api.mjs';
import { listSizes, shrinks, deleteWindow, titleOf, DELETE_LIMIT } from '../work/server/_safety.mjs';
let n = 0; const t = async (name, fn) => { await fn(); n++; console.log('  ok  ' + name); };
const store = new Map();
const mkctx = email => ({ viewer: { email, role: 'viewer' }, app: { name: 'fwb' }, llm: async () => ({}), secrets: { async get() { throw new Error('no secret'); } },
  db: { async get(c, k) { const r = (store.get(c) || new Map()).get(k); return r ? { key: k, value: JSON.parse(r) } : null; }, async put(c, k, v) { if (!store.has(c)) store.set(c, new Map()); store.get(c).set(k, JSON.stringify(v)); return { key: k }; },
    async delete(c, k) { (store.get(c) || new Map()).delete(k); }, async list(c, o = {}) { const keys = [...(store.get(c) || new Map()).keys()].sort().filter(k => !o.prefix || k.startsWith(o.prefix)); return { items: keys.map(k => ({ key: k, value: JSON.parse(store.get(c).get(k)) })), cursor: null }; } },
  files: {} });
const as = async (email, method, path, body) => { const [p, q] = path.split('?'); const r = await handler({ method, path: p.replace(/^\/api/, ''), query: q || '', headers: {}, text: async () => (body === undefined ? '' : JSON.stringify(body)) }, mkctx(email)); return { status: r.status, data: await r.json() }; };
const SAM = 'sam.k@facilio.com', KIM = 'kim.r@facilio.com', NEW = 'new.guy@facilio.com';
const pid = (await as(SAM, 'POST', '/api/projects', { name: 'Safety', customer: 'Acme' })).data.project.id; const P = `/api/projects/${pid}`;
const reqs = k => Array.from({ length: k }, (_, i) => ({ id: 'r' + i, title: 'Requirement ' + i, status: 'Confirmed' }));
const ws = async () => (await as(SAM, 'GET', P + '/docs/workshop')).data;
const saveWs = async (who, data) => as(who, 'PUT', P + '/docs/workshop', { data, baseVersion: (await ws()).version || 0 });
const told = async () => JSON.stringify((await as(SAM, 'GET', '/api/notifications')).data);

await t('pure rules: list sizes, a quarter cut from 8 or more, the delete window, a title for the bin', async () => {
  assert.deepEqual(listSizes('workshop', { requirements: reqs(12), flows: { a: 1, b: 2 }, other: [1] }), { requirements: 12, 'flows{}': 2 });
  assert.deepEqual(shrinks({ requirements: 12 }, { requirements: 9 }), [{ path: 'requirements', from: 12, to: 9 }]); assert.deepEqual(shrinks({ requirements: 12 }, { requirements: 10 }), []);
  assert.deepEqual(shrinks({ requirements: 7 }, { requirements: 0 }), [], 'small lists are not guarded'); assert.equal(shrinks({ requirements: 12 }, {}).length, 1, 'a list taken out counts as emptied');
  const now = Date.now(); assert.equal(deleteWindow(Array(DELETE_LIMIT).fill(now - 1000), now).allowed, false); assert.equal(deleteWindow(Array(DELETE_LIMIT).fill(now - 11 * 60000), now).allowed, true);
  assert.equal(titleOf('task', { title: '  Fix  the lift ' }), 'Fix the lift'); assert.equal(titleOf('raid', {}), 'raid');
});
await t('a new member is a viewer unless the owner chooses a role', async () => {
  assert.equal((await as(SAM, 'POST', P + '/members', { email: NEW })).status, 201);
  assert.equal((await as(SAM, 'GET', P)).data.members.find(m => m.email === NEW).role, 'viewer');
  assert.equal((await as(NEW, 'PUT', P + '/items/task/tn', { data: { title: 'x', status: 'To Do' } })).status, 403);
  assert.equal((await as(SAM, 'POST', P + '/members', { email: KIM, role: 'editor' })).status, 201);
});
await t('a deleted task goes to the Recycle bin; only an owner restores it, with its data', async () => {
  assert.equal((await as(SAM, 'PUT', P + '/items/task/t1', { data: { title: 'Collect the asset list', status: 'In Progress', owner: KIM } })).status, 200);
  const d = await as(KIM, 'DELETE', P + '/items/task/t1'); assert.equal(d.status, 200); assert.equal(d.data.bin, true);
  const bin = (await as(KIM, 'GET', P + '/bin')).data; assert.equal(bin.canRestore, false); const x = bin.items.find(i => i.id === 't1'); assert.ok(x && x.title === 'Collect the asset list' && x.kind === 'task');
  assert.equal((await as(KIM, 'POST', `${P}/bin/${encodeURIComponent(x.key)}/restore`, {})).status, 403);
  assert.equal((await as(SAM, 'POST', `${P}/bin/${encodeURIComponent(x.key)}/restore`, {})).status, 200);
  const back = (await as(SAM, 'GET', P + '/items?kinds=task')).data.items.find(i => i.id === 't1'); assert.ok(back && back.data.title === 'Collect the asset list' && back.data.owner === KIM);
  assert.ok(!(await as(SAM, 'GET', P + '/bin')).data.items.some(i => i.id === 't1'), 'restored: out of the bin');
});
await t('someone who is not an owner cannot delete more than 10 records in 10 minutes; the owners are told; an owner can', async () => {
  for (let i = 0; i < 14; i++) await as(SAM, 'PUT', P + '/items/task/b' + i, { data: { title: 'Bulk ' + i, status: 'To Do' } });
  const st = []; for (let i = 0; i < 12; i++) st.push((await as(KIM, 'DELETE', P + '/items/task/b' + i)).status);
  assert.deepEqual(st.slice(0, 9), Array(9).fill(200)); assert.equal(st[10], 429, st.join(','));
  assert.match(await told(), /tried to delete more than 10 records/);
  assert.equal((await as(SAM, 'DELETE', P + '/items/task/b12')).status, 200, 'an owner is not braked');
  assert.ok((await as(SAM, 'GET', P + '/bin')).data.items.filter(i => /^Bulk /.test(i.title)).length >= 10, 'every deleted one is in the bin');
});
await t('earlier versions are kept; someone who is not an owner cannot empty the requirements; the owners are told', async () => {
  assert.equal((await saveWs(SAM, { requirements: reqs(30) })).status, 200); assert.equal((await saveWs(SAM, { requirements: reqs(31) })).status, 200);
  const v = (await as(KIM, 'GET', P + '/docs/workshop/versions')).data; assert.ok(v.versions.length >= 1 && v.canRestore === false, JSON.stringify(v));
  const cut = await saveWs(KIM, { requirements: [] }); assert.equal(cut.status, 403); assert.match(cut.data.error, /31 of 31 requirements/);
  assert.equal((await ws()).data.requirements.length, 31, 'nothing changed'); assert.match(await told(), /tried to remove 31 of 31 requirements/);
  assert.equal((await saveWs(KIM, { requirements: reqs(29) })).status, 200, 'normal edits still work');
});
await t('an owner may cut a list (a copy is kept first) and restore an earlier version, which is itself undoable', async () => {
  assert.equal((await saveWs(SAM, { requirements: [] })).status, 200); assert.equal((await ws()).data.requirements.length, 0);
  const vs = (await as(SAM, 'GET', P + '/docs/workshop/versions')).data.versions; const keep = vs.find(x => /large removal/.test(x.why)); assert.ok(keep, JSON.stringify(vs));
  assert.equal((await as(KIM, 'POST', P + '/docs/workshop/restore', { v: keep.v })).status, 403);
  assert.equal((await as(SAM, 'POST', P + '/docs/workshop/restore', { v: keep.v })).status, 200); assert.equal((await ws()).data.requirements.length, 29);
  const undo = (await as(SAM, 'GET', P + '/docs/workshop/versions')).data.versions.find(x => /before a restore/.test(x.why)); assert.ok(undo, 'the version a restore replaced is kept');
  assert.equal((await as(SAM, 'POST', P + '/docs/workshop/restore', { v: undo.v })).status, 200); assert.equal((await ws()).data.requirements.length, 0, 'so the restore itself can be undone');
});
console.log(n + ' data safety checks passed');
