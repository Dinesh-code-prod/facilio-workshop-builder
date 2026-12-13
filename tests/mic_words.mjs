// Assistant voice words (src/micwords.js): mis-heard delivery terms are fixed, project names keep their case, and "clear that" is spotted.
import assert from 'node:assert/strict';
import fs from 'node:fs';
new Function(fs.readFileSync(new URL('../src/micwords.js', import.meta.url), 'utf8'))();
const W = globalThis.FWBMicWords;
assert.equal(W.fix('send the b r d to facility o for u a t'), 'send the BRD to Facilio for UAT');
assert.equal(W.fix('open the raid log and ask clawed'), 'open the RAID log and ask Claude');
assert.equal(W.fix('the go live and hyper care plan'), 'the go-live and hypercare plan');
assert.equal(W.fix('update riverside towers dates', ['Riverside Towers']), 'update Riverside Towers dates');
assert.equal(W.fix('a tidy update'), 'a tidy update');   // ordinary words are left alone
assert.equal(W.fix('the cloud is grey'), 'the cloud is grey');
for (const s of ['clear', 'Clear that.', 'scratch that', 'start again', 'delete all']) assert.ok(W.isClear(s), s);
for (const s of ['clear the BRD date', 'please clear that up later']) assert.ok(!W.isClear(s), s);
console.log('  ok  mic words: 6 fixes, 7 clear checks');
