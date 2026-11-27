// On this PC run with the Edge channel: PW_CHANNEL=msedge node tests/ui/project-guide-check.mjs
// Project Settings > Keeping the project was removed from Settings on 9 Nov 2026 (commit 53c9ab5: three tabs, Project details, People & access, History).
// What is left to protect: a saved or linked tab name "keep" still opens Project details (TAB_OF in src/settings.js), with no Keeping the project tab and no errors.
import { chromium } from 'playwright';
const BASE = process.argv[2] || 'http://localhost:4173'; const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined }); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] }); const p = await ctx.newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message)); const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'ok   ' : 'FAIL ') + n + (d ? '  (' + d + ')' : '')); };
await p.goto(BASE + '/?nointro'); await p.waitForSelector('[data-act]');
const pid = await p.evaluate(async () => (await (await fetch('/api/fn/api/projects', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Guide', customer: 'G' }) })).json()).project.id);
await p.goto(BASE + `/?nointro#/p/${pid}/settings`); await p.reload(); await p.waitForSelector('main.main', { state: 'attached' }); await p.waitForTimeout(1500);
await p.evaluate(() => { window.FWB.S.ui.setTab = 'keep'; window.FWBViews.render(); }); await p.waitForTimeout(500);
check('the old tab name keep opens Project details', await p.evaluate(() => /Project details/.test((document.querySelector('.tab.active') || {}).textContent || '') && !!document.querySelector('.st-sec')));
check('Settings has no Keeping the project tab', (await p.locator('button.tab', { hasText: 'Keeping the project' }).count()) === 0, (await p.locator('button.tab').allTextContents()).join(' | '));
check('no page errors', !errs.length, errs.slice(0, 2).join(' | ')); console.log(`${res.filter(Boolean).length}/${res.length} checks passed`); await b.close();
