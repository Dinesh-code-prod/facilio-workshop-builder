// Facilio parity audit (user, 30 Nov 2026: "follow Facilio ... check once again"): opens every menu page and every tab on it (staff, Text menu, 1440 px)
// and lists what breaks the live-Facilio rules in CLAUDE.md: buttons in list rows, page buttons not 32 px, cards not 8 px or with a shadow, card titles
// not 14/500, the old dot-and-word status, a breadcrumb or Back on a menu page, the Claude helper banner off the dashboard, big rounded boxes.
// Usage: node tests/ui/facilio-parity-audit.mjs [base url] [out file]   (reads only; it never saves anything)
import { chromium } from 'playwright'; import fs from 'node:fs';
const BASE = process.argv[2] || 'http://localhost:4231', OUT = process.argv[3] || 'tests/ui/out/facilio-parity.json';
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge' });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); const settle = ms => p.waitForTimeout(ms);
await p.goto(BASE + '/?nointro'); await settle(2200); if (await p.$('[data-act="runEnter"]')) { await p.click('[data-act="runEnter"]'); await settle(1500); }
const pid = process.env.CHECK_PID || await p.evaluate(async () => ((await (await fetch('/api/fn/api/projects')).json()).projects || [])[0].id);
await p.goto(BASE + '/?nointro#/p/' + pid + '/projdash'); await settle(2500);
const before = await p.evaluate(() => FWBViews.navPref('staff')); await p.evaluate(() => FWBViews.setNavPref('side', 'staff')); await settle(1000);

// runs in the page: one line per finding, "rule: where"
function audit() {
  const vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 2 && r.height > 2 && c.visibility !== 'hidden' && c.display !== 'none'; };
  const nm = e => e.tagName.toLowerCase() + '.' + String(e.className || '').trim().split(/\s+/).slice(0, 2).join('.') + ' "' + (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24) + '"';
  const out = []; const add = (rule, e) => out.push(rule + ': ' + nm(e));
  const M = document.querySelector('.main'); if (!M) return out;
  // list tables (not the review tables, which keep quiet row actions): no buttons in rows
  M.querySelectorAll('.tbl-wrap table tbody tr').forEach(tr => { if (tr.closest('.rv-table')) return; const bt = [...tr.querySelectorAll('button.btn, a.btn')].filter(vis); if (bt.length) add('row buttons (' + bt.length + ')', tr.closest('.tbl-wrap')); });
  // page buttons 32 px (24 for .sm); not inside tables, menus or the film player
  M.querySelectorAll('.btn:not(.icon):not(.link):not(.rc-back):not(.tg2-tile)').forEach(e => { if (!vis(e) || e.closest('table, .rv-menu-p, .fp, .tg2, .gx, .wb')) return; const h = Math.round(e.getBoundingClientRect().height), want = e.classList.contains('sm') ? 24 : 32; if (Math.abs(h - want) > 2 && h < 60) add('button ' + h + 'px not ' + want, e); });
  M.querySelectorAll('.card').forEach(e => { if (!vis(e)) return; const c = getComputedStyle(e); if (c.borderTopLeftRadius !== '8px') add('card corners ' + c.borderTopLeftRadius, e); if (c.boxShadow !== 'none') add('card shadow', e); });
  M.querySelectorAll('.card > .card-h > :is(h2, h3, b, strong)').forEach(e => { if (!vis(e)) return; const c = getComputedStyle(e); if (!/^1[45](\.\d+)?px$/.test(c.fontSize) || c.fontWeight !== '500') add('card title ' + c.fontSize + '/' + c.fontWeight, e); });
  M.querySelectorAll('table .tag, .rv-st').forEach(e => { if (vis(e) && getComputedStyle(e).backgroundColor === 'rgba(0, 0, 0, 0)') add('old dot-and-word status', e); });
  M.querySelectorAll(':scope > .crumb, .page > .nav-back').forEach(e => { if (vis(e)) add('breadcrumb or Back on a menu page', e); });
  if (!/projdash|overview/.test(location.hash)) M.querySelectorAll('.hp-banner').forEach(e => { if (vis(e)) add('Claude helper banner off the dashboard', e); });
  // boxes with 12 px or rounder corners and a fill or border (Facilio: 8 px panels, 4 px chips); KPI tiles, avatars and film posters keep theirs
  M.querySelectorAll('.page *').forEach(e => { if (e.closest('.kpi, .dw-card, .fp, .tg2, .film, svg, .av, .avatar, iframe') || !vis(e)) return; const c = getComputedStyle(e); const r = parseFloat(c.borderTopLeftRadius); if (r >= 12 && r < 100 && (c.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(c.borderTopWidth) > 0) && e.getBoundingClientRect().width > 60) add('rounded box ' + r + 'px', e); });
  return out;
}

const pages = await p.evaluate(() => [...new Map(FWBViews.navFor().flatMap(g => g.items.map(i => [i[0], i[1]]))).entries()].filter(([v]) => FWBViews[v]));
const found = {}; const note = (where, list) => { for (const f of list) { const rule = f.split(':')[0].replace(/\(\d+\)|\d+(\.\d+)?px/g, '').trim(); (found[rule] = found[rule] || {})[where] = (found[rule][where] || []).concat(f); } };
for (const [v, label] of pages) {
  await p.evaluate(v => FWBViews.go(v), v); await settle(1100); note(label, await p.evaluate(audit));
  const tabs = await p.evaluate(() => [...document.querySelectorAll('.main .page > .tabs .tab, .main .page-body > .tabs .tab')].map(t => t.textContent.trim()).filter(Boolean));
  for (let i = 1; i < tabs.length && i < 12; i++) { const ok = await p.evaluate(i => { const t = [...document.querySelectorAll('.main .page > .tabs .tab, .main .page-body > .tabs .tab')][i]; if (!t) return false; t.click(); return true; }, i); if (!ok) break; await settle(900); note(label + ' › ' + tabs[i], await p.evaluate(audit)); }
}
await p.evaluate(v => FWBViews.setNavPref(v, 'staff'), before); await b.close();
fs.mkdirSync(OUT.replace(/[\\/][^\\/]+$/, ''), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(found, null, 1));
for (const [rule, where] of Object.entries(found).sort((a, b) => Object.keys(b[1]).length - Object.keys(a[1]).length)) { const ws = Object.entries(where); console.log(`\n${rule}: ${ws.length} page(s)`); for (const [w, l] of ws.slice(0, 12)) console.log(`  ${w}: ${[...new Set(l)].slice(0, 3).join(' | ').slice(0, 220)}`); }
console.log('\n' + pages.length + ' menu pages checked; details in ' + OUT);
