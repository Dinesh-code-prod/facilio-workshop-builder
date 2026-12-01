// A deleted project goes quiet (user, 30 Nov 2026: "if we delete a project, it should not push anything again to people"). Deleting archives the project
// (DELETE /api/projects/:id); nothing in it may reach anyone afterwards: the due-task sweep and its Teams messages, Claude's job list and claims, the
// Teams task digest, my_tasks, and the admin owner nudge. Two projects with the same overdue task and waiting job; one is deleted. Stand-in platform as tests/notify.mjs.
import './_tasks_on.mjs';   // Tasks and their reminders are switched off for now; this tests them as they work when switched on
import assert from 'node:assert/strict';
import handler from '../work/server/api.mjs';
let n = 0; const t = async (name, fn) => { await fn(); n++; console.log('  ok  ' + name); };
const store = new Map([['cfg', new Map([['owner', JSON.stringify({ email: 'dinesh.r@facilio.com' })]])]]); let sent = [];   // the app owner (an admin) for the nudge
const mkctx = email => ({ viewer: { email, role: 'viewer' }, app: { name: 'fwb' }, llm: async () => ({ model: 'mock', choices: [{ message: { content: 'x' } }] }),
  secrets: { async get(name) { if (name === 'teams_notify') return 'on'; throw new Error('no secret'); } }, teams: { async send(o) { sent.push(o); return { delivered: 1, failed: 0 }; } },
  db: { async get(c, k) { const r = (store.get(c) || new Map()).get(k); return r ? { key: k, value: JSON.parse(r) } : null; }, async put(c, k, v) { if (!store.has(c)) store.set(c, new Map()); store.get(c).set(k, JSON.stringify(v)); return { key: k }; },
    async delete(c, k) { (store.get(c) || new Map()).delete(k); }, async list(c, o = {}) { const keys = [...(store.get(c) || new Map()).keys()].sort().filter(k => !o.prefix || k.startsWith(o.prefix)); return { items: keys.map(k => ({ key: k, value: JSON.parse(store.get(c).get(k)) })), cursor: null }; } },
  files: { async uploadUrl() { return { url: 'https://storage.example/put/x', file_id: 'f1' }; }, async url() { return { url: 'https://storage.example/get/x' }; }, async put() { return { file_id: 'p1' }; }, async delete() { } } });
const as = async (email, method, path, body, headers) => { const [p, q] = path.split('?'); const r = await handler({ method, path: p.replace(/^\/api/, ''), query: q || '', headers: headers || {}, text: async () => (body === undefined ? '' : JSON.stringify(body)) }, mkctx(email)); return { status: r.status, data: await r.json() }; };
const tool = (email, name, body) => as(email, 'POST', '/api/', body, { 'x-work-mcp': '1', 'x-work-mcp-tool': name });
const ADMIN = 'dinesh.r@facilio.com', SAM = 'sam.k@facilio.com', KIM = 'kim.r@facilio.com';
const mk = async name => { const id = (await as(SAM, 'POST', '/api/projects', { name, customer: 'Acme' })).data.project.id; assert.equal((await as(SAM, 'POST', `/api/projects/${id}/members`, { email: KIM, role: 'editor' })).status, 201);
  const tk = await as(SAM, 'PUT', `/api/projects/${id}/items/task/t_${id.slice(-6)}`, { data: { title: name + ' overdue task', status: 'To Do', priority: 'High', owner: KIM, eta: '2026-01-05' } }); assert.equal(tk.status, 200, JSON.stringify(tk.data));
  const jb = await as(KIM, 'POST', `/api/projects/${id}/jobs`, { kind: 'make_guide', section: 'uat', note: name }); assert.ok(jb.status < 300, JSON.stringify(jb.data)); return { id, name, job: (jb.data.job || {}).id }; };
const A = await mk('Kept Alpha'), B = await mk('Deleted Bravo');
const says = (x, p) => JSON.stringify(x).includes(p.name);

await t('deleting a project archives it (owner only) and it leaves the project list', async () => {
  assert.equal((await as(KIM, 'DELETE', `/api/projects/${B.id}`)).status, 403);
  assert.equal((await as(SAM, 'DELETE', `/api/projects/${B.id}`)).status, 200);
  const ps = (await as(KIM, 'GET', '/api/projects')).data.projects.map(p => p.id); assert.ok(ps.includes(A.id) && !ps.includes(B.id));
});
await t('the due-task sweep sends Teams messages for the kept project only', async () => {
  sent = []; assert.equal((await as(KIM, 'POST', '/api/notifications/sweep')).status, 200);
  assert.ok(sent.some(o => says(o, A)), 'the sweep does send for the kept project: ' + sent.length + ' messages'); assert.ok(!sent.some(o => says(o, B)), 'nothing about the deleted project');
});
await t('Claude no longer sees or can claim the deleted project\'s waiting job', async () => {
  const l = await tool(KIM, 'project_jobs', { action: 'list' }); assert.equal(l.status, 200, JSON.stringify(l.data));
  assert.ok(says(l.data, A) && !says(l.data, B), JSON.stringify(l.data).slice(0, 300));
  const c = await tool(KIM, 'project_jobs', { action: 'claim', project: B.id, id: B.job }); assert.ok(c.status >= 400, 'claim refused: ' + c.status);
});
await t('my_tasks and the Teams task digest leave the deleted project out', async () => {
  const m = await tool(KIM, 'my_tasks', {}); assert.equal(m.status, 200); assert.ok(says(m.data, A) && !says(m.data, B), JSON.stringify(m.data).slice(0, 300));
  sent = []; const d = await tool(KIM, 'send_task_digest', { to: 'me' }); assert.equal(d.status, 200, JSON.stringify(d.data)); assert.ok(!sent.some(o => says(o, B)), 'digest names the deleted project');
});
await t('an admin owner nudge for the deleted project sends nothing', async () => {
  sent = []; const r = await as(ADMIN, 'POST', '/api/admin/assistant/nudge', { ids: [B.id] }); assert.equal(r.status, 200, JSON.stringify(r.data)); assert.equal(sent.filter(o => says(o, B)).length, 0);
});
console.log(n + ' deleted-project checks passed');
