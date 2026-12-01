// Lifecycle nudges (work/server/_nudges.mjs): the owners' message is worded from the health signals of the PLAN TIMELINE only (user, 1 Dec 2026: late plan steps,
// the planned end passed, go-live close with steps open, BRD sign-off past its date), only critical and high ones count, and the key lets the same worry through at most every three days.
import assert from 'node:assert/strict';
import { lifecycleMessage, TIMELINE } from '../work/server/_nudges.mjs';
let n = 0; const t = (name, fn) => { fn(); n++; console.log('  ok  ' + name); };
const P = { id: 'p_1', name: 'Riverside Towers', customer: 'Riverside' };
const sig = (code, sev, title, action) => ({ code, sev, title, action });
const H = (signals, health) => ({ health: health || 'at_risk', signals });

t('the nudges follow the plan timeline: late plan steps, end date passed, go-live close, BRD sign-off late', () => { assert.deepEqual([...TIMELINE].sort(), ['brd_late', 'end_passed', 'golive_soon', 'milestone_late']); });
t('nothing critical or high on the timeline: no message', () => { assert.equal(lifecycleMessage(P, H([]), '2026-11-09'), null); assert.equal(lifecycleMessage(P, H([sig('milestone_late', 'medium', 'quiet', 'x')]), '2026-11-09'), null); assert.equal(lifecycleMessage(P, null, '2026-11-09'), null); });
t('blocked work, risks, customer items and idle projects are not nudged, however serious', () => {
  assert.equal(lifecycleMessage(P, H([sig('blocker', 'critical', 'A critical task is blocked', 'Unblock it today.'), sig('raid_issue', 'high', 'Open issue', 'x'), sig('signoff_concern', 'high', 'Concern', 'x'), sig('customer_late', 'high', 'Late', 'x'), sig('idle', 'medium', 'quiet', 'x'), sig('task_overdue', 'high', 'Tasks late', 'x')]), '2026-11-09'), null);
});
t('timeline signals are worded with the next step and the health; other signals beside them are left out', () => {
  const m = lifecycleMessage(P, H([sig('milestone_late', 'high', '2 plan steps recorded as not done after the end date', 'Review the plan with the owner.'), sig('golive_soon', 'critical', 'Go-live in 5 days with UAT outstanding', 'Hold a readiness review.'), sig('blocker', 'critical', 'A critical task is blocked', 'Unblock it today.'), sig('idle', 'medium', 'quiet', 'x')], 'blocked'), '2026-11-09');
  assert.equal(m.title, '2 things need attention · Riverside Towers'); assert.equal(m.text, '1 critical, 1 high.'); assert.deepEqual(m.sections[0].items, ['Go-live in 5 days with UAT outstanding → Next: Hold a readiness review.', '2 plan steps recorded as not done after the end date → Next: Review the plan with the owner.'], 'one line per signal, critical first; the blocked task is not in it');
  assert.deepEqual(m.facts.map(f => f.value), ['Blocked', '1', '1']);
});
t('one signal reads in the singular', () => { assert.equal(lifecycleMessage(P, H([sig('end_passed', 'high', 'One', 'Do it')]), '2026-11-09').title, '1 thing needs attention · Riverside Towers'); });
t('the key is the same for the same signals within three days and changes with the signals or after three days', () => {
  const a = lifecycleMessage(P, H([sig('brd_late', 'high', 'X', 'a')]), '2026-11-09').key; const b = lifecycleMessage(P, H([sig('brd_late', 'high', 'X', 'a')]), '2026-11-10').key;
  assert.equal(a.split('|')[2], b.split('|')[2]); assert.ok(a === b || a.split('|')[3] !== b.split('|')[3], 'consecutive days share a window except across its edge');
  assert.notEqual(lifecycleMessage(P, H([sig('brd_late', 'high', 'X', 'a'), sig('end_passed', 'high', 'Y', 'b')]), '2026-11-09').key, a, 'a new signal is sent at once');
  assert.notEqual(lifecycleMessage(P, H([sig('brd_late', 'high', 'X', 'a')]), '2026-11-20').key, a, 'after three days it is sent again');
});
console.log(n + ' lifecycle nudge checks passed');
