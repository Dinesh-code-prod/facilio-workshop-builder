// Jira work through Otto (work/server/_jira.mjs; plan docs/plans/OTTO-JIRA-NUDGES-PLAN-2026-12-01.md): Jira pushes issue events to the app's webhook, the Studio
// stores them as read-only "jira" records of the linked project, tells a newly assigned team member once, and lists due and overdue Jira issues in the daily sweep.
// Runs the real server on a stand-in platform (no Jira, no Teams). NOT checked here: a real Jira delivery and its signature (the platform checks it before the server runs).
import assert from 'node:assert/strict';
import { parse, personFor, assignNotice, dueFor, KEY_RE } from '../work/server/_jira.mjs';
import handler from '../work/server/api.mjs';
let n = 0; const t = async (name, fn) => { await fn(); n++; console.log('  ok  ' + name); };
const today = new Date().toISOString().slice(0, 10); const day = k => new Date(Date.now() + k * 864e5).toISOString().slice(0, 10);
const issue = (key, o = {}) => ({ webhookEvent: o.ev || 'jira:issue_updated', timestamp: Date.now(), issue: { key, self: 'https://facilio.atlassian.net/rest/api/2/issue/10001',
  fields: { summary: o.summary || 'Configure the SLA rules', status: { name: o.status || 'In Progress', statusCategory: { key: o.done ? 'done' : 'indeterminate' } }, assignee: o.assignee === null ? null : (o.assignee || { accountId: 'acc-kim', displayName: 'Kim R' }),
    duedate: o.due === undefined ? day(1) : o.due, priority: { name: 'High' }, issuetype: { name: 'Task' }, project: { key: key.split('-')[0] }, updated: o.updated || new Date().toISOString() } } });

await t('a Jira issue event is read into a record; other events are ignored', async () => {
  const x = parse(issue('ALM-12')); assert.equal(x.rec.key, 'ALM-12'); assert.equal(x.rec.project, 'ALM'); assert.equal(x.rec.url, 'https://facilio.atlassian.net/browse/ALM-12'); assert.equal(x.rec.assigneeId, 'acc-kim'); assert.equal(x.rec.done, false);
  assert.equal(parse({ webhookEvent: 'comment_created', issue: { key: 'ALM-1' } }), null); assert.equal(parse({ webhookEvent: 'jira:issue_updated', issue: { key: 'bad key' } }), null);
  assert.equal(parse(issue('ALM-1', { done: true })).rec.done, true); assert.equal(parse(issue('ALM-1', { ev: 'jira:issue_deleted' })).deleted, true);
  assert.ok(KEY_RE.test('ALM') && !KEY_RE.test('alm') && !KEY_RE.test('A'));
});
await t('people are matched by the project table, then the e-mail Jira sends, then one exact name; never someone off the team', async () => {
  const team = [{ email: 'kim.r@facilio.com', name: 'Kim R', role: 'editor' }, { email: 'cust@acme.com', name: 'Cust', role: 'customer' }];
  assert.equal(personFor({ assigneeId: 'a1' }, team, { a1: 'Kim.R@facilio.com' }), 'kim.r@facilio.com');
  assert.equal(personFor({ assigneeId: 'a1', assigneeEmail: 'kim.r@facilio.com' }, team, {}), 'kim.r@facilio.com');
  assert.equal(personFor({ assigneeId: 'a1', assignee: 'kim r' }, team, {}), 'kim.r@facilio.com');
  assert.equal(personFor({ assigneeId: 'a1', assignee: 'Cust' }, team, {}), null, 'customers are never matched');
  assert.equal(personFor({ assigneeId: 'a1' }, team, { a1: 'someone@else.com' }), null, 'a table row for someone off the team is ignored');
});
await t('the assignee is told once, only for an open issue with a new assignee', async () => {
  const r = { assigneeId: 'a1', done: false }; assert.equal(assignNotice(null, r, 'kim@x'), true); assert.equal(assignNotice({ assigneeId: 'a1' }, r, 'kim@x'), false);
  assert.equal(assignNotice({ assigneeId: 'a0' }, r, 'kim@x'), true); assert.equal(assignNotice(null, Object.assign({}, r, { done: true }), 'kim@x'), false); assert.equal(assignNotice(null, r, null), false);
});
await t('the daily list holds open issues due within 3 days or overdue, oldest first', async () => {
  const recs = [{ key: 'A-1', owner: 'kim@x', due: day(1) }, { key: 'A-2', owner: 'kim@x', due: day(-2) }, { key: 'A-3', owner: 'kim@x', due: day(9) }, { key: 'A-4', owner: 'kim@x', due: day(1), done: true }, { key: 'A-5', owner: 'sam@x', due: day(1) }, { key: 'A-6', owner: 'kim@x', due: '' }];
  assert.deepEqual(dueFor(recs, 'Kim@X', today).map(r => r.key), ['A-2', 'A-1']);
});

// ---------- the server on a stand-in platform ----------
const store = new Map(); let sent = []; let teamsOn = true;
const mkctx = (email, webhook) => ({ viewer: email ? { email, role: 'viewer' } : null, webhook: webhook || undefined, app: { name: 'fwb' }, llm: async () => ({ choices: [{ message: { content: 'x' } }] }),
  secrets: { async get(name) { if (name === 'teams_notify' && teamsOn) return 'on'; throw new Error('no secret'); } }, teams: { async send(o) { sent.push(o); return { delivered: 1, muted: 0, failed: 0 }; } }, broadcast: async () => { },
  db: { async get(c, k) { const r = (store.get(c) || new Map()).get(k); return r ? { key: k, value: JSON.parse(r) } : null; }, async put(c, k, v) { if (!store.has(c)) store.set(c, new Map()); store.get(c).set(k, JSON.stringify(v)); return { key: k }; },
    async delete(c, k) { (store.get(c) || new Map()).delete(k); }, async list(c, o = {}) { const keys = [...(store.get(c) || new Map()).keys()].sort().filter(k => !o.prefix || k.startsWith(o.prefix)); return { items: keys.map(k => ({ key: k, value: JSON.parse(store.get(c).get(k)) })) }; } },
  files: { async uploadUrl() { return { url: 'https://x/put', file_id: 'f' }; }, async url() { return { url: 'https://x/get' }; }, async put() { return { file_id: 'p' }; }, async get() { return { text: async () => '' }; }, async delete() { } } });
const as = async (email, method, path, body, webhook) => { const [p, q] = path.split('?'); const r = await handler({ method, path: p.replace(/^\/api/, ''), query: q || '', headers: {}, text: async () => (body === undefined ? '' : JSON.stringify(body)) }, mkctx(email, webhook)); return { status: r.status, data: await r.json() }; };
const hook = (body, o = {}) => as(null, 'POST', '/api/', body, Object.assign({ name: 'jira', delivery_id: 'd' + Math.random(), verified: true }, o));
const SAM = 'sam.k@facilio.com', KIM = 'kim.r@facilio.com';
const pid = (await as(SAM, 'POST', '/api/projects', { name: 'Al Test', customer: 'Acme' })).data.project.id;
assert.equal((await as(SAM, 'POST', `/api/projects/${pid}/members`, { email: KIM, role: 'editor' })).status, 201);
const mine = () => sent.filter(x => [].concat(x.to || []).includes(KIM));

await t('a delivery for a Jira project no Studio project is linked to is ignored', async () => {
  const r = await hook(issue('ALM-1')); assert.equal(r.status, 200); assert.match(r.data.ignored, /no Studio project for ALM/);
});
await t('Project Settings > Jira links the key (team only, valid key, one Studio project per key) and keeps who is who', async () => {
  assert.equal((await as(SAM, 'PUT', `/api/projects/${pid}/jira`, { key: 'bad key' })).status, 400);
  assert.equal((await as(SAM, 'PUT', `/api/projects/${pid}/jira`, { key: 'ALM', map: { 'acc-x': 'stranger@facilio.com' } })).status, 400, 'only team members in the table');
  assert.equal((await as(SAM, 'PUT', `/api/projects/${pid}/jira`, { key: 'alm', map: {} })).status, 200);
  const other = (await as(SAM, 'POST', '/api/projects', { name: 'Other', customer: 'Beta' })).data.project.id; assert.equal((await as(SAM, 'PUT', `/api/projects/${other}/jira`, { key: 'ALM' })).status, 409, 'one Studio project per Jira key');
  assert.equal((await as(SAM, 'GET', `/api/projects/${pid}/jira`)).data.key, 'ALM');
});
await t('an issue assigned to a team member (matched by name) is stored and told to them once, with a link to Jira', async () => {
  sent = []; const r = await hook(issue('ALM-12')); assert.equal(r.status, 200, JSON.stringify(r.data)); assert.equal(r.data.owner, KIM);
  const m = mine(); assert.equal(m.length, 1, JSON.stringify(sent.map(x => x.title))); assert.match(JSON.stringify(m[0]), /ALM-12/); assert.match(JSON.stringify(m[0]), /https:\/\/facilio\.atlassian\.net\/browse\/ALM-12/);
  sent = []; await hook(issue('ALM-12', { summary: 'Configure the SLA rules (renamed)' })); assert.equal(mine().length, 0, 'an update to the same assignee is not told again');
  const recs = (await as(SAM, 'GET', `/api/projects/${pid}/items?kinds=jira`)).data; const list = recs.items || recs; assert.ok(JSON.stringify(list).includes('(renamed)'), 'the stored record follows Jira');
});
await t('Jira records are read-only in the Studio and hidden from customers; Claude reads them with get_records kind jira', async () => {
  assert.equal((await as(SAM, 'PUT', `/api/projects/${pid}/items/jira/ALM-12`, { data: { title: 'x' } })).status, 403);
  assert.equal((await as(SAM, 'DELETE', `/api/projects/${pid}/items/jira/ALM-12`)).status, 403);
  const r = await handler({ method: 'POST', path: '/', query: '', headers: { 'x-work-mcp': '1', 'x-work-mcp-tool': 'get_records' }, text: async () => JSON.stringify({ project: pid, kind: 'jira' }) }, mkctx(SAM)); const d = await r.json();
  assert.equal(r.status, 200, JSON.stringify(d)); assert.equal(d.total, 1); assert.match(JSON.stringify(d), /ALM-12/);
});
await t('an older delivery never overwrites a newer one, a delete removes the record, and a person cannot call the webhook route', async () => {
  const r = await hook(issue('ALM-12', { summary: 'Old title', updated: '2020-01-01T00:00:00.000+0000' })); assert.match(r.data.ignored, /older/);
  assert.equal((await as(SAM, 'POST', '/api/hooks/jira', issue('ALM-99'))).status, 404, 'no webhook context: not found');
  assert.equal((await hook(issue('ALM-12'), { verified: false })).status, 404, 'an unverified delivery is refused');
  await hook(issue('ALM-30')); await hook(issue('ALM-30', { ev: 'jira:issue_deleted' })); const l = (await as(SAM, 'GET', `/api/projects/${pid}/items?kinds=jira`)).data; assert.ok(!JSON.stringify(l).includes('ALM-30'));
});
await t('the daily sweep tells the assignee which Jira issues are due within 3 days or overdue, once a day', async () => {
  await hook(issue('ALM-40', { due: day(-3), summary: 'Import the asset list' }));
  sent = []; await as(KIM, 'POST', '/api/notifications/sweep', {}); const m = mine().filter(x => /^JIRA/.test(x.title || '')); assert.equal(m.length, 1, JSON.stringify(sent.map(x => x.title)));
  assert.match(JSON.stringify(m[0]), /ALM-40/); assert.match(JSON.stringify(m[0]), /overdue/);
  sent = []; await as(KIM, 'POST', '/api/notifications/sweep', {}); assert.equal(mine().filter(x => /^JIRA/.test(x.title || '')).length, 0, 'not again the same day');
});
console.log(n + ' Jira checks passed');
