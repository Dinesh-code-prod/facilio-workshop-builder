// Project isolation probe (QA, 27 Nov 2026): every server route that takes a project id is called by a Facilio person who is NOT a member
// of that project, and every write route (POST, PUT, PATCH, DELETE) by a member with the viewer role. None may succeed (2xx): changing a
// project id in a URL must never show or change another project's data. Routes are read from the server source, so a new route is probed
// without editing this file. Stand-in platform as tests/transfer_routes.mjs. NOT checked: routes without :id (admin, account, public links).
import assert from 'node:assert/strict'; import fs from 'node:fs';
import handler from '../work/server/api.mjs';

const store = new Map();
const mkctx = (email, role) => ({ viewer: { email, role: role || 'viewer' }, app: { name: 'fwb' }, llm: async () => ({ model: 'mock', choices: [{ message: { content: '{}' } }] }), secrets: { async get() { throw new Error('no secret'); } },
  db: {
    async get(c, k) { const r = (store.get(c) || new Map()).get(k); return r ? { key: k, value: JSON.parse(r), updated_at: '', updated_by: '' } : null; },
    async put(c, k, v) { if (!store.has(c)) store.set(c, new Map()); store.get(c).set(k, JSON.stringify(v)); return { key: k }; },
    async delete(c, k) { (store.get(c) || new Map()).delete(k); },
    async list(c, o = {}) { const keys = [...(store.get(c) || new Map()).keys()].sort().filter(k => !o.prefix || k.startsWith(o.prefix)); const start = o.cursor ? keys.findIndex(k => k > o.cursor) : 0; if (start < 0) return { items: [] }; const page = keys.slice(start, start + (o.limit || 100)); return { items: page.map(k => ({ key: k, value: JSON.parse(store.get(c).get(k)), updated_at: '' })), cursor: start + page.length < keys.length ? page[page.length - 1] : null }; } },
  files: { async uploadUrl() { return { url: 'https://storage.example/put/x', file_id: 'f1' }; }, async url() { return { url: 'https://storage.example/get/x' }; }, async put() { return { file_id: 'p1' }; }, async get() { return { text: async () => '' }; }, async delete() { } } });
const as = async (email, method, path, body) => { const [p, q] = path.split('?'); const r = await handler({ method, path: p.replace(/^\/api/, ''), query: q || '', headers: {}, text: async () => (body === undefined ? '' : JSON.stringify(body)) }, mkctx(email)); let data = null; try { data = await r.json(); } catch (e) { } return { status: r.status, data }; };

const OWN = 'sam.k@facilio.com', VIC = 'vic.t@facilio.com', EVE = 'eve.x@facilio.com';
const pid = (await as(OWN, 'POST', '/api/projects', { name: 'Isolation probe', customer: 'Probe Co' })).data.project.id;
assert.equal((await as(OWN, 'POST', `/api/projects/${pid}/members`, { email: VIC, role: 'viewer' })).status, 201);

const src = fs.readdirSync('work/server').filter(f => f.endsWith('.mjs')).map(f => fs.readFileSync('work/server/' + f, 'utf8')).join('\n');
const routes = [...new Set([...src.matchAll(/route\('(GET|POST|PUT|DELETE|PATCH)', '([^']*:id[^']*)'/g)].map(m => m[1] + ' ' + m[2]))];
assert.ok(routes.length > 50, 'routes found: ' + routes.length);
const fill = p => p.replace(':id', pid).replace(/:(\w+)/g, (_, n) => 'x' + n);
// POSTs that only read: a viewer may build what they can already see (backup: one ZIP of the project, customers refused, _backup.mjs)
const VIEWER_READS = ['POST /api/projects/:id/backup'];
const leaks = [];
for (const r of routes) {
  const [method, pat] = r.split(' '); const path = fill(pat);
  const out = await as(EVE, method, path, {}); if (out.status < 300) leaks.push(`outsider ${r} -> ${out.status}`);
  if (method !== 'GET' && !VIEWER_READS.includes(r)) { const v = await as(VIC, method, path, {}); if (v.status < 300) leaks.push(`viewer ${r} -> ${v.status}`); }
}
console.log(`  probed ${routes.length} project routes as an outsider, ${routes.filter(r => !r.startsWith('GET')).length} write routes as a viewer`);
assert.deepEqual(leaks, [], 'routes that let a non-member read or a viewer write:\n' + leaks.join('\n'));
console.log('access_probe: ok');
