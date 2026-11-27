// Feature inventory for QA: reads the team menu from src/shell.js (every group and page), then lists for each page the browser checks
// (tests/ui) and node tests (tests/) that open or name it, and the result of each browser check in a register written by tools/qa-run-ui.mjs.
// tests/ui/nav-inventory.mjs reads the live side menu instead and sees only two pages in the Compact layout (the staff default since 24 Nov 2026).
// Usage: node tools/qa-inventory.mjs [register.json] > inventory.md
import fs from 'node:fs';
const reg = (() => { try { return JSON.parse(fs.readFileSync(process.argv[2] || 'tests/ui/out/qa-ui-register.json', 'utf8')); } catch (e) { return {}; } })();
const shell = fs.readFileSync('src/shell.js', 'utf8');
const groups = [...shell.matchAll(/\{ g: '([^']*)', sec: '([^']*)'[^}]*?items: \[(\[[^\]]*\](?:, \[[^\]]*\])*)\] \}/g)].map(m => ({ g: m[1], sec: m[2], items: [...m[3].matchAll(/\['(\w+)', ['"]([^'"]*)['"]\]/g)].map(x => ({ view: x[1], label: x[2] })) }));
const read = d => fs.readdirSync(d).filter(f => f.endsWith('.mjs')).map(f => ({ name: f.replace(/\.mjs$/, ''), src: fs.readFileSync(d + '/' + f, 'utf8') }));
const ui = read('tests/ui'), unit = read('tests');
const names = (list, v) => list.filter(t => new RegExp("(['\"/#])" + v + "(['\"?/~]|\\b)").test(t.src)).map(t => t.name);
const mark = n => !reg[n] ? n : reg[n].code === 0 ? n + ' ✓' : n + ' ✗';
let out = '| Section | Group | Page (view) | Browser checks | Node tests |\n|---|---|---|---|---|\n'; let n = 0, covered = 0;
const seen = new Set();
for (const g of groups) for (const it of g.items) { if (seen.has(it.view)) continue; seen.add(it.view); n++; const u = names(ui, it.view), t = names(unit, it.view); if (u.length || t.length) covered++;
  out += `| ${g.sec} | ${g.g} | ${it.label} (\`${it.view}\`) | ${u.map(mark).join(', ') || '—'} | ${t.join(', ') || '—'} |\n`; }
console.log(`${n} pages in the team menu; ${covered} are named by at least one check or test.\n\n` + out);
