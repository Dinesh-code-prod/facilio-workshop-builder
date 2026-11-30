// Code hidden in a line comment (QA, 27 Nov 2026): in src/kickoff.js syncSessions the save of the drafted requirement sessions sat after a `//` on the
// same line, so it never ran and the sessions were never saved (8 days unseen). This flags a `//` comment that holds statements: an assignment or a
// call ending in `;`, followed by another one. Prose comments do not look like that. Scans src/, work/server/ and work/src/.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
const files = ['src', 'work/server', 'work/src', 'tests', 'tests/ui'].flatMap(d => fs.readdirSync(d).filter(f => /\.(m?js)$/.test(f)).map(f => path.join(d, f)));
const STMT = /(?:await\s+)?[A-Za-z_$][\w$.]*(\[[^\]]*\])?\s*(=[^=>]|\()[^;]{0,200};\s*(?:await\s+)?[A-Za-z_$][\w$.]*(\[[^\]]*\])?\s*(=[^=>]|\()[^;]{0,200};/;   // two statements in a row (an await in front counts)
const IFSTMT = /\bif \((?:[^()]|\([^()]*\))*\) (?:return\b|[A-Za-z_$][\w$.]*\s*(?:=[^=>]|\())[^;]{0,200};/;   // one if-statement with code after it (QA 30 Nov 2026: the already-drafted check of syncSessions in src/kickoff.js sat in a comment again)
const bad = [];
for (const f of files) fs.readFileSync(f, 'utf8').split(/\r?\n/).forEach((line, i) => {   // \r?\n: with Windows line ends the comment pattern never matched, so every CRLF file was skipped (QA 30 Nov 2026)
  // the comment part: a `//` outside strings, regex literals and URLs (a rough cut: the code before it ends with ; , { } or ) and the `//` is followed by a space)
  const m = /[;{},)]\s+\/\/ (.*)$/.exec(line); if (!m) return;
  if ((STMT.test(m[1]) || IFSTMT.test(m[1])) && !/https?:/.test(m[1])) bad.push(f + ':' + (i + 1) + '  ' + m[1].slice(0, 120));
});
assert.deepEqual(bad, [], 'statements inside a // comment (they never run):\n' + bad.join('\n'));
console.log(`commented_code: ${files.length} files, no statements hidden in a line comment`);
