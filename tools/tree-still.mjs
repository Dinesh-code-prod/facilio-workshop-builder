// Saves the fully grown tree of the opening intro (src/animation/treeintro.js) as one still picture, public/brand/tree-grown.webp, for the sign-in page.
// The growing animation is switched off (src/features.js, intros); this keeps its last frame. Run again after the tree changes:
//   node build.mjs && node tests/ui/devserver.mjs 4181   (in another terminal)   then   node tools/tree-still.mjs [http://localhost:4181]
import { chromium } from 'playwright'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = process.argv[2] || 'http://localhost:4181';
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge' });
const p = await (await b.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1.5 })).newPage();
await p.goto(base + '/?intro=1', { waitUntil: 'load' });
await p.waitForFunction(() => window.__ti && window.__ti.END, null, { timeout: 15000 });
// the last frame of the growth, held still (no sway), then the canvas only: the stage labels, heading and brand panel are page elements and are left out
const data = await p.evaluate(async () => { const t = window.__ti; t.scrub(t.wpts().slice(-1)[0][0], -1); await new Promise(r => setTimeout(r, 400)); return document.querySelector('.cn.ti canvas').toDataURL('image/webp', 0.82); });
const out = path.join(ROOT, 'public', 'brand', 'tree-grown.webp');
const buf = Buffer.from(data.split(',')[1], 'base64'); if (buf.length < 20000) throw new Error('the picture looks empty (' + buf.length + ' bytes)');
fs.writeFileSync(out, buf); console.log('saved ' + path.relative(ROOT, out) + ' (' + Math.round(buf.length / 1024) + ' KB)');
await b.close();
