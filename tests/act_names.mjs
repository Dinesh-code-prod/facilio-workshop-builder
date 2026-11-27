// One page action, one meaning (QA, 27 Nov 2026): every `ACT.<name> =` in src/ is defined in one file only. The bundle (build.mjs) runs the files in order,
// so a second file that defines the same name silently replaces the first page's button: Save on Module design > Notifications ran the bell's preference
// save (every channel off, the rule never saved); Learn more on Showcase opened a Transfer; the Transcripts filters and the ticket views did nothing.
// Allowed: a later file that wraps the earlier one (it reads ACT.<name> before replacing it), and the listed old copies that no live page uses.
import assert from 'node:assert/strict'; import fs from 'node:fs';
const order = [...fs.readFileSync('build.mjs', 'utf8').matchAll(/'([a-z0-9_/]+\.js)'/gi)].map(m => m[1].replace(/^src\//, ''));
const DEAD = { bellOpen: 'timeline.js', bellTab: 'timeline.js', bellRead: 'timeline.js', bellGo: 'timeline.js', teamGuide: 'teamguide.js', tkNew: 'tickets.js', trTab: 'transcripts.js' };   // old copy replaced by the live one; trTab: both set S.ui.trTab the same way
const defs = {};
for (const f of fs.readdirSync('src').filter(f => f.endsWith('.js'))) { const s = fs.readFileSync('src/' + f, 'utf8'); for (const m of s.matchAll(/\bACT\.(\w+)\s*=[^=]/g)) (defs[m[1]] = defs[m[1]] || new Map()).set(f, s); }
const bad = [];
for (const [name, files] of Object.entries(defs)) {
  if (files.size < 2) continue; const fl = [...files.keys()].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  fl.slice(1).forEach((f, i) => { const wraps = new RegExp('ACT\\.' + name + '\\b(?!\\s*=[^=])').test(files.get(f)); if (!wraps && DEAD[name] !== fl[i]) bad.push(`ACT.${name}: ${fl[i]} is replaced by ${f}`); });
}
assert.deepEqual(bad, [], 'a later file replaces another page\'s action (rename one of them):\n' + bad.join('\n'));
console.log(`act_names: ${Object.keys(defs).length} page actions, each with one meaning`);
