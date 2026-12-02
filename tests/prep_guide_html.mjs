// Pre-session guide HTML (src/prepguidehtml.js): the file the team e-mails before the requirement sessions. Checks: every section is built from the data given
// (sessions, module guides, contract review), empty parts are left out, text is escaped, the file asks for nothing from outside, and Learn & Prepare reads the same text.
import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import fs from 'node:fs';
const req = createRequire(import.meta.url); const G = req('../src/prepguidehtml.js'); req('../src/guidelib.js'); const L = globalThis.FWBLearn;
let n = 0; const t = (name, fn) => { fn(); n++; console.log('  ok  ' + name); };
const sd = { customer: 'Acme <b>', project: 'FM roll-out', sessions: [{ no: 1, title: 'Session 1', items: ['Work Order Management'], details: [{ heading: '', points: ['How a job is raised today.'] }], stakeholders: ['Helpdesk lead'], date: '2026-12-10' }] };
const d = { customer: 'Acme <b>', project: 'FM roll-out', consultant: 'Dinesh R', sessionData: sd, modules: [L.BY.wo, L.BY.asset], byModule: { wo: [{ q: 'Who approves jobs over the limit in clause 4?' }] }, contract: { scope: [{ text: 'Work orders for 3 sites' }], mine: [{ text: 'Provide the asset list' }] } };

t('the guide holds the welcome, the sessions, the checklist, the modules in scope, the contract and the words', () => {
  const h = G.build(d);
  for (const x of ['Before your requirement sessions', 'What Facilio is', 'Planned workshop sessions', 'How a job is raised today.', 'Before each session', 'What to bring', 'Your modules', 'Work Order Management', 'Asset Management', 'Who should join', 'Questions we will ask', 'Who approves jobs over the limit in clause 4?', 'From your contract', 'Work orders for 3 sites', 'Provide the asset list', 'Words you will hear', 'ask Dinesh R']) assert.ok(h.includes(x), x);
  assert.ok(h.includes(L.BY.wo.form[0].questions[0].q), 'the standard module questions are listed');
  assert.ok(!h.includes('Inventory & Procurement'), 'modules outside the scope are left out');
});
t('parts with no data are left out, and the guide still builds with nothing but the customer name', () => {
  const h = G.build({ customer: 'Acme' }); assert.ok(h.includes('Before your requirement sessions') && h.includes('Words you will hear'));
  for (const x of ['id="sessions"', 'id="modules"', 'id="contract"', 'href="#modules"']) assert.ok(!h.includes(x), x + ' left out');
});
t('text is escaped and the file asks for nothing from outside', () => {
  const h = G.build(Object.assign({}, d, { project: '<script>alert(1)</script>' })); assert.ok(!h.includes('<script>alert') && !h.includes('Acme <b>'));
  assert.ok(h.includes("default-src 'none'") && !/src="https?:/.test(h), 'self-contained, the page policy blocks outside requests');
});
t('Learn & Prepare reads the same text, and the Requirement schedule page has the button', () => {
  assert.match(fs.readFileSync(new URL('../src/prepare.js', import.meta.url), 'utf8'), /const \{ STAGES, CHECK, BRING, WORDS \} = root\.FWBPrepGuide;/);
  const w = fs.readFileSync(new URL('../src/wsplan.js', import.meta.url), 'utf8'); assert.ok(w.includes('data-act="wpPrepGuide"') && w.includes('ACT.wpPrepGuide'));
  const b = fs.readFileSync(new URL('../build.mjs', import.meta.url), 'utf8'); assert.ok(b.includes("'src/prepguidehtml.js', 'src/prepare.js'"), 'loads before Learn & Prepare');
});
t('the part Claude wrote for this contract, once approved, comes right after the welcome; without it the section and its link are left out', () => {
  const h = G.build(Object.assign({}, d, { forProject: '<h3>Your project in plain words</h3><p>Three towers in Dubai.</p>' })); assert.ok(h.includes('id="project"') && h.includes('href="#project"') && h.includes('Three towers in Dubai.'));
  assert.ok(h.indexOf('id="start"') < h.indexOf('id="project"') && h.indexOf('id="project"') < h.indexOf('id="sessions"'), 'after the welcome, before the sessions');
  assert.ok(!G.build(d).includes('For your project'));
});
t('each module shows its Facilio videos (links) and the real Facilio screens put into the file; a picture from outside is left out', () => {
  const shots = { wo: [{ label: 'Work order list', src: 'data:image/webp;base64,AAAA' }, { label: 'Outside', src: 'https://example.com/x.webp' }] };
  const h = G.build(Object.assign({}, d, { videos: L.VIDEOS, vbase: L.VBASE, shots }));
  assert.ok(h.includes('Watch before the session') && h.includes(L.VBASE + L.VIDEOS.wo.p), 'the work order video is linked');
  assert.ok(h.includes('What it looks like in Facilio') && h.includes('src="data:image/webp;base64,AAAA"') && !h.includes('example.com'), 'only built-in pictures');
  assert.ok(h.includes(L.VIDEOS.tour.t), 'the Facilio tour sits in Start here');
  assert.ok(!/src="https?:/.test(h), 'still self-contained');
  assert.ok(!G.build(d).includes('Watch before the session'), 'without the video list the part is left out');
});
console.log(n + ' pre-session guide checks passed');
