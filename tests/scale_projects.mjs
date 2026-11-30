// Scale probe (user, 30 Nov 2026: "if 1000 projects are there tomorrow will the server take it?"). N projects (default 1000; N=… to change), 40 people,
// each person a member of N/40 projects with a few tasks; every database call waits LAT ms (default 8) like the platform's. Each request runs in a FRESH
// copy of the server (the platform keeps no warm copy), and the probe reports, per request that reads across projects: database calls and time.
// Fails when a request a person makes often needs more than BUDGET_MS (default 3000) or grows past 4 calls per project. Run: node tests/scale_projects.mjs
import assert from 'node:assert/strict';
const N = +process.env.N || 1000, LAT = +process.env.LAT || 8, BUDGET = +process.env.BUDGET_MS || 3000, PEOPLE = 40;
const store = new Map(); let calls = 0; const nap = () => new Promise(r => setTimeout(r, LAT));
const db = { async get(c, k) { calls++; await nap(); const r = (store.get(c) || new Map()).get(k); return r ? { key: k, value: JSON.parse(r) } : null; },
  async put(c, k, v) { calls++; await nap(); if (!store.has(c)) store.set(c, new Map()); store.get(c).set(k, JSON.stringify(v)); return { key: k }; },
  async delete(c, k) { calls++; await nap(); (store.get(c) || new Map()).delete(k); },
  async list(c, o = {}) { calls++; await nap(); const keys = [...(store.get(c) || new Map()).keys()].sort().filter(k => !o.prefix || k.startsWith(o.prefix)); const start = o.cursor ? keys.findIndex(k => k > o.cursor) : 0; if (start < 0) return { items: [] }; const page = keys.slice(start, start + (o.limit || 100)); return { items: page.map(k => ({ key: k, value: JSON.parse(store.get(c).get(k)) })), cursor: start + (o.limit || 100) < keys.length ? page[page.length - 1] : null }; } };
const ctx = email => ({ viewer: { email, role: 'viewer' }, app: { name: 'fwb' }, llm: async () => ({}), secrets: { async get(k) { if (k === 'platform_owner') return 'user0@facilio.com'; throw new Error('no secret'); } }, db, files: {}, teams: { async send() { return { delivered: 1, failed: 0 }; } } });
let copy = 0; const fresh = async () => (await import('../work/server/api.mjs?scale=' + (++copy))).default;
const call = async (email, method, path, body, headers) => { const h = await fresh(); const [p, q] = path.split('?'); const r = await h({ method, path: p.replace(/^\/api/, ''), query: q || '', headers: headers || {}, text: async () => (body === undefined ? '' : JSON.stringify(body)) }, ctx(email)); return { status: r.status, data: await r.json() }; };
// set-up straight into the store (the shape POST /api/projects writes), so it takes seconds, not N requests
const people = Array.from({ length: PEOPLE }, (_, i) => ({ email: `user${i}@facilio.com`, name: 'User ' + i }));
const who = people[0].email; await call(who, 'GET', '/api/projects');   // the first request makes user0's account record; read its id
const uid = [...(store.get('usr') || new Map()).entries()].find(([, v]) => JSON.parse(v).email === who)?.[0] || 'u0'; people[0].id = uid; people.slice(1).forEach((u, i) => { u.id = 'u' + (i + 1); store.get('usr').set(u.id, JSON.stringify({ email: u.email, name: u.name })); });
const P = store.get('projects') || new Map(); store.set('projects', P);
for (let i = 0; i < N; i++) { const id = 'p_' + (1e9 + i).toString(16) + 'aaaaaa'; const own = people[i % PEOPLE], ed = people[(i + 1) % PEOPLE];
  P.set(id, JSON.stringify({ id, name: 'Scale project ' + i, customer: 'Customer ' + (i % 90), archived: i % 25 === 0, createdBy: own.id, createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z', members: [{ id: own.id, email: own.email, name: own.name, role: 'owner' }, { id: ed.id, email: ed.email, name: ed.name, role: 'editor' }] }));
  const it = new Map(); for (let k = 0; k < 3; k++) it.set('t' + k, JSON.stringify({ title: 'Task ' + k, status: 'To Do', priority: 'High', owner: ed.email, eta: '2026-11-0' + (k + 1), n: k + 1 })); store.set('it.' + id + '.task', it); }
const rows = [];
const time = async (label, method, path, body, headers, often) => { calls = 0; const t0 = Date.now(); const r = await call(who, method, path, body, headers); const ms = Date.now() - t0; rows.push({ label, status: r.status, calls, ms, often }); console.log(`  ${String(r.status).padEnd(4)}${label.padEnd(46)} ${String(calls).padStart(6)} db calls ${String(ms).padStart(7)} ms${often ? '' : '   (Admin, now and then)'}${r.status >= 300 ? '  ' + JSON.stringify(r.data).slice(0, 120) : ''}`); return r; };
console.log(`${N} projects (${N / 25} archived), ${PEOPLE} people, ${LAT} ms per database call, a fresh server copy per request`);
await time('GET /api/projects (Projects home)', 'GET', '/api/projects', undefined, undefined, true);
await time('GET /api/my/work (my tasks across projects)', 'GET', '/api/my/work', undefined, undefined, true);
await time('POST /api/notifications/sweep (on open)', 'POST', '/api/notifications/sweep', undefined, undefined, true);
await time('connector find_projects', 'POST', '/api/', { query: 'Scale' }, { 'x-work-mcp': '1', 'x-work-mcp-tool': 'find_projects' }, true);
await time('connector project_jobs list (helper, each minute)', 'POST', '/api/', { action: 'list' }, { 'x-work-mcp': '1', 'x-work-mcp-tool': 'project_jobs' }, true);
await time('connector my_tasks', 'POST', '/api/', {}, { 'x-work-mcp': '1', 'x-work-mcp-tool': 'my_tasks' }, true);
await time('GET /api/admin/overview (Admin)', 'GET', '/api/admin/overview', undefined, undefined, false);
const slow = rows.filter(r => r.often && r.status === 200 && r.ms > BUDGET); const heavy = rows.filter(r => r.often && r.calls > 4 * N);
assert.ok(rows.filter(r => r.often).every(r => r.status === 200), 'every request answers: ' + rows.map(r => r.label + ' ' + r.status).join('; '));
assert.ok(!slow.length, 'over ' + BUDGET + ' ms: ' + slow.map(r => r.label + ' ' + r.ms + ' ms').join('; '));
assert.ok(!heavy.length, 'more than 4 database calls per project: ' + heavy.map(r => r.label + ' ' + r.calls).join('; '));
console.log('scale probe passed');
