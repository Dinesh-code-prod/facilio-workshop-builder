// List table tools (src/listtools.js): the column search keeps a row only when every filled box is found in its own column, case-insensitive.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { rowMatch } = createRequire(import.meta.url)('../src/listtools.js');
const row = ['CR-001', 'Add a visitor management module', 'Visitor', '—', 'AED 4,500'];
assert.equal(rowMatch(row, {}), true, 'no boxes: every row stays');
assert.equal(rowMatch(row, { 1: '', 2: '  ' }), true, 'empty boxes match everything');
assert.equal(rowMatch(row, { 2: 'vis' }), true, 'a box matches its own column');
assert.equal(rowMatch(row, { 2: 'VISITOR' }), true, 'case does not matter');
assert.equal(rowMatch(row, { 2: 'assets' }), false, 'a box that is not found drops the row');
assert.equal(rowMatch(row, { 1: 'visitor', 2: 'visitor' }), true, 'all boxes must match');
assert.equal(rowMatch(row, { 1: 'visitor', 4: '1,800' }), false, 'one miss drops the row');
assert.equal(rowMatch(row, { 0: 'module' }), false, 'a box never searches another column');
assert.equal(rowMatch(row, { 9: 'x' }), false, 'a column the row lacks counts as empty text');
console.log('9 list tools checks passed');
