// Guides cannot drift from the menu (13 Dec 2026, docs/plans/delivery-studio-guide-modernization-plan-2026-12-13.md): every page the Team Guide, Guide me and the
// Team Guide film name must be a page of the current menu (NAV in src/shell.js) or a route the app sends to one, every menu page has a tooltip (Guide me reads it),
// every menu group has a Guide me text, and the film names each page as the menu does. Reads the source files only; the screens are checked by
// tests/ui/master-ds-check.mjs and the guide walk in docs/reports/delivery-studio-guide-test-results-2026-12-13.md.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('  ok  ' + name); };

const shell = read('src/shell.js'), help = read('src/teamhelp.js'), coach = read('src/coach.js'), film = read('public/films/team-guide.js');
const navSrc = shell.slice(shell.indexOf('const NAV = ['), shell.indexOf('V.NAV_ALIAS'));
const groups = [...navSrc.matchAll(/\{ g: '([^']+)'.*?items: \[(.*?)\] \}/g)].map(m => ({ g: m[1], items: [...m[2].matchAll(/\['([a-z_]+)', '([^']+)'\]/g)].map(x => [x[1], x[2]]) }));
const pages = new Map(groups.flatMap(g => g.items));
globalThis.FWBViews = {}; await import('../src/features.js'); const off = id => globalThis.FWBViews.featureHidden(id);
// old ids the app still routes to a menu page (src/introhub.js, src/overviewhub.js, src/shell.js go())
const ROUTED = ['timeline', 'kickoff', 'plan', 'rsplan', 'planner', 'schedule'];
const known = id => pages.has(id) || ROUTED.includes(id);

t('the menu was read (at least 15 groups and 40 pages)', () => { assert.ok(groups.length >= 15, groups.length); assert.ok(pages.size >= 40, pages.size); });

t('every Team Guide stage step opens a page of the menu (or a switched-off one the guide leaves out)', () => {
  const phases = help.slice(help.indexOf('const PHASES = ['), help.indexOf('// The onboarding roadmap'));
  const steps = [...phases.matchAll(/^\s{6}\['([a-z_]+)', '([^']+)', '(?:[^'\\]|\\.)*'(?:, '([^']*)')?(?:, '([a-z_]+)')?\]/gm)];
  assert.ok(steps.length >= 20, 'steps read: ' + steps.length);
  for (const s of steps) { assert.ok(pages.has(s[1]) || off(s[1]), 'not a menu page: ' + s[1] + ' (' + s[2] + ')'); if (s[4]) assert.ok(known(s[4]), 'Open goes nowhere: ' + s[4]); }
});

t('every page the Team Guide opens by name (data-view, run-the-project tiles, roadmap steps) is in the menu or routed to it', () => {
  const ids = new Set([...help.matchAll(/data-view="([a-z_]+)"/g)].map(m => m[1]));
  const run = help.slice(help.indexOf('const RUN = ['), help.indexOf('const WITH_OFF'));
  [...run.matchAll(/\['([a-z_]+)', '/g)].forEach(m => ids.add(m[1]));
  const road = help.slice(help.indexOf('const ROADMAP = ['), help.indexOf('const RUN = ['));
  [...road.matchAll(/', '([a-z_]+)', '[^']*'\]/g)].forEach(m => ids.add(m[1]));
  for (const id of ids) assert.ok(known(id) || off(id), 'the Team Guide names a page that is not in the menu: ' + id);
});

t('every menu page has a tooltip, so Guide me never says "A page of this stage."', () => {
  const hint = JSON.parse(shell.match(/const NAV_HINT = (\{.*?\});/)[1]);
  for (const id of pages.keys()) assert.ok(hint[id], 'no NAV_HINT for ' + id);
});

t('every menu group without a stage number has a Guide me text', () => {
  const grp = coach.slice(coach.indexOf('const GROUP = {'), coach.indexOf('const CUST_HINT'));
  for (const g of groups) if (!/^\d\./.test(g.g) && g.items.some(([id]) => !off(id))) assert.ok(grp.includes("'" + g.g + "':"), 'Guide me has no text for the group ' + g.g);
});

t('the Team Guide film names each page as the menu does, and has no clip for a page that left the menu', () => {
  const block = film.slice(film.indexOf('const GROUPS = ['), film.indexOf('];', film.indexOf('const GROUPS = [')));
  const named = [...block.matchAll(/\['([a-z_]+)', '([^']+)', '/g)].filter(m => !m[1].includes('_') || pages.has(m[1]));
  assert.ok(named.length >= 30, 'film pages read: ' + named.length);
  for (const [, id, label] of named) { assert.ok(pages.has(id), 'film clip for a page not in the menu: ' + id); assert.equal(label, pages.get(id), 'film label for ' + id); }
});

t('no guide still sends people to the Jira webhook or Otto Jira nudges (parked, 2 Dec 2026)', () => {
  for (const [f, s] of [['src/teamhelp.js', help], ['public/films/team-guide.js', film]]) assert.ok(!/webhook|Jira issue is assigned to you|Your Jira issues/i.test(s), f + ' still describes the parked Jira nudges');
});

console.log(`guide routes: ${n} checks passed`);
