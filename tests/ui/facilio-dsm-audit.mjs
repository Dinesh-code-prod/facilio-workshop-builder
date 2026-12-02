// Facilio design-system audit (2 Dec 2026, against docs/design/facilio-dsm-reference.md, read from the Facilio design-system source): opens the projects
// home, every team page of the first project and every page tab inside it, and the Admin pages, and records the computed look of each visible button,
// field, tag and table header. It prints each distinct look with how often and where it appears, then the looks outside the Facilio set
// (buttons 24/32/40 px high, plus 36 px for page buttons by the user's 2 Dec 2026 A00 decision, 8 px corners, 14/500, primary text #EDF5FF; fields 32 or 40 px, 8 px, #DBDBDB; tags 20 px, 4 px; table headers on #FAFAFA; Roboto). Read-only.
// Usage: node build.mjs; node tests/ui/devserver.mjs 4181; node tests/ui/facilio-dsm-audit.mjs [baseUrl] [--all] [--strict]
import { chromium } from 'playwright';
const BASE = process.argv.slice(2).find(a => !a.startsWith('--')) || 'http://localhost:4181', STRICT = process.argv.includes('--strict');
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge' }); const p = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
const settle = ms => p.waitForTimeout(ms || 800);

// runs in the page: one record per visible control, its kind, its look, and whether that look is in the Facilio set
function measure() {
  const vis = e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 8 && r.height > 8 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0 && !e.closest('[hidden], .paper, .brd-doc, .xls-table, svg, .auth, canvas'); };
  const near = (v, set, tol = 1) => set.some(s => Math.abs(v - s) <= tol);
  const hex = c => { const m = c.match(/[\d.]+/g); if (!m) return c; const [r, g, bl, a] = m.map(Number); if (a === 0) return 'none'; return '#' + [r, g, bl].map(x => Math.round(x).toString(16).padStart(2, '0')).join('').toUpperCase() + (a !== undefined && a < 1 ? '@' + a : ''); };
  const name = e => e.tagName.toLowerCase() + '.' + (typeof e.className === 'string' ? e.className.trim().split(/\s+/).slice(0, 3).join('.') : '') + ' "' + (e.textContent || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 24) + '"';
  const root = document.querySelector('.main, .adm-main, .projects-page') ? ':is(.main, .adm-main, .projects-page, .drawer, .dialog, [role="dialog"])' : 'body';
  const out = [];
  // tiles, menu rows and tool palettes: cards or menus in the Facilio set, not FButtons
  const TILES = '.fp-poster, .tg2-tile, .tg2-pg, .card, .ob-nav-i, .su-i, .mnu-i, .wb-rb, .wb-zb, .wb-zp, .rv-box, .cs-line, .bs-h, .brd-ban-h, [role="menuitem"]';
  const add = (kind, e, look, ok) => out.push({ kind, look, ok, name: name(e) });
  for (const e of document.querySelectorAll(`${root} :is(.btn, button, a.btn)`)) {
    if (!vis(e) || e.closest('.tabs, .mt-bar, [role="tablist"], .seg, .kb-seg, .cal-seg, .plan-tabs, .pj-view, .fb-segs, .ob-tabs, nav.sidebar, header.navbar, .tp-root, .rv-strip, .wb-canvas, .gantt, .pl-grid') || e.matches('[role="tab"], [role="switch"], .chip, [class*="chip"], [class*="pill"], .rv-n, .nav-back, .link, .lnk, ' + TILES)) continue;
    if (!e.classList.contains('btn') && !e.classList.contains('hm-btn') && e.getBoundingClientRect().height > 44) continue;   // a multi-line tile, not a button
    const cs = getComputedStyle(e), r = e.getBoundingClientRect(), h = Math.round(r.height), rad = Math.round(parseFloat(cs.borderTopLeftRadius));
    const type = e.classList.contains('primary') ? 'primary' : e.classList.contains('danger') ? 'danger' : e.classList.contains('ghost') ? 'tertiary' : e.classList.contains('icon') ? 'icon' : 'secondary';
    const ring = /(rgba?\([^)]*\)) 0px 0px 0px 1px inset/.exec(cs.boxShadow); const bd = ring ? hex(ring[1]) : parseFloat(cs.borderTopWidth) ? hex(cs.borderTopColor) : 'none';
    const bg = cs.backgroundImage !== 'none' ? 'gradient' : hex(cs.backgroundColor);
    const look = `${type} h${h} ${cs.fontSize}/${cs.fontWeight} r${rad} bg${bg} fg${hex(cs.color)} bd${bd}`;
    const fam = cs.fontFamily.split(',')[0].replace(/"/g, '').trim();
    const okBg = type === 'primary' ? bg === '#0024D6' : type === 'danger' ? bg === '#FFF2F2' : type === 'tertiary' || type === 'icon' ? (bg === 'none' || bg === '#FFFFFF') : (bg === '#FFFFFF' || bg === 'none');
    add('button', e, look + (fam !== 'Roboto' ? ' font:' + fam : ''), near(h, [24, 32, 36, 40]) && rad === 8 && okBg && (type === 'primary' ? hex(cs.color) === '#EDF5FF' : true) && fam === 'Roboto' && (type === 'icon' || +cs.fontWeight === 500));
  }
  for (const e of document.querySelectorAll(`${root} :is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):not([type=hidden]), select, textarea)`)) {
    if (!vis(e) || e.closest('header.navbar, nav.sidebar, .pl-grid, .xls, .wb-canvas, .gantt')) continue;
    const cs = getComputedStyle(e), h = Math.round(e.getBoundingClientRect().height), rad = Math.round(parseFloat(cs.borderTopLeftRadius));
    const look = `${e.tagName.toLowerCase()} h${e.tagName === 'TEXTAREA' ? 'auto' : h} ${cs.fontSize} r${rad} bd${hex(cs.borderTopColor)}`;
    add('field', e, look, (e.tagName === 'TEXTAREA' || near(h, [24, 32, 40])) && rad === 8 && hex(cs.borderTopColor) === '#DBDBDB');
  }
  for (const e of document.querySelectorAll(`${root} :is(.tag, .badge, span.pill, span.chip, .md-chip, span[class*="-pill"], span[class*="-tag"], span[class*="-badge"])`)) {
    if (!vis(e) || e.closest('header.navbar, nav.sidebar, table')) continue;
    const cs = getComputedStyle(e), h = Math.round(e.getBoundingClientRect().height), rad = Math.round(parseFloat(cs.borderTopLeftRadius));
    add('tag', e, `h${h} ${cs.fontSize}/${cs.fontWeight} r${rad}`, h <= 24 && rad === 4);
  }
  for (const e of document.querySelectorAll(`${root} table:not(.paper table):not(.xls-table) thead th`)) {
    if (!vis(e)) continue; const cs = getComputedStyle(e);
    add('th', e, `${cs.fontSize}/${cs.fontWeight} bg${hex(cs.backgroundColor)} fg${hex(cs.color)} pad${cs.paddingTop}/${cs.paddingLeft}`, hex(cs.backgroundColor) === '#FAFAFA');
  }
  return out;
}

const seen = new Map(); let pages = 0;
const take = async where => { pages++; for (const r of await p.evaluate(measure)) { const k = r.kind + ' | ' + r.look; const s = seen.get(k) || { ...r, n: 0, where: new Set() }; s.n++; s.where.add(where); seen.set(k, s); } };
const tabsOf = () => p.evaluate(() => [...document.querySelectorAll('.main .tabs:not(.brd-tabs) > :is(.tab, button, a)')].filter(e => e.offsetParent).map((e, i) => i));

await p.goto(BASE + '/?nointro'); await p.waitForSelector('[data-act]', { state: 'attached', timeout: 30000 }); await settle(1500);
if (await p.$('[data-act="runEnter"]')) { await p.click('[data-act="runEnter"]'); await settle(1500); }
await p.keyboard.press('Escape'); await take('home');
const pid = await p.evaluate(async () => ((await (await fetch('/api/fn/api/projects')).json()).projects || [])[0]?.id);
await p.goto(`${BASE}/?nointro#/p/${pid}/projdash`); await p.reload(); await p.waitForSelector('.main', { timeout: 30000 }); await settle(2000); await p.keyboard.press('Escape');
const views = await p.evaluate(() => { const V = window.FWBViews; return [...new Set(V.navFor().flatMap(g => g.items.map(i => i[0])))].filter(v => V[v]); });
for (const v of views) {
  await p.evaluate(v => { location.hash = location.hash.replace(/(#\/p\/[^/]+)\/.*/, '$1/' + v); }, v); await settle(); await p.keyboard.press('Escape'); await take(v);
  const tabs = await tabsOf();
  for (const i of tabs.slice(1, 8)) { await p.evaluate(i => [...document.querySelectorAll('.main .tabs:not(.brd-tabs) > :is(.tab, button, a)')].filter(e => e.offsetParent)[i]?.click(), i); await settle(600); await take(v + '#' + i); }
}
await p.goto(BASE + '/?nointro'); await settle(1500);
if (await p.$('[data-act="openAdmin"]')) {
  await p.click('[data-act="openAdmin"]'); await settle(2000);
  const n = await p.evaluate(() => document.querySelectorAll('.adm-nav .adm-ni').length);
  for (let i = 0; i < n; i++) { await p.evaluate(i => document.querySelectorAll('.adm-nav .adm-ni')[i].click(), i); await settle(900); await take('admin' + i); }
}
await b.close();

const list = [...seen.values()].sort((a, b) => a.kind.localeCompare(b.kind) || b.n - a.n);
const off = list.filter(s => !s.ok), where = s => [...s.where].slice(0, 5).join(',') + (s.where.size > 5 ? ' +' + (s.where.size - 5) : '');
console.log(`${pages} screens, ${list.length} distinct looks, ${off.length} outside the Facilio set`);
for (const kind of ['button', 'field', 'tag', 'th']) {
  const k = list.filter(s => s.kind === kind), bad = k.filter(s => !s.ok);
  console.log(`\n== ${kind}: ${k.reduce((a, s) => a + s.n, 0)} seen, ${bad.reduce((a, s) => a + s.n, 0)} off the set`);
  for (const s of (process.argv.includes('--all') ? k : bad).slice(0, 40)) console.log(String(s.n).padStart(5), (s.ok ? '  ' : '! ') + s.look.padEnd(78), where(s), '|', s.name);
}
if (errs.length) console.log('\npage errors:', [...new Set(errs)].slice(0, 5).join(' / '));
process.exitCode = STRICT && off.length ? 1 : 0;
