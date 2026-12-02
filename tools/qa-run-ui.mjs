// QA runner: runs every browser check in tests/ui one after another against one local dev server, with a time limit each,
// and writes a register (check, exit code, seconds, last lines of output). Read-only on the code; the checks write to the dev server's data.
// Usage: node build.mjs; node tests/ui/devserver.mjs 4173 <scratch data file>; node tools/qa-run-ui.mjs [outFile] [--only=a,b] [--skip=a,b] [--timeout=240]
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const args = process.argv.slice(2), flag = n => (args.find(a => a.startsWith('--' + n + '=')) || '').split('=')[1];
const OUT = args.find(a => !a.startsWith('--')) || 'tests/ui/out/qa-ui-register.json';
const only = flag('only') ? flag('only').split(',') : null, skip = (flag('skip') || '').split(',').filter(Boolean), LIMIT = Number(flag('timeout') || 240) * 1000;
// helpers and long animation or film tools, not pass/fail checks
const NOT_CHECKS = ['devserver', 'use-edge', 'csp-watch', '_shot_login', 'intro-frames', 'road-frames', 'road-frames-live', 'tree-slide', 'shots', 'report', 'wide', 'public', 'exports', 'ui-coverage'];   // exports: superseded by exports-all (see its header); ui-coverage: a crawl of over an hour that rewrites docs/reports/ui-coverage-register-2026-11-27.md and never fails, run it by hand (its header)
// checks default to different ports; every one is pointed at one server (those whose first argument is an output folder get tests/ui/out/<name>, then the server)
const BASE = flag('base') || 'http://localhost:4173', OUT_FIRST = ['audit', 'exports', 'exports-all', 'ref-theme-sweep'];
const all = fs.readdirSync('tests/ui').filter(f => f.endsWith('.mjs')).map(f => f.replace(/\.mjs$/, '')).filter(n => !NOT_CHECKS.includes(n));
// checks whose whole subject is switched off in src/features.js (user, 1 Dec 2026: internal team only); they run again when the switch is turned on
const OFF_WITH = { 'discover-login-audit': 'intros', 'discover-login-check': 'intros', 'login-flow-check': 'intros', 'explore-scroll-check': 'showcase', 'tabs-layouts-check': 'layouts', 'guide-customer-check': 'customerSide', 'bigview-mail-check': 'taskTools' };
const featSrc = fs.readFileSync('src/features.js', 'utf8'); const featOff = k => new RegExp('\\b' + k + ': false').test(featSrc);
const switchedOff = all.filter(n => OFF_WITH[n] && featOff(OFF_WITH[n])); if (switchedOff.length) console.log('switched off, not run: ' + switchedOff.map(n => n + ' (' + OFF_WITH[n] + ')').join(', '));
const list = all.filter(n => (!only || only.includes(n)) && !skip.includes(n) && !switchedOff.includes(n));
const res = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const run = name => new Promise(ok => {
  const t0 = Date.now(); let out = '';
  const c = spawn(process.execPath, ['--import', './tests/ui/use-edge.mjs', 'tests/ui/' + name + '.mjs'].concat(OUT_FIRST.includes(name) ? ['tests/ui/out/' + name, BASE] : [BASE]),{ env: Object.assign({}, process.env, { PW_CHANNEL: 'msedge' }) });
  c.stdout.on('data', d => out += d); c.stderr.on('data', d => out += d);
  const kill = setTimeout(() => { out += '\n[QA RUNNER] time limit reached'; c.kill(); }, LIMIT);
  // some checks print FAIL lines or a short "x/y passed" count but still exit 0: count those as failures (code 2), so a register never shows them as passed
  c.on('close', code => { clearTimeout(kill); const m = out.match(/(\d+)\/(\d+)[^\n]*passed/), short = m && +m[1] < +m[2], failed = /^FAIL /m.test(out); ok({ code: code === 0 && (short || failed) ? 2 : code, secs: Math.round((Date.now() - t0) / 1000), tail: out.trim().split('\n').filter(l => /^FAIL /.test(l)).slice(0, 4).concat(out.trim().split('\n').slice(-12)).join('\n').slice(-2500) }); });
});
fs.mkdirSync(path.dirname(OUT), { recursive: true });
for (const n of list) { if (res[n] && !only) continue; process.stdout.write(n + ' ... '); res[n] = await run(n); console.log(res[n].code === 0 ? 'pass' : 'FAIL ' + res[n].code, res[n].secs + 's'); fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); }
const f = Object.entries(res).filter(([, r]) => r.code !== 0); console.log(`\n${Object.keys(res).length} checks, ${f.length} not passing: ${f.map(([n]) => n).join(', ')}`);
