/* Out-of-date warnings (user, 27 Nov 2026: "see what are the different warnings that you can able to have"). Pure rules: given what each stage holds and
   when it was made, list the downstream work that is older than what it was built from. Shown on Checks & validations (src/checks.js), each with the page
   to open and Mark as checked (stored per warning in the workshop document as staleAck[key] = sig, so it comes back when the upstream changes again).
   Warnings that already live on their own page stay there: the contract changed after its analysis (Contract intake), scope changed after the schedule
   was finalised (src/msaflow.js). Tested by tests/stale_warnings.mjs. */
(function (root) {
  'use strict';
  const arr = v => (Array.isArray(v) ? v : []);
  const t = v => (v ? String(v) : '');
  const day = v => t(v).slice(0, 10);
  const maxAt = list => list.reduce((m, x) => (t(x) > m ? t(x) : m), '');
  const changedAt = x => maxAt([x && x.created].concat(arr(x && x.history).map(h => h && h.at)));
  /**
   * input: { pack: { builtAt }, plan: { rows, fromPack, editedAt, versions }, sessions: [{ fromPack }], sessionsEditedAt, brds: [{ id, name, status, reviewedAt }],
   *          reqs: [{ id, created, history: [{ at }] }], questions: [{ id, answer, source: { type }, history: [{ at }] }], ack: { key: sig } }
   * returns [{ key, sig, area, item, msg, nav }] not yet marked as checked for this sig
   */
  function list(input) {
    const i = input || {}, ack = i.ack || {}, out = []; const built = t(i.pack && i.pack.builtAt);
    const add = (key, sig, area, item, msg, nav) => { if (sig && ack[key] !== sig) out.push({ key, sig, area, item, msg, nav }); };
    // 1. the project plan was changed by a person, then the kick-off was drafted again: the plan was kept as it is, so it may not match the new kick-off
    const plan = i.plan || {}; const planEdited = !!plan.editedAt || arr(plan.versions).length > 0;
    if (built && arr(plan.rows).length && planEdited && plan.fromPack && t(plan.fromPack) !== built) add('plan_vs_kickoff', built, 'Out of date', 'Project plan', 'The kick-off was drafted again on ' + day(built) + ' after the project plan was changed by hand. The plan was kept as you left it: check it against the new kick-off.', { view: 'timeline' });
    // 2. the same for the requirement sessions
    const ses = arr(i.sessions); const byHand = !!i.sessionsEditedAt || ses.some(s => s && !s.fromPack); const stamp = maxAt(ses.map(s => s && s.fromPack));
    if (built && ses.length && byHand && stamp < built) add('sessions_vs_kickoff', built, 'Out of date', 'Requirement sessions', 'The kick-off was drafted again on ' + day(built) + ' after the sessions were changed by hand. The sessions were kept: check their modules and agenda against the new kick-off.', { view: 'rsplan' });
    // 3. discovery questions drafted from the documents before the contract was analysed again
    const drafted = arr(i.questions).filter(q => q && q.source && ['ai', 'rules'].includes(q.source.type)); const lastDraft = maxAt(drafted.map(q => (arr(q.history)[0] || {}).at));
    if (built && drafted.length && lastDraft && lastDraft < built) add('questions_vs_kickoff', built, 'Out of date', 'Discovery questions', drafted.length + ' discovery question' + (drafted.length === 1 ? ' was' : 's were') + ' drafted from the documents before the contract was analysed again on ' + day(built) + '. Draft them again or check them.', { view: 'workshop' });
    // 4. an approved BRD whose requirements or session answers changed after it was approved
    arr(i.brds).filter(b => b && b.status === 'approved' && b.reviewedAt).forEach(b => {
      const since = t(b.reviewedAt); const reqs = arr(i.reqs).filter(r => changedAt(r) > since); const ans = arr(i.questions).filter(q => q && q.answer && changedAt(q) > since);
      const n = reqs.length + ans.length; if (!n) return; const last = maxAt(reqs.map(changedAt).concat(ans.map(changedAt)));
      add('brd_after_approval:' + b.id, last, 'Out of date', b.name || 'BRD', 'Approved on ' + day(since) + '; since then ' + [reqs.length ? reqs.length + ' requirement' + (reqs.length === 1 ? '' : 's') : '', ans.length ? ans.length + ' session answer' + (ans.length === 1 ? '' : 's') : ''].filter(Boolean).join(' and ') + ' changed. The approved text may be out of date: reopen it or record the change.', { view: 'brd' });
    });
    return out;
  }
  const api = { list };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; root.FWBStale = api;
})(typeof window !== 'undefined' ? window : globalThis);
