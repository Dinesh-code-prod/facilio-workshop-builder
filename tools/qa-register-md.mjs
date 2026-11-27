// Writes the browser part of the QA test register as Markdown from a register written by tools/qa-run-ui.mjs (check, result, seconds, the
// check's own pass count, and the first failing line). Usage: node tools/qa-register-md.mjs <register.json> [notes.json as { check: note }]
import fs from 'node:fs';
const reg = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); const notes = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8')) : {};
const head = s => (String(s).split('\n')[0] || '').trim();
const rows = Object.entries(reg).sort(([a], [b]) => a.localeCompare(b)).map(([n, r]) => {
  const count = (r.tail.match(/(\d+)\/(\d+)[^\n]*(passed|checks)/) || [])[0] || (r.tail.match(/\d+ \w+ (?:checks )?passed/) || [])[0] || '';
  const fail = head((r.tail.split('\n').find(l => /^FAIL|Error:|time limit/.test(l)) || '').replace(/\|/g, '/')).slice(0, 140);
  return `| ${n} | ${r.code === 0 ? 'Pass' : 'Fail'} | ${r.secs} | ${count.replace(/\|/g, '/')} | ${r.code === 0 ? '' : fail} | ${notes[n] || ''} |`;
});
const pass = Object.values(reg).filter(r => r.code === 0).length;
console.log(`${Object.keys(reg).length} browser checks in this run, ${pass} passed.\n\n| Check | Result | Seconds | Its own count | First failing line | Note |\n|---|---|---|---|---|---|\n` + rows.join('\n'));
