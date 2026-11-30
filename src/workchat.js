/* The "Claude is working" conversation shared by every stage tab (Contract intake now; requirements, BRD, UAT and the rest later). Pure markup, no state: the caller works out what is true from the project's own data and passes it in.
   Run by tests/workchat.mjs. o: { title, hint, messages, tiles, tilesTitle, composer }
   message: { who: 'you' | 'claude' | 'sys' | 'bad', text, at, typing, actions: [{ label, act, attrs, primary, danger }], reply: { fields: [{ value, attrs }], send: { label, act, attrs } } }
   tile: { label, detail, state: 'todo' | 'now' | 'done' | 'bad', badge, open: { label, act, attrs } }. composer: markup built by the caller from its own escaped parts. attrs become data-* attributes. */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const arr = x => (Array.isArray(x) ? x : []);
  const WHO = { you: 'You', claude: 'C', sys: 'S', bad: '!', other: '' };
  const VIA = { project: 'Project AI', deepseek: 'DeepSeek', claude: 'Claude', app: 'Project records' };   // m.via: which engine wrote the reply, shown above it
  const attrs = a => Object.keys(a || {}).filter(k => /^[a-z][a-z0-9-]*$/.test(k)).map(k => ' data-' + k + '="' + esc(a[k]) + '"').join('');
  const btn = b => '<button type="button" class="btn sm' + (b.primary ? ' primary' : '') + (b.danger ? ' danger' : '') + '" data-act="' + esc(b.act) + '"' + attrs(b.attrs) + '>' + esc(b.label) + '</button>';
  // Claude's answers (user, 18 Nov 2026): Markdown becomes headings, numbered rows, bullets, bold and small source tags instead of raw ** and * marks
  const inl = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\s*\[(S\d+)\](?:\s*\[(S\d+)\])*/g, s => ' ' + s.match(/S\d+/g).map(x => '<sup class="ki-src">' + x + '</sup>').join(''));
  function fmt(text) {
    let out = '', list = '';
    const close = () => { if (list) { out += '</' + list + '>'; list = ''; } };
    const open = k => { if (list !== k) { close(); out += '<' + k + '>'; list = k; } };
    String(text == null ? '' : text).split('\n').forEach(ln => {
      const t = ln.trim(); let x;
      if (!t) { close(); return; }
      if ((x = t.match(/^#{1,4}\s+(.+)/)) || (x = t.match(/^\*\*([^*]+?):?\*\*:?$/))) { close(); out += '<div class="ki-h">' + inl(x[1].replace(/:$/, '')) + '</div>'; }
      else if ((x = t.match(/^(\d+)[.)]\s+(.+)/))) { open('ol'); out += '<li value="' + x[1] + '">' + inl(x[2]) + '</li>'; }
      else if ((x = t.match(/^[-*•]\s+(.+)/))) { open('ul'); out += '<li>' + inl(x[1]) + '</li>'; }
      else { close(); out += '<p>' + inl(t) + '</p>'; }
    });
    close(); return out;
  }
  // what a reply is about (user, 30 Nov 2026: "if Claude replies a question on BRD, make the reply heading BRD, for all inputs and chat replies"): the words of the question
  // first, then the area the answer came from (the server's task); and what it was built from, the sources the server read, in plain names
  const TOPICS = [[/\bbrd\b|business requirements? (doc|document)/, 'BRD'], [/\bftr\b|functional test/, 'FTR'], [/\buat\b|test cases?|\btesting\b|testers?/, 'UAT'], [/change requests?|\bcrs?\b/, 'Change requests'],
    [/kick-?off/, 'Kick-off'], [/\bmsa\b|contract|order form|\bsow\b/, 'Contract'], [/sign-?offs?|approv/, 'Sign-offs'], [/go-?live|hypercare|handover/, 'Go-live & handover'], [/data onboarding|data load|migration|\bimport/, 'Data onboarding'],
    [/training|guides?\b|videos?\b/, 'Training & guides'], [/state ?flows?|workflows?|\bforms?\b|\bfields?\b|\broles?\b|notifications?|configuration|\bconfig\b/, 'Configuration'], [/\brisks?\b|\bissues?\b|\braid\b|blockers?/, 'Risks & issues'],
    [/\btasks?\b|to-?dos?|overdue|assigned to|workload/, 'Tasks'], [/requirements?|workshops?|sessions?|findings|transcripts?/, 'Requirements & workshops'], [/\bscope\b|modules?\b/, 'Scope & modules'],
    [/\bplan\b|timeline|schedule|milestones?|deadlines?|\bdates?\b|when\b/, 'Project plan'], [/status|progress|where are we|how are we|summary|waiting for/, 'Project status']];
  const TASKT = { brd: 'BRD', gaps: 'Requirements & gaps', uat: 'UAT', ftrrows: 'FTR', guide: 'Training & guides', training: 'Training & guides', config: 'Configuration', pkg: 'Configuration', handover: 'Go-live & handover', soldoc: 'Solution document', app: 'Using Delivery Studio' };
  const topicOf = (text, task) => { const t = String(text || '').toLowerCase(), hit = TOPICS.find(([re]) => re.test(t)); return hit ? hit[1] : TASKT[String(task || '').split('+')[0]] || 'Project'; };
  const SRCN = { brddoc: 'BRD', workshop: 'Workshop & requirements', planner: 'Contract scope', reviews: 'Reviews', config_digest: 'Configuration', config: 'Configuration', plan: 'Project plan', plan_struct: 'Project plan', guide_published: 'Published guides', transcripts: 'Transcripts', notifications: 'Notifications', agentscope: 'Agent scope', people: 'Team',
    task: 'Tasks', raid: 'Risks & issues', action: 'Actions', decision: 'Decisions', usecase: 'Use cases', scope: 'Scope items', cr: 'Change requests', uat: 'UAT', utc: 'Test cases', signoff: 'Sign-offs', cmodx: 'Configuration', cfgrel: 'Configuration', capp: 'Connected apps', build: 'Build', kpi: 'KPIs', lesson: 'Lessons', ho: 'Handover', hc: 'Hypercare', checklist: 'Checklist', sdoc: 'Solution document', discrepancy: 'Discrepancies' };
  /** the server's source labels ("Document: brddoc", "Records: task (3)") as plain names, each once: ["BRD", "Tasks (3)"] */
  const fromLabels = srcs => { const out = []; arr(srcs).forEach(s => { const m = /^(?:Document|Records):\s*([a-z_]+)(?:\s*\((\d+)\))?/i.exec(String((s && s.label) || s || '')); if (!m) return; const n = (SRCN[m[1]] || m[1].replace(/_/g, ' ')) + (m[2] ? ' (' + m[2] + ')' : ''); if (!out.some(x => x.split(' (')[0] === n.split(' (')[0])) out.push(n); }); return out.slice(0, 6); };
  function message(m) {
    const who = Object.prototype.hasOwnProperty.call(WHO, m.who) ? m.who : 'claude';
    const reply = m.reply ? '<div class="ki-reply">' + arr(m.reply.fields).map(f => '<textarea rows="2" maxlength="600" placeholder="Your answer"' + attrs(f.attrs) + '>' + esc(f.value) + '</textarea>').join('') + (m.reply.send ? btn(Object.assign({ primary: true }, m.reply.send)) : '') + '</div>' : '';
    const hd = m.head && who === 'claude' ? '<div class="ki-re"><div class="ki-reQ">Re: “' + esc(m.head.q) + '”</div>' + (m.head.area && !m.topic ? '<span class="ki-area">' + esc(m.head.area) + '</span>' : '') + (m.head.view ? '<button type="button" class="ki-link" data-act="koOpen"' + attrs({ view: m.head.view }) + '>Open page</button>' : '') + '<button type="button" class="ki-link" data-act="asstQuote"' + attrs({ q: m.head.full }) + '>Reply</button></div>' : '';   // which question this answers, in which area, with a way to open the page or follow up
    const tp = m.topic && (who === 'claude' || who === 'bad') ? '<div class="ki-topic"><span class="ki-tp">' + esc(m.topic) + '</span>' + (m.sub ? '<span class="ki-ts">' + esc(m.sub) + '</span>' : '') + '</div>' : '';   // the reply's subject, as its heading
    const fr = arr(m.from).length && !m.typing ? '<div class="ki-from"><span class="ki-fl">From</span>' + arr(m.from).map(x => '<span class="ki-fc">' + esc(x) + '</span>').join('') + '</div>' : '';   // what it was built from
    const av = who === 'other' ? esc(String(m.name || '?').split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase()) : esc(WHO[who]);   // a teammate's message shows their initials and name
    return '<div class="ki-row ' + who + (VIA[m.via] && (who === 'claude' || who === 'bad') ? ' via-' + m.via : '') + '"><div class="ki-av" aria-hidden="true">' + av + '</div><div class="ki-body">' + (who === 'other' && m.name ? '<div class="ki-name">' + esc(m.name) + '</div>' : '') + (VIA[m.via] && (who === 'claude' || who === 'bad') ? '<div class="ki-via ' + m.via + '"><i></i>' + esc(m.by || VIA[m.via]) + '</div>' : '') + hd + (who === 'claude' ? '<div class="ki-bub ki-fmt">' + tp + fmt(m.text) : '<div class="ki-bub">' + tp + esc(m.text)) + fr + (m.typing ? '<span class="ko-typing" aria-hidden="true"><i></i><i></i><i></i></span>' : '') + reply
      + (arr(m.actions).length ? '<div class="ki-acts">' + arr(m.actions).map(btn).join('') + '</div>' : '') + '</div>' + (m.at ? '<div class="ki-time">' + esc(m.at) + '</div>' : '') + '</div></div>';
  }
  const STATE = { todo: 'Waiting', now: 'Preparing…', done: 'Ready', bad: 'Needs attention' };
  function tile(x) {
    const st = Object.prototype.hasOwnProperty.call(STATE, x.state) ? x.state : 'todo';
    return '<div class="ki-tile ' + st + '"><div class="ki-tic" aria-hidden="true"></div><div class="ki-tx"><b>' + esc(x.label) + '</b><span>' + esc(x.detail || STATE[st]) + '</span></div><div class="ki-tr">' + (x.badge ? '<em>' + esc(x.badge) + '</em>' : '') + (x.open && st === 'done' ? btn(Object.assign({}, x.open)) : '') + '</div></div>';
  }
  const feed = msgs => arr(msgs).map(message).join('');
  function html(o) {
    if (o.lite) { const asks = arr(o.messages).filter(m => arr(m.actions).length || m.reply);
      return '<section class="ki-chat ki-lite" aria-label="' + esc(o.title || 'Drafts') + '"><div class="ki-head"><div><b>' + esc(o.title || 'Drafts') + '</b>' + (o.hint ? '<span>' + esc(o.hint) + '</span>' : '') + '</div></div>' + (asks.length ? '<div class="ki-feed ki-asks" role="log" aria-live="polite">' + feed(asks) + '</div>' : '')
        + '<div class="ki-side ki-tiles"><div class="ki-st">' + esc(o.tilesTitle || 'What is prepared') + '</div>' + arr(o.tiles).map(tile).join('') + '</div>' + (o.composer ? '<div class="ki-comp">' + o.composer + '</div>' : '') + '</section>'; }
    return '<section class="ki-chat" aria-label="' + esc(o.title || 'Conversation with Claude') + '"><div class="ki-head"><div><b>' + esc(o.title || 'Claude is working') + '</b>' + (o.hint ? '<span>' + esc(o.hint) + '</span>' : '') + '</div></div><div class="ki-grid">'
      + '<div class="ki-feed-wrap"><div class="ki-feed" role="log" aria-live="polite">' + arr(o.messages).map(message).join('') + '</div>' + (o.composer ? '<div class="ki-comp">' + o.composer + '</div>' : '') + '</div>'
      + '<div class="ki-side"><div class="ki-st">' + esc(o.tilesTitle || 'What Claude prepares') + '</div>' + arr(o.tiles).map(tile).join('') + '</div></div></section>';
  }
  const api = { html, feed, fmt, topicOf, fromLabels };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FWBWorkChat = api;
})(typeof window !== 'undefined' ? window : globalThis);
