/* Workshop room logic (roadmap E2 workspace 3): pure code for the browser and for Node, run by tests/workshop_logic.mjs. No DOM, no network, no model.
   It turns the prepared questions (work/server/_sessionquestions.mjs) plus the person's own status and notes into one list, merges what liveAsk found in a pasted transcript
   (only ever 'possible' or 'likely', never certain, and it never changes a status: a person does), and builds the DRAFT records for the quick-capture buttons.
   Rule: a spoken statement never becomes an approved requirement. Every record made here is unapproved (requirement Draft + classification confirm, decision Proposed,
   open question open, action Open) and carries its source: the prepared question, and when there is evidence the speaker, the time and the quoted words. Nothing is invented. */
(function (root) {
  'use strict';
  const STATUSES = ['toask', 'asked', 'answered', 'skipped'];
  const LABEL = { toask: 'To ask', asked: 'Asked', answered: 'Answered', skipped: 'Skipped' };
  const KINDS = ['requirement', 'decision', 'action', 'question'];
  const own = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const arr = v => (Array.isArray(v) ? v : []);
  const str = (v, n) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '').replace(/\s+/g, ' ').trim().slice(0, n || 600);
  const multi = (v, n) => (typeof v === 'string' ? v : '').replace(/\r\n?/g, '\n').slice(0, n || 2000);   // a note keeps its line breaks
  const fmtAt = at => { if (typeof at !== 'number') return typeof at === 'string' ? at.slice(0, 40) : ''; const t = Math.floor(at); const p = n => String(n).padStart(2, '0'); return Math.floor(t / 3600) + ':' + p(Math.floor(t % 3600 / 60)) + ':' + p(t % 60); };

  /** the notes document: { q: { [questionId]: { status, note, evidence, made, at, by } } } */
  const notesOf = doc => { const d = obj(doc); if (!own(d, 'q') || !d.q || typeof d.q !== 'object' || Array.isArray(d.q)) d.q = {}; return d; };
  const entry = (notes, id) => (own(notes.q, id) && notes.q[id] && typeof notes.q[id] === 'object' ? notes.q[id] : null);

  /** a safe copy of liveAsk evidence: { speaker, at, quote, confidence } or null */
  function cleanEvidence(ev, confidence) {
    ev = obj(ev); const quote = str(ev.quote, 240); if (!quote) return null;
    return { speaker: str(ev.speaker, 80), at: fmtAt(ev.at), quote, confidence: confidence === 'likely' ? 'likely' : 'possible' };
  }

  /** the flat question list: prepared questions + the person's status and note + what the live check found (live: id -> { confidence, evidence }) */
  function questionList(prepared, notes, live) {
    const n = notesOf(notes); const lv = obj(live); const out = [];
    arr(obj(prepared).byModule).forEach(g => { g = obj(g); arr(g.questions).forEach(q => { q = obj(q); const id = str(q.id, 80); if (!id) return;
      const e = entry(n, id) || {}; const l = own(lv, id) ? lv[id] : null;
      out.push({ id, module: str(g.module, 120), moduleLabel: str(g.label || g.module, 160) || 'General', text: str(q.text, 600), why: str(q.why, 600), priority: str(q.priority, 20), kind: str(q.kind, 40),
        sources: arr(q.sources).slice(0, 6).map(s => ({ type: str(obj(s).type, 40), ref: str(obj(s).ref, 160), quote: str(obj(s).quote, 240) })),
        status: STATUSES.includes(e.status) ? e.status : 'toask', note: multi(e.note), evidence: e.evidence ? cleanEvidence(e.evidence, obj(e.evidence).confidence) : null, made: obj(e.made),
        live: l ? cleanEvidence(l.evidence, l.confidence) : null,
        // an answer Claude read in a saved call transcript (session_questions save_answers); a proposal until a person accepts it
        proposed: e.proposed && typeof e.proposed === 'object' && str(e.proposed.answer, 600) ? { answer: str(e.proposed.answer, 600), quote: str(e.proposed.quote, 500), speaker: str(e.proposed.speaker, 80), at: str(e.proposed.at, 40) } : null }); }); });
    return out;
  }

  /** liveAsk's answer as { byId, next }: byId has only 'possible' and 'likely' (nothing is ever certain); next is at most 3 questions still to ask, with the reason */
  function mergeLive(list, result) {
    const r = obj(result); const byId = {}; const ids = new Set(arr(list).map(q => q.id));
    arr(r.answered).forEach(a => { a = obj(a); if (ids.has(a.id) && (a.confidence === 'likely' || a.confidence === 'possible')) byId[a.id] = { confidence: a.confidence, evidence: a.evidence }; });
    const open = new Set(arr(list).filter(q => q.status === 'toask').map(q => q.id));
    const next = arr(r.nextSuggested).filter(x => ids.has(obj(x).id) && open.has(x.id) && !byId[x.id]).slice(0, 3).map(x => ({ id: x.id, why: str(x.why, 300) }));
    return { byId, next };
  }

  const counts = list => { const c = { total: 0, toask: 0, asked: 0, answered: 0, skipped: 0, possible: 0, likely: 0 }; arr(list).forEach(q => { c.total++; c[q.status]++; if (q.live) c[q.live.confidence]++; }); return c; };

  /** a change to one question's notes (status, note, evidence, made); anything else is ignored. Returns the entry. */
  function setNote(doc, id, patch, by, now) {
    const n = notesOf(doc); id = str(id, 80); if (!id || id === '__proto__') return null;
    const e = entry(n, id) || (n.q[id] = {}); const p = obj(patch);
    if (own(p, 'status') && STATUSES.includes(p.status)) e.status = p.status;
    if (own(p, 'note')) e.note = multi(p.note);
    if (own(p, 'evidence')) e.evidence = p.evidence ? cleanEvidence(p.evidence, obj(p.evidence).confidence) : null;
    if (own(p, 'made') && KINDS.includes(p.made && p.made.kind)) { e.made = Object.assign({}, obj(e.made)); e.made[p.made.kind] = str(p.made.id, 80); }
    e.at = str(now, 40); e.by = str(by, 120); return e;
  }
  /** what to write in the note when a person accepts a suggested answer */
  const evidenceLine = ev => (ev ? 'Said' + (ev.speaker ? ' by ' + ev.speaker : '') + (ev.at ? ' (' + ev.at + ')' : '') + ': "' + ev.quote + '"' : '');

  // ---------- the draft records ----------
  const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  /** the words a record is written from: the person's note, else the quoted words, else the question itself. `basis` says which, so nobody mistakes a question for a statement. */
  function basisOf(q) { const note = str(q.note, 1000); if (note) return { text: note, basis: 'note' }; if (q.live && q.live.quote) return { text: q.live.quote, basis: 'quote' }; return { text: str(q.text, 600), basis: 'question' }; }
  /** the source kept on a record: the question and what it rests on, and the speaker, time and quote when there is evidence */
  function sourceOf(q, ctx) {
    const c = obj(ctx); const b = basisOf(q); const ev = q.live || null; const s = { workshopRoom: true, basis: b.basis, question: { id: q.id, text: str(q.text, 300), why: str(q.why, 300), kind: q.kind, priority: q.priority, sources: arr(q.sources).filter(x => x.type !== 'statement').slice(0, 4).map(x => ({ type: x.type, ref: x.ref })) }, by: str(c.by, 120), at: str(c.now, 40) };
    if (ev) { s.transcript = str(c.transcript, 160) || 'Workshop room live transcript'; s.speaker = ev.speaker; s.timestamp = ev.at; s.quote = ev.quote; s.confidence = ev.confidence; }
    return s;
  }
  const sourceText = (q, src) => 'Workshop room, question "' + cut(str(q.text, 160), 120) + '"' + (src.quote ? '; ' + (src.speaker || 'speaker not named') + (src.timestamp ? ' at ' + src.timestamp : '') + ': "' + cut(src.quote, 160) + '" (' + src.confidence + ' match, not confirmed)' : '');

  /** one draft record for the quick-capture buttons. kind: requirement | decision | action | question. ctx: { id, now, today, by, sessionId, transcript }.
      Returns { store, record } (store: 'requirement' in S.ws.requirements, 'decision' or 'action' as project records, 'question' in S.ws.questions) or null. */
  function draftRecord(kind, q, ctx) {
    q = obj(q); const c = obj(ctx); if (!KINDS.includes(kind) || !str(q.id, 80) || !str(c.id, 80)) return null;
    const src = sourceOf(q, c); const b = basisOf(q); const now = str(c.now, 40); const mods = q.module ? [q.module] : [];
    if (kind === 'requirement') return { store: 'requirement', record: { id: c.id, created: now, title: cut(b.text, 120), objective: b.text, modules: mods, classification: 'confirm', status: 'Draft', fields: [], transitions: [], sessionId: str(c.sessionId, 80), brdSection: 'module',
      openQuestions: b.basis === 'question' ? str(q.text, 600) : '', source: src, history: [{ at: now, by: str(c.by, 120), change: 'Created as a draft from the Workshop room (not confirmed)' }] } };
    if (kind === 'decision') return { store: 'decision', record: { id: c.id, title: cut(b.basis === 'question' ? 'To decide: ' + b.text : b.text, 200), detail: b.basis === 'quote' ? 'Quoted: ' + b.text : '', why: str(q.why, 500), mod: q.module || 'project', date: str(c.today, 10), status: 'Proposed', source: sourceText(q, src), reqIds: [], draft: true, origin: src } };
    if (kind === 'action') return { store: 'action', record: { id: c.id, text: cut(b.basis === 'note' ? b.text : 'Follow up: ' + b.text, 300), mod: q.module || 'project', owner: '', due: '', status: 'Open', side: 'facilio', draft: true, source: sourceText(q, src), origin: src } };
    // an open question is the question or the person's own words, never a customer's quote
    return { store: 'question', record: { id: c.id, text: cut(b.basis === 'quote' ? str(q.text, 600) : b.text, 600), area: str(q.moduleLabel, 160), owner: 'customer', status: 'open', created: now, draft: true, source: src } };
  }
  /** true when an open question with the same words is already recorded (so the button does not add a copy) */
  const sameQuestion = (existing, text) => { const k = str(text, 600).toLowerCase(); return !!k && arr(existing).some(x => str(obj(x).text, 600).toLowerCase() === k); };

  /** the planned sessions in date order for the agenda panel. A session planned from the contract keeps its modules in `items` (modules stays empty), so items stand in for them. */
  function agendaOf(sessions) {
    const mods = s => { const m = arr(s.modules).map(x => str(x, 120)).filter(Boolean); return (m.length ? m : arr(s.items).map(x => str(x, 160)).filter(Boolean)).slice(0, 12); };
    return arr(sessions).filter(s => s && typeof s === 'object' && str(s.title, 200)).slice(0, 100).map(s => ({ id: str(s.id, 80), no: s.no == null ? '' : str(s.no, 10), title: str(s.title, 200), date: str(s.date, 10), start: str(s.start, 8), minutes: Number(s.minutes) > 0 ? Math.min(Number(s.minutes), 1440) : 0, status: str(s.status, 30) || 'planned', modules: mods(s), topics: str(s.topics, 600) }))
      .sort((a, b) => (a.date || '9999') < (b.date || '9999') ? -1 : (a.date || '9999') > (b.date || '9999') ? 1 : String(a.no).localeCompare(String(b.no), undefined, { numeric: true }));
  }
  /** a clock from milliseconds: m:ss, or h:mm:ss from an hour on */
  function fmtClock(ms) { const t = Math.max(0, Math.floor((Number(ms) || 0) / 1000)); const p = n => String(n).padStart(2, '0'); return t >= 3600 ? Math.floor(t / 3600) + ':' + p(Math.floor(t % 3600 / 60)) + ':' + p(t % 60) : Math.floor(t / 60) + ':' + p(t % 60); }

  // ---------- which questions a session asks ----------
  const nz = s => str(s, 200).toLowerCase().replace(/[^a-z0-9]/g, '').replace(/s$/, '');
  /** a module of the session matches the question's module key or label; a short key ("client") also matches a longer session name ("Client Management") */
  const sameMod = (m, k) => k === m || (k.length >= 5 && m.includes(k)) || (m.length >= 5 && k.includes(m));
  /** the questions a planned session covers: those of its modules. Each question module belongs to ONE module of the plan (`sessions`, all of them): the same name, else the shortest name holding it,
      so "client" goes to Client Management and not also to Client Portal. A session that names none of the questions' modules (a follow-up session) takes the contract-wide questions. No session: every question. */
  function forSession(list, session, sessions) {
    list = arr(list); if (!session) return list; const mine = new Set(arr(session.modules).map(nz).filter(Boolean));
    const names = [...new Set(arr(sessions).concat([session]).flatMap(s => arr(obj(s).modules).map(nz)).filter(Boolean))];
    const home = k => names.includes(k) ? k : names.filter(m => sameMod(m, k)).sort((a, b) => a.length - b.length)[0] || '';
    const hit = list.filter(q => q.module && [q.module, q.moduleLabel].map(nz).filter(Boolean).some(k => mine.has(home(k))));
    return hit.length ? hit : list.filter(q => !q.module);
  }
  /** the questions grouped by module, in first-seen order: [{ module, label, questions }] */
  function byModule(list) { const out = []; arr(list).forEach(q => { let g = out.find(x => x.module === q.module); if (!g) out.push(g = { module: q.module, label: q.module ? q.moduleLabel : 'Contract-wide', questions: [] }); g.questions.push(q); }); return out; }

  /** After a session, per module of the session: the questions the transcript answered, the ones still open, what was said (promises, asks, decisions) and what is missing or off
      (said but not in the BRD, outside or against the contract, in scope but never discussed). Pure: findings are rs_findings items, questions the session's questions. A finding goes to the
      module it names, else the first session module its words mention, else "General"; dismissed findings are left out. */
  const SAID = ['promise', 'ask', 'usecase', 'custom_usecase', 'additional', 'decision', 'risk'], MISSED = ['gap', 'conflict', 'outside_contract', 'contract_conflict', 'not_discussed'];
  function afterReport(session, questions, findings) {
    const mods = arr(obj(session).modules).filter(Boolean); const groups = mods.map(m => ({ module: m, label: m, answered: [], open: [], said: [], missed: [] })); const general = { module: '', label: 'General', answered: [], open: [], said: [], missed: [] };
    const pick = (...names) => { const ks = names.map(nz).filter(Boolean); return groups.find(g => ks.some(k => sameMod(nz(g.module), k))) || null; };
    arr(questions).forEach(q => { const g = pick(q.module, q.moduleLabel) || general; if (q.status === 'answered') g.answered.push(q); else if (q.status !== 'skipped') g.open.push(q); });   /* a skipped question was chosen not to be asked: neither answered nor missed */
    arr(findings).filter(f => f && f.status !== 'dismissed' && f.text).forEach(f => {
      const hay = (f.text + ' ' + (f.quote || '')).toLowerCase(); const g = pick(f.module) || groups.find(x => hay.includes(String(x.module).toLowerCase())) || general;
      if (SAID.includes(f.kind)) g.said.push(f); else if (MISSED.includes(f.kind)) g.missed.push(f); });
    return groups.concat(general.answered.length || general.open.length || general.said.length || general.missed.length ? [general] : []);
  }
  const api = { STATUSES, LABEL, KINDS, notesOf, questionList, mergeLive, counts, setNote, evidenceLine, basisOf, sourceOf, draftRecord, sameQuestion, agendaOf, fmtClock, forSession, byModule, afterReport, SAID, MISSED };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FWBWorkshopLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
