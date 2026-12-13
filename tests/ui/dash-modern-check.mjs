// The modern dashboards (9 Nov 2026) in a real browser: the team overview, the customer's preview of it, and the admin dashboard share one look (soft canvas, KPI tiles with an icon, donut legends with
// shares, a stacked-column chart and a gauge). Figures come from saved records only. Usage: node tests/ui/dash-modern-check.mjs [baseUrl]   (set PLAYWRIGHT_BROWSERS_PATH if the browser is not in the default place)
import { chromium } from 'playwright';
const BASE = process.argv[2] || 'http://localhost:4173';
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined }); const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message)); const res = []; const check = (n, ok, d) => { res.push(!!ok); console.log((ok ? 'ok   ' : 'FAIL ') + n + (d ? '  (' + d + ')' : '')); };
await p.goto(BASE + '/?nointro'); await p.waitForSelector('[data-act]', { state: 'attached' });
const pid = await p.evaluate(async () => (await (await fetch('/api/fn/api/demo-project')).json()).id);
await p.goto(BASE + `/?nointro#/p/${pid}/projdash`); await p.reload(); await p.waitForSelector('.dsh .dsh-stage', { state: 'attached', timeout: 20000 }); await p.waitForTimeout(1500);
// since 2 Dec 2026 the team Dashboard is one page (src/stagedash.js teamDash); since 13 Dec 2026 in Facilio widgets: the seven stages as a steps strip with the stage we are in tagged Now, four flat KPI cards (no icons), one stage panel
const team = await p.evaluate(() => { const g = s => document.querySelectorAll(s).length; return { now: g('.fst.now em'), sum: (document.querySelector('.fst-w > header > span') || {}).textContent || '', steps: g('.fst'), tiles: g('.dsh-kpis .sd-kpi'), icons: [...document.querySelectorAll('.dsh-kpis .sd-kpi .sd-ki')].filter(e => getComputedStyle(e).display !== 'none').length, panel: g('.dsh-stage'), track: g('.dsh-stage .dsh-track') + g('.dsh-stage .sd-none'), tabs: g('.sd-tabs') + g('details.ca-more'), overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 2 }; });
check('seven steps; the stage we are in is tagged Now, and the header says so', team.steps === 7 && team.now === 1 && /now in stage \d, /.test(team.sum), team.steps + ' ' + team.now + ' ' + team.sum);
check('four flat KPI cards with no icon', team.tiles === 4 && team.icons === 0, team.tiles + ' tiles, ' + team.icons + ' icons');
check('one stage panel with its plan dates against today, and no tabs or fold', team.panel === 1 && team.track >= 1 && team.tabs === 0, JSON.stringify(team));
await p.click('.fst button[data-i="0"]'); await p.waitForTimeout(600); const picked = await p.evaluate(() => [document.querySelector('.fst.sel button') && document.querySelector('.fst.sel button').getAttribute('data-i'), (document.querySelector('.dsh-stage h2') || {}).textContent]);
check('picking a step shows that stage below', picked[0] === '0' && picked[1] === 'Contract & plan', picked.join(' · '));
check('no sideways scrolling', !team.overflow);
// the customer sees the same look without the internal work chart
await p.locator('[data-act]').filter({ hasText: /Preview as customer/ }).first().click().catch(() => { }); await p.waitForTimeout(2500); await p.evaluate(() => window.FWBViews.go('projdash')); await p.waitForSelector('.mdb', { timeout: 15000 }).catch(() => { }); await p.addStyleTag({ content: '*{animation:none !important}' }); await p.waitForTimeout(600);
const cust = await p.evaluate(() => ({ mdb: document.querySelectorAll('.mdb').length, icons: document.querySelectorAll('.mdb .sd-ki svg').length, widgets: [...document.querySelectorAll('.mdb .sd-w h3')].map(h => h.textContent) }));
check('the customer\'s overview uses the same look without the internal timeline, activity and workload', cust.mdb >= 1 && cust.icons >= 3 && !cust.widgets.includes('Activity') && !cust.widgets.includes('Plan timeline') && !cust.widgets.includes('Workload') && cust.widgets.includes('Test pass rate') && cust.widgets.includes('Plan vs actual'), cust.widgets.slice(0, 4).join(' | '));
await p.goto(BASE + '/?nointro'); await p.waitForSelector('[data-act]', { state: 'attached' }); await p.waitForTimeout(2500);
await p.click('[data-act="runEnter"]').catch(() => { }); await p.waitForTimeout(3500); await p.locator('[data-act]').filter({ hasText: /^Admin$/ }).first().click().catch(() => { }); await p.waitForTimeout(3500); await p.addStyleTag({ content: '*{animation:none !important;transition:none !important}' });
const adm = await p.evaluate(() => { const a = document.querySelector('.adx'); return { has: !!a, canvas: a && getComputedStyle(a).backgroundColor, kpis: document.querySelectorAll('.adx .sd-kpi').length, stats: document.querySelectorAll('.adx .adx-stat').length, cards: [...document.querySelectorAll('.adx .adx-c')].filter(c => getComputedStyle(c).backgroundColor === 'rgb(255, 255, 255)').length }; });
// Admin, calmer (24 Nov 2026, commit eae47e6, src/masterds.css): one level of boxes, so no grey panel around it; the figures are a compact strip, the widgets stay white cards
check('the admin dashboard has one level of boxes: no grey panel, a strip of figures, white widget cards', adm.has && /^(rgba\(0, 0, 0, 0\)|transparent)$/.test(adm.canvas || '') && adm.stats >= 3 && adm.cards >= 2, JSON.stringify(adm));
check('no page errors', errs.length === 0, errs.slice(0, 2).join(' | '));
console.log(res.filter(Boolean).length + '/' + res.length + ' checks passed'); await b.close(); process.exit(res.every(Boolean) ? 0 : 1);
