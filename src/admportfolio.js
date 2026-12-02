/* Admin > Portfolio: the leadership view of every project (docs/plans/ADMIN-LEADERSHIP-VIEW-PLAN-2026-12-02.md).
   Overview answers: are we on time against the baseline and whose delay was it, where must I step in, where is each project, what goes live soon,
   which sign-offs wait, and the billing due. Projects is the one table of every project. Every figure comes from GET /api/admin/command
   (work/server/_portfolio.mjs: assess, scheduleOf, signoffsOf); nothing is estimated, and a figure with no records behind it says so. */
(function (root) {
  'use strict';
  const F = root.FWB; const { esc } = F; const V = root.FWBViews; const ACT = V.ACT;
  const ROADMAP = ['Not started', 'Contract & plan', 'Requirement sessions', 'Solution design', 'BRD & sign-off', 'UAT & FTR', 'Training guides', 'Go-live & handover'];
  const TONE = { blocked: 'bad', overdue: 'bad', at_risk: 'warn', on_track: 'ok', completed: 'info' };
  const RANK = { blocked: 0, overdue: 1, at_risk: 2, insufficient: 3, on_track: 4 };
  const SEV = { critical: 0, high: 1, medium: 2 };
  const day = d => (d ? new Date(d + 'T00:00:00Z').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '');
  const until = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
  const money = (n, cur) => (cur ? cur + ' ' : '') + (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(Math.round(n)));
  const drill = (p, inner) => `<button type="button" class="ax-link" data-act="cmdDrill" data-p="${esc(p.id)}" data-v="overview" data-x="{}">${inner}</button>`;
  const panel = (title, sub, body, cls) => `<section class="ax-panel ${cls || ''}"><header><h2>${esc(title)}</h2>${sub ? `<span>${sub}</span>` : ''}</header>${body}</section>`;
  const none = t => `<p class="ax-none">${esc(t)}</p>`;
  const active = C => (C.projects || []).filter(p => p.manual === 'active');
  const waitOf = p => (p.signoffs || []).reduce((m, s) => Math.max(m, s.days), -1);

  // ---------- Overview ----------
  function overview(X) {
    const C = V.cmd && V.cmd.get(); if (!C) return V.ui ? V.ui.loading(3) : '<p class="ax-none">Loading…</p>';
    const ps = active(C), today = C.today, h = k => ps.filter(p => p.health === k).length;
    const in30 = d => d && d >= today && until(today, d) <= 30, in90 = d => d && d >= today && until(today, d) <= 90;
    const goLive30 = ps.filter(p => in30(p.metrics.goLive)).length, waiting = ps.filter(p => (p.signoffs || []).length).length;
    const strip = V.countStrip([
      { key: 'all', n: ps.length, label: 'active' }, { key: 'on_track', n: h('on_track'), label: 'on track' }, { key: 'at_risk', n: h('at_risk'), label: 'at risk', tone: h('at_risk') ? 'warn' : '' },
      { key: 'overdue', n: h('overdue'), label: 'overdue', tone: h('overdue') ? 'bad' : '' }, { key: 'blocked', n: h('blocked'), label: 'blocked', tone: h('blocked') ? 'bad' : '' },
      { key: 'insufficient', n: h('insufficient'), label: 'without a dated plan' }, { key: 'golive30', n: goLive30, label: 'go-live in 30 days' }, { key: 'signoffs', n: waiting, label: 'waiting on a sign-off' }], 'axGo');
    // schedule against the baseline
    const based = ps.filter(p => p.schedule && p.schedule.slip !== null), slipping = based.filter(p => p.schedule.slip > 0);
    const avg = slipping.length ? Math.round(slipping.reduce((a, p) => a + p.schedule.slip, 0) / slipping.length) : 0;
    const moved = {}; ps.forEach(p => Object.entries((p.schedule && p.schedule.moved) || {}).forEach(([k, v]) => { moved[k] = (moved[k] || 0) + v; }));
    const why = Object.entries(moved).sort((a, b) => b[1] - a[1]);
    const so = ps.flatMap(p => (p.signoffs || []).map(s => Object.assign({ p }, s))).sort((a, b) => b.days - a.days), so7 = so.filter(s => s.days > 7);
    // billing due in 60 days, per currency (Admin and the platform owner only)
    const cur = {}; ps.forEach(p => { const m = p.metrics.money; if (m && m.next60) cur[m.currency || ''] = (cur[m.currency || ''] || 0) + m.next60; });
    const curs = Object.entries(cur), withFees = ps.filter(p => p.metrics.money).length;
    const tile = (label, value, sub, tone) => `<div class="ax-kpi"><span class="ax-kl">${esc(label)}</span><b class="${tone || ''}">${value}</b><span class="ax-ks">${sub}</span></div>`;
    const tiles = `<div class="ax-kpis">
      ${tile('Slipping against the baseline', slipping.length, based.length ? `of ${based.length} with a baseline` + (ps.length > based.length ? ` · ${ps.length - based.length} have none` : '') : 'No project has a baseline yet', slipping.length ? 'warn' : '')}
      ${tile('Average slip', slipping.length ? avg + ' days' : '—', why.length ? esc(why.slice(0, 2).map(([k, v]) => k + ' ' + v + ' d').join(' · ')) + ' (90 days)' : 'No plan moved later in 90 days')}
      ${tile('Sign-offs waiting over 7 days', so7.length, so.length ? `${so.length} waiting · longest ${so[0].days} days` : 'None waiting', so7.length ? 'warn' : '')}
      ${X.can('admin') ? tile('Billing due in 60 days', curs.length === 1 ? esc(money(curs[0][1], curs[0][0])) : curs.length ? curs.length + ' currencies' : '—', curs.length > 1 ? esc(curs.map(([c, v]) => money(v, c)).join(' · ')) : withFees ? `from ${withFees} project${withFees === 1 ? '' : 's'} with contract fees` : 'No contract fees entered') : ''}
    </div>`;
    // needs attention first: the worst signal of each project, worst projects first
    const byP = {}; (C.signals || []).filter(g => g.sev === 'critical' || g.sev === 'high').forEach(g => { const k = g.project; if (!byP[k] || SEV[g.sev] < SEV[byP[k].sev]) byP[k] = g; });
    const att = ps.filter(p => byP[p.id] || ['blocked', 'overdue'].includes(p.health)).sort((a, b) => (SEV[(byP[a.id] || {}).sev] ?? 3) - (SEV[(byP[b.id] || {}).sev] ?? 3) || (RANK[a.health] ?? 5) - (RANK[b.health] ?? 5)).slice(0, 8);
    const attT = att.length ? `<div class="tbl-wrap"><table class="tbl rv-table"><thead><tr><th>Project</th><th>What needs attention</th><th>Owner</th><th>Health</th></tr></thead><tbody>${att.map(p => { const g = byP[p.id]; return `<tr><td>${drill(p, `<b>${esc(p.name)}</b>`)}<div class="ax-sub">${esc(p.customer || '')}</div></td><td>${esc(g ? g.title : (p.why || [])[0] || '')}</td><td>${esc((g && g.owner) || (p.owners || [])[0] || '—')}</td><td>${V.rvSt(TONE[p.health], X.HEALTH[p.health] ? X.HEALTH[p.health][0] : p.health)}</td></tr>`; }).join('')}</tbody></table></div>` : none('Nothing critical or high across the active projects.');
    // projects by stage of the menu
    const st = ROADMAP.map((l, i) => ({ l, n: ps.filter(p => (p.metrics.roadmapStage || 0) === i).length, i })); const mx = Math.max(1, ...st.map(x => x.n));
    const stages = `<ul class="ax-bars">${st.map(x => `<li><button type="button" data-act="axStage" data-v="${x.i}"><span>${esc(x.l)}</span><i><u style="width:${x.n ? Math.max(3, Math.round(x.n / mx * 100)) : 0}%"></u></i><b>${x.n}</b></button></li>`).join('')}</ul>`;
    // the next 90 days: go-lives, the next plan milestone, planned ends
    const ev = []; ps.forEach(p => { const m = p.metrics; if (in90(m.goLive)) ev.push({ d: m.goLive, p, what: 'Go-live' }); if (m.nextMilestone && in90(m.nextMilestone.date) && m.nextMilestone.date !== m.goLive) ev.push({ d: m.nextMilestone.date, p, what: m.nextMilestone.title }); if (!m.goLive && in90(m.endDate)) ev.push({ d: m.endDate, p, what: 'Planned end' }); });
    ev.sort((a, b) => a.d.localeCompare(b.d));
    const next = ev.length ? `<div class="tbl-wrap"><table class="tbl rv-table"><thead><tr><th>Date</th><th>Project</th><th>What</th><th>Health</th></tr></thead><tbody>${ev.slice(0, 10).map(e => `<tr><td class="ax-nw">${esc(day(e.d))}<div class="ax-sub">in ${until(today, e.d)} days</div></td><td>${drill(e.p, esc(e.p.name))}</td><td>${esc(e.what)}</td><td>${V.rvSt(TONE[e.p.health], X.HEALTH[e.p.health] ? X.HEALTH[e.p.health][0] : e.p.health)}</td></tr>`).join('')}</tbody></table></div>${ev.length > 10 ? `<p class="ax-more">${ev.length - 10} more in the Projects table</p>` : ''}` : none('No go-live or milestone dated in the next 90 days.');
    const wmx = Math.max(1, ...why.map(x => x[1]));
    const whyH = why.length ? `<ul class="ax-bars">${why.map(([k, v]) => `<li><div><span>${esc(k)}</span><i><u style="width:${Math.max(3, Math.round(v / wmx * 100))}%"></u></i><b>${v} d</b></div></li>`).join('')}</ul>` : none('No plan date moved later in the last 90 days.');
    return `${strip}${tiles}
      <div class="ax-grid">${panel('Needs attention first', att.length + ' project' + (att.length === 1 ? '' : 's'), attT, 'wide')}${panel('Projects by stage', ps.length + ' active', stages)}</div>
      <div class="ax-grid">${panel('Next 90 days', 'Go-lives, milestones and planned ends', next, 'wide')}${panel('Why plans moved', 'Days added to end dates, last 90 days', whyH)}</div>
      <p class="ax-foot">Health and every figure are worked out from the project records by fixed rules (${esc(C.today)}). Slip compares the plan's last end date with its baseline; a project without a baseline is not counted.</p>`;
  }

  // ---------- Projects: one table of every project ----------
  const PF = { health: 'all', stage: 'all', owner: 'all', q: '' };
  function rows(X) {
    const C = V.cmd && V.cmd.get(); if (!C) return null; const today = C.today, q = PF.q.trim().toLowerCase();
    const arch = (X.A.data.projects || []).filter(p => p.archived).map(p => ({ id: p.id, name: p.name, customer: p.customer, archived: true, owners: [X.ownerName(p.owners)], health: 'archived', metrics: { roadmapStage: 0, lastActivity: p.lastActivity }, schedule: null, signoffs: [] }));
    let list = PF.health === 'archived' ? arch : (C.projects || []).filter(p => p.manual === 'active' || PF.health === p.health);
    const f = PF.health; if (f === 'attention') list = list.filter(p => (RANK[p.health] ?? 5) <= 2); else if (f === 'golive30') list = list.filter(p => p.metrics.goLive && p.metrics.goLive >= today && until(today, p.metrics.goLive) <= 30);
    else if (f === 'signoffs') list = list.filter(p => (p.signoffs || []).length); else if (f !== 'all' && f !== 'archived') list = list.filter(p => p.health === f);
    if (PF.stage !== 'all') list = list.filter(p => String(p.metrics.roadmapStage || 0) === PF.stage);
    if (PF.owner !== 'all') list = list.filter(p => (p.owners || []).includes(PF.owner));
    if (q) list = list.filter(p => (p.name + ' ' + (p.customer || '') + ' ' + (p.owners || []).join(' ')).toLowerCase().includes(q));
    return list.sort((a, b) => (RANK[a.health] ?? 5) - (RANK[b.health] ?? 5) || String(a.metrics.target || '9').localeCompare(String(b.metrics.target || '9')) || a.name.localeCompare(b.name));
  }
  const slipTxt = p => (!p.schedule || p.schedule.slip === null ? { t: 'No baseline', c: 'ax-sub' } : p.schedule.slip > 0 ? { t: '+' + p.schedule.slip + ' d', c: 'ax-late' } : p.schedule.slip < 0 ? { t: p.schedule.slip + ' d', c: '' } : { t: 'On baseline', c: '' });
  function projects(X) {
    const C = V.cmd && V.cmd.get(); if (!C) return V.ui ? V.ui.loading(3) : '<p class="ax-none">Loading…</p>';
    const list = rows(X), HL = X.HEALTH, opt = (v, l, cur) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(l)}</option>`;
    const owners = [...new Set(active(C).flatMap(p => p.owners || []))].sort();
    const bar = `<div class="rv-toolbar"><input type="search" id="axQ" placeholder="Search project, customer or owner" value="${esc(PF.q)}" aria-label="Search projects">
      <select data-change="axPF" data-k="health" aria-label="Health">${[['all', 'Every health'], ['attention', 'Needs attention'], ['blocked', HL.blocked[0]], ['overdue', HL.overdue[0]], ['at_risk', HL.at_risk[0]], ['on_track', HL.on_track[0]], ['insufficient', HL.insufficient[0]], ['golive30', 'Go-live in 30 days'], ['signoffs', 'Waiting on a sign-off'], ['on_hold', HL.on_hold[0]], ['completed', HL.completed[0]], ['cancelled', HL.cancelled[0]], ['archived', 'Archived']].map(([k, l]) => opt(k, l, PF.health)).join('')}</select>
      <select data-change="axPF" data-k="stage" aria-label="Stage">${opt('all', 'Every stage', PF.stage)}${ROADMAP.map((l, i) => opt(i, l, PF.stage)).join('')}</select>
      <select data-change="axPF" data-k="owner" aria-label="Owner">${opt('all', 'Every owner', PF.owner)}${owners.map(o => opt(o, o, PF.owner)).join('')}</select>
      <span class="rv-sp"></span><button class="btn" data-act="axCsv">Export CSV</button></div>`;
    const body = list.length ? `<div class="tbl-wrap"><table class="tbl rv-table ax-ptable"><thead><tr><th>Project</th><th>Owner</th><th>Stage</th><th>Health</th><th>Go-live or end</th><th>Slip</th><th>Next milestone</th><th>Sign-off waiting</th><th>Last activity</th></tr></thead><tbody>${list.map(p => {
      const m = p.metrics, s = slipTxt(p), w = waitOf(p), hl = HL[p.health] ? HL[p.health][0] : p.health;
      return `<tr class="click" data-act="admDetail" data-id="${esc(p.id)}" tabindex="0"><td><b>${esc(p.name)}</b><div class="ax-sub">${esc(p.customer || '')}</div></td><td>${esc((p.owners || []).join(', ') || '—')}</td><td>${esc(ROADMAP[m.roadmapStage || 0])}</td><td>${V.rvSt(TONE[p.health], hl)}</td><td class="ax-nw">${m.target ? esc(day(m.target)) : '<span class="ax-sub">Not dated</span>'}</td><td class="ax-nw ${s.c}">${esc(s.t)}</td><td>${m.nextMilestone ? esc(m.nextMilestone.title) + `<div class="ax-sub">${esc(day(m.nextMilestone.date))}</div>` : '<span class="ax-sub">—</span>'}</td><td class="ax-nw">${w >= 0 ? `<span class="${w > 7 ? 'ax-late' : ''}">${p.signoffs.length} · ${w} d</span>` : '<span class="ax-sub">—</span>'}</td><td class="ax-nw">${esc(X.ago(m.lastActivity))}</td></tr>`; }).join('')}</tbody></table></div>` : `<div class="rv-empty">No project matches these filters.</div>`;
    return bar + `<p class="rv-note">${list.length} project${list.length === 1 ? '' : 's'}${PF.health === 'archived' ? ' archived. Open one to restore it, or, as the platform owner, delete it for good.' : '. Click a project for its details, members, archive and clone.'}</p>` + body;
  }
  function csv(X) {
    const q = v => '"' + String(v === undefined || v === null ? '' : F.csvText(v)).replace(/"/g, '""') + '"';
    const head = ['Project', 'Customer', 'Owner', 'Stage', 'Health', 'Go-live or end', 'Baseline end', 'Slip days', 'Next milestone', 'Next milestone date', 'Sign-offs waiting', 'Longest wait days', 'Open tasks', 'Overdue tasks', 'Last activity'];
    return [head.map(q).join(',')].concat((rows(X) || []).map(p => { const m = p.metrics, s = p.schedule || {}; return [p.name, p.customer, (p.owners || []).join('; '), ROADMAP[m.roadmapStage || 0], X.HEALTH[p.health] ? X.HEALTH[p.health][0] : p.health, m.target || '', s.baseEnd || '', s.slip === null || s.slip === undefined ? '' : s.slip, m.nextMilestone ? m.nextMilestone.title : '', m.nextMilestone ? m.nextMilestone.date : '', (p.signoffs || []).length, Math.max(0, waitOf(p)), m.openTasks || 0, m.overdueTasks || 0, m.lastActivity || ''].map(q).join(','); })).join('\r\n');
  }

  let X0 = null; const ctx = X => { X0 = X; return X; };
  V.admPortfolio = { overview: X => overview(ctx(X)), projects: X => projects(ctx(X)), csv: X => csv(ctx(X)), filter: (k, v) => { PF[k] = v; } };
  ACT.axGo = a => { Object.assign(PF, { health: a.getAttribute('data-v'), stage: 'all', owner: 'all', q: '' }); if (X0) X0.go('projects'); };
  ACT.axStage = a => { Object.assign(PF, { health: 'all', stage: a.getAttribute('data-v'), owner: 'all', q: '' }); if (X0) X0.go('projects'); };
  ACT.axPF = el => { PF[el.getAttribute('data-k')] = el.value; if (X0) X0.go('projects'); };
  ACT.axCsv = () => { if (X0) V.download('facilio-projects-' + new Date().toISOString().slice(0, 10) + '.csv', '﻿' + csv(X0), 'text/csv'); };
  // the search box filters as you type; the box keeps focus and the caret after the redraw
  if (root.document) root.document.addEventListener('input', e => { if (!e.target || e.target.id !== 'axQ') return; PF.q = e.target.value; clearTimeout(ACT.axQt);
    ACT.axQt = setTimeout(() => { const pos = e.target.selectionStart; if (X0) X0.go('projects'); const n = root.document.getElementById('axQ'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (er) { /* search inputs without selection */ } } }, 250); });
})(typeof window !== 'undefined' ? window : globalThis);
