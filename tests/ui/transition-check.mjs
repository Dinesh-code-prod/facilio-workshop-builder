// The org folder link in Project details (behind the orgPackage feature, src/features.js), and an old link to the Bring your project in page (#/transition), which left the Studio
// (archive/hidden-tabs/README.md: "Tabs removed earlier ... transition"; no #trFile in src/), lands on a real page instead of a blank one.
// Usage: PW_CHANNEL=msedge node tests/ui/transition-check.mjs [baseUrl] [shotsDir]
import { chromium } from 'playwright'; import fs from 'node:fs';
const BASE = process.argv[2] || 'http://localhost:4173', OUT = process.argv[3] || ''; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined }); const errs = []; const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'ok   ' : 'FAIL ') + n + (d ? '  (' + d + ')' : '')); };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
await ctx.addInitScript(() => { let v; Object.defineProperty(window, 'FWBViews', { configurable: true, get: () => v, set: x => { v = x; try { x.FEATURES = Object.assign({}, x.FEATURES, { orgPackage: true }); } catch (e) { } } }); });   // the org package pages are switched off by default (src/features.js)
await p.goto(BASE + '/?nointro'); await p.waitForSelector('[data-act]', { state: 'attached' });
const pid = await p.evaluate(async () => (await (await fetch('/api/fn/api/projects', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Bring In Demo', customer: 'Acme Facilities' }) })).json()).project.id);
await p.goto(BASE + `/?nointro#/p/${pid}/transition`); await p.reload(); await p.waitForTimeout(2500);
check('an old Bring your project in link opens a real project page', await p.evaluate(id => location.hash.startsWith('#/p/' + id + '/') && !location.hash.endsWith('/transition') && !!document.querySelector('main.main') && document.querySelector('main.main').innerText.trim().length > 40, pid), await p.evaluate(() => location.hash));
// org folder link
await p.goto(BASE + `/?nointro#/p/${pid}/settings`); await p.reload(); await p.waitForSelector('[data-bind="project.orgId"]', { timeout: 30000 });
await p.fill('[data-bind="project.orgId"]', '400000077'); await p.waitForTimeout(300);
const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-act="orgPick"]')]);
await fc.setFiles({ name: 'repo_index.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ US: ['400000077-Acme', '400000099-Other'], AE: ['400000039-Zed'] })) }); await p.waitForTimeout(1200);
check('the org folder is found by the org id and filled in', (await p.inputValue('[data-bind="project.orgFolder"]')) === 'us/400000077-Acme', await p.inputValue('[data-bind="project.orgFolder"]'));
check('the page says the org agrees', /Org 400000077/.test(await p.textContent('.page-body')));
await p.fill('[data-bind="project.orgId"]', '400000039'); await p.waitForTimeout(500);
check('a different org id is flagged as a mismatch', /do not agree/.test(await p.textContent('.page-body')));
check('no page errors', !errs.length, errs.slice(0, 2).join(' | ')); console.log(`${res.filter(Boolean).length}/${res.length} checks passed`); await b.close(); process.exit(res.every(Boolean) ? 0 : 1);
