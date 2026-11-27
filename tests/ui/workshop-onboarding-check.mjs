// Data Onboarding is the first entry of Requirement sessions; the sheet opened in its own tab is the whole page.
// Usage: PW_CHANNEL=msedge node tests/ui/workshop-onboarding-check.mjs [baseUrl]
import { chromium } from 'playwright';
const BASE = process.argv[2] || 'http://localhost:4173'; const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'ok   ' : 'FAIL ') + n + (d ? '  (' + d + ')' : '')); };
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined }); const ctx = await b.newContext({ viewport: { width: 1500, height: 950 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(BASE + '/?nointro'); await p.waitForSelector('[data-act]', { state: 'attached' });
const id = await p.evaluate(async () => (await (await fetch('/api/fn/api/demo-project', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).json()).id);
// menu: since 25 Nov 2026 Data onboarding is the first entry of Requirement sessions (src/shell.js), and Transcripts carries Requirements register and Use cases as tabs (src/workshubs.js)
await p.goto(`${BASE}/?nointro#/p/${id}/rstrans`); await p.reload(); await p.waitForSelector('.hub-tabs', { timeout: 30000 });
const menu = await p.evaluate(() => ({ views: [...document.querySelectorAll('[data-act="nav"][data-view]')].map(e => e.getAttribute('data-view')).filter(v => ['onboarding', 'workshop', 'rstrans'].includes(v)), nav: [...document.querySelectorAll('#projNav [data-act="nav"]')].map(e => e.textContent.trim().replace(/\s+/g, ' ')), tabs: [...document.querySelectorAll('.hub-tabs .tab')].map(e => e.textContent.trim().replace(/\s*\d+$/, '')) }));
check('Requirement sessions starts with Data onboarding, and Transcripts carries the register and Use cases', menu.views.slice(0, 3).join() === 'onboarding,workshop,rstrans' && menu.tabs.includes('Requirements register') && menu.tabs.includes('Use cases'), menu.views.join() + ' / ' + menu.tabs.join(' | '));
check('Data Onboarding is no longer its own entry in Solution Design', !menu.nav.some(x => /^Data Onboarding$/.test(x)), menu.nav.filter(x => /onboarding/i.test(x)).join(' | '));
await p.evaluate(() => document.querySelector('[data-act="nav"][data-view="onboarding"]').click()); await p.waitForTimeout(1500);
check('the Data onboarding tab shows the onboarding page', await p.evaluate(() => /Data Onboarding/.test(document.querySelector('.main').innerText) && !!document.querySelector('.ob-tabs')));
// the sheet in its own tab
const q = await ctx.newPage(); q.on('pageerror', e => errs.push(e.message));
await q.goto(`${BASE}/?focus=excel&nointro#/p/${id}/onboarding`); await q.waitForSelector('#onbFrame', { timeout: 30000 }); await q.waitForTimeout(1500);
const full = await q.evaluate(() => { const f = document.getElementById('onbFrame').getBoundingClientRect(); return { nav: !!document.querySelector('.navbar, header.nav, .crumb, .phase-strip, .sidebar'), top: Math.round(f.top), h: Math.round(f.height), vh: innerHeight, w: Math.round(f.width), vw: innerWidth, text: document.getElementById('app') ? document.getElementById('app').innerText.slice(0, 60) : '' }; });
check('the sheet in its own tab has no header, breadcrumb or menu around it', !full.nav, JSON.stringify(full));
check('and fills the whole window', full.top <= 1 && full.h >= full.vh - 2 && full.w >= full.vw - 2, JSON.stringify(full));
// the Bring your project in drop boxes (#/transition) were removed with their page (archive/hidden-tabs/README.md), so they are no longer checked here
check('no page errors', errs.length === 0, errs.slice(0, 2).join(' | '));
await b.close(); const ok = res.filter(Boolean).length; console.log(`${ok}/${res.length} checks passed`); process.exit(ok === res.length ? 0 : 1);
