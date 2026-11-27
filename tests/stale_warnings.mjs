// Out-of-date warnings (src/stalelogic.js, user 27 Nov 2026): each rule fires only when the downstream work is older than what it was built from,
// names the page to open, and stays hidden once marked as checked until the source changes again. Also checks the two sync rules in src/kickoff.js
// that the warnings rely on: a plan or sessions a person changed are kept when the kick-off is drafted again.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const { list } = createRequire(import.meta.url)('../src/stalelogic.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('  ok  ' + name); };
const OLD = '2026-11-20T10:00:00.000Z', NEW = '2026-11-25T09:00:00.000Z', LATER = '2026-11-26T12:00:00.000Z';
const keys = r => r.map(x => x.key).sort();

t('nothing to say for a fresh project, or when everything was built from the latest kick-off', () => {
  assert.deepEqual(list({}), []); assert.deepEqual(list(null), []);
  assert.deepEqual(list({ pack: { builtAt: NEW }, plan: { rows: [{}], fromPack: NEW, versions: ['v'] }, sessions: [{ fromPack: NEW }], questions: [{ source: { type: 'ai' }, history: [{ at: LATER }] }] }), []);
});
t('a plan changed by hand, then the kick-off drafted again: a warning that opens the plan; an untouched plan is simply rebuilt, so no warning', () => {
  const r = list({ pack: { builtAt: NEW }, plan: { rows: [{}], fromPack: OLD, editedAt: OLD } }); assert.deepEqual(keys(r), ['plan_vs_kickoff']); assert.equal(r[0].nav.view, 'timeline'); assert.equal(r[0].sig, NEW); assert.match(r[0].msg, /2026-11-25/);
  assert.equal(list({ pack: { builtAt: NEW }, plan: { rows: [{}], fromPack: OLD, versions: [{}] } }).length, 1, 'saved versions count as an edit (plans changed before editedAt existed)');
  assert.deepEqual(list({ pack: { builtAt: NEW }, plan: { rows: [{}], fromPack: OLD } }), []);
  assert.deepEqual(list({ pack: { builtAt: NEW }, plan: { rows: [{}], editedAt: OLD } }), [], 'a plan a person made (not from the kick-off) is theirs');
});
t('sessions changed by hand (or added by hand) before the kick-off was drafted again: a warning that opens the schedule', () => {
  assert.deepEqual(keys(list({ pack: { builtAt: NEW }, sessions: [{ fromPack: OLD }], sessionsEditedAt: OLD })), ['sessions_vs_kickoff']);
  assert.deepEqual(keys(list({ pack: { builtAt: NEW }, sessions: [{}] })), ['sessions_vs_kickoff']);
  assert.deepEqual(list({ pack: { builtAt: NEW }, sessions: [{ fromPack: NEW }], sessionsEditedAt: LATER }), [], 'edited after the latest kick-off: nothing is older');
  assert.equal(list({ pack: { builtAt: NEW }, sessions: [{ fromPack: OLD }], sessionsEditedAt: OLD })[0].nav.view, 'rsplan');
});
t('questions drafted from the documents before the contract was analysed again; questions added by hand or in a call do not count', () => {
  const q = (type, at) => ({ source: { type }, history: [{ at }] });
  const r = list({ pack: { builtAt: NEW }, questions: [q('ai', OLD), q('rules', OLD), q('manual', LATER)] }); assert.deepEqual(keys(r), ['questions_vs_kickoff']); assert.match(r[0].msg, /^2 discovery questions were drafted/); assert.equal(r[0].nav.view, 'workshop');
  assert.deepEqual(list({ pack: { builtAt: NEW }, questions: [q('ai', OLD), q('ai', LATER)] }), [], 'drafted again after the analysis');
  assert.deepEqual(list({ pack: { builtAt: NEW }, questions: [q('live', OLD), q('manual', OLD)] }), []);
});
t('an approved BRD whose requirements or session answers changed after approval; a draft BRD or nothing changed says nothing; each BRD on its own', () => {
  const brds = [{ id: 'main', name: 'Main BRD', status: 'approved', reviewedAt: NEW }, { id: 'b2', name: 'Service desk BRD', status: 'approved', reviewedAt: LATER }, { id: 'b3', name: 'Draft BRD', status: 'draft', reviewedAt: OLD }];
  const reqs = [{ id: 'WO-001', created: OLD, history: [{ at: OLD }] }, { id: 'WO-002', created: OLD, history: [{ at: '2026-11-25T15:00:00.000Z' }] }];
  const qs = [{ answer: 'Yes', history: [{ at: OLD }, { at: '2026-11-25T16:00:00.000Z' }] }, { answer: '', history: [{ at: LATER }] }];
  const r = list({ brds, reqs, questions: qs }); assert.deepEqual(keys(r), ['brd_after_approval:main']);
  assert.match(r[0].msg, /^Approved on 2026-11-25; since then 1 requirement and 1 session answer changed/); assert.equal(r[0].item, 'Main BRD'); assert.equal(r[0].sig, '2026-11-25T16:00:00.000Z'); assert.equal(r[0].nav.view, 'brd');
  assert.deepEqual(list({ brds: [{ id: 'main', status: 'approved', reviewedAt: LATER }], reqs }), []);
});
t('Mark as checked hides a warning until its source changes again (the sig moves on)', () => {
  const inp = { pack: { builtAt: NEW }, plan: { rows: [{}], fromPack: OLD, editedAt: OLD } };
  assert.deepEqual(list(Object.assign({ ack: { plan_vs_kickoff: NEW } }, inp)), []);
  assert.equal(list(Object.assign({ ack: { plan_vs_kickoff: OLD } }, inp)).length, 1, 'checked against an older kick-off: shown again');
});
t('the kick-off sync keeps what a person changed (src/kickoff.js), and the page marks those changes (timeline, planner)', () => {
  const k = fs.readFileSync('src/kickoff.js', 'utf8'), tl = fs.readFileSync('src/timeline.js', 'utf8'), pl = fs.readFileSync('src/planner.js', 'utf8');
  assert.match(k, /own === raw\.builtAt \|\| d\.editedAt \|\| \(d\.versions \|\| \[\]\)\.length\)\) return;/, 'syncStruct keeps an edited plan');
  assert.match(k, /const mine = d\.sessionsEditedAt \|\| d\.sessions\.some\(x => !x\.fromPack\); if \(mine\) return;/, 'syncSessions keeps edited sessions');
  assert.match(tl, /d\.rows = rows; d\.editedAt = /, 'saveRows marks the plan');
  assert.equal((pl.match(/d\.sessionsEditedAt = new Date\(\)\.toISOString\(\)/g) || []).length, 3, 'save, copy and delete mark the sessions');
  assert.match(fs.readFileSync('src/checks.js', 'utf8'), /FWBStale\.list\(/, 'Checks & validations lists them');
  assert.ok(fs.readFileSync('build.mjs', 'utf8').indexOf('src/stalelogic.js') < fs.readFileSync('build.mjs', 'utf8').indexOf('src/checks.js'), 'bundled before checks.js');
});
console.log(n + ' out-of-date warning checks passed');
