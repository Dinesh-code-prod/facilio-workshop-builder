/* Facilio tools (roadmap E13): Support Desk, Meteor, Comet, facilio.com and the Facilio Run directory shown INSIDE Delivery Studio, one tab each.
   The allow-list is src/webframelogic.js (it also decides the hosts in the page policy). No project data is sent to these sites; the person signs in there.
   A frame that the site refuses (X-Frame-Options, sign-in pages, blocked third-party cookies) cannot be detected from the page, so "Open in a new tab" is always visible
   and a short hint appears after 6 seconds. Two menu entries share this page: "Support Desk" (view supportdesk, opens on that tab) and "Facilio tools" (view webframe). */
(function (root) {
  'use strict';
  const F = root.FWB; const { S, esc } = F; const V = root.FWBViews; const ACT = V.ACT; const W = root.FWBWebFrame;
  const HELP_MS = 6000; let timer = 0;
  const current = view => (view === 'supportdesk' ? W.siteById('support-desk') : W.siteById(S.ui.wfSite)) || W.SITES[0];
  // every tool stays in view (user, 13 Dec 2026: "make sure they don't be hidden"): All tools is a card per site with what it does and where it opens; an open site keeps every site as a tab
  const overview = view => view === 'webframe' && !W.siteById(S.ui.wfSite);
  const newTab = s => `<a class="btn${s.framed === false ? ' primary' : ''}" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Open in a new tab</a>`;
  const card = s => `<section class="wf-app"><h2>${esc(s.title)}</h2><p>${esc(s.brief || s.note)}</p><p class="wf-where">${s.framed === false ? 'Opens in a new tab (it does not open inside the Studio)' : 'Opens here, inside the Studio, or in a new tab'}</p><div class="wf-app-acts">${s.framed === false ? '' : `<button type="button" class="btn primary" data-act="wfTab" data-v="${esc(s.id)}">Open here</button>`}${newTab(s)}</div></section>`;
  const siteTabs = (on, view) => `<div class="tabs wf-tabs" role="tablist" aria-label="Facilio tools">${view === 'supportdesk' ? '' : `<button type="button" role="tab" class="tab${on ? '' : ' active'}" aria-selected="${!on}" data-act="wfTab" data-v="all">All tools</button>`}${W.SITES.map(s => `<button type="button" role="tab" class="tab${on && s.id === on.id ? ' active' : ''}" aria-selected="${!!on && s.id === on.id}" data-act="wfTab" data-v="${esc(s.id)}" title="${esc(s.brief || s.note)}">${esc(s.title)}${s.framed === false ? ' ↗' : ''}</button>`).join('')}</div>`;

  function page(view) {
    if (overview(view)) return `<div class="page-header"><div class="t"><h1>Facilio tools</h1><p>The Facilio work apps the team uses, each with what it is for. Support Desk, Meteor and Comet open here or in a new tab; the others open in a new tab. Nothing from your project is sent to them.</p></div></div><div class="page-body wf">${siteTabs(null, view)}<div class="wf-apps">${W.SITES.map(card).join('')}</div></div>`;
    const site = current(view);
    // a Facilio list page (stage F, 27 Nov 2026): Open in a new tab and Open in a window in the header, the sites as the view selector, the site as the page's one card
    const ok = W.isAllowed(site.url);
    const open = `<a class="btn primary" href="${esc(site.url)}" target="_blank" rel="noopener noreferrer">Open in a new tab</a><button type="button" class="btn" data-act="wfWin" data-v="${esc(site.id)}" title="Opens ${esc(site.title)} in its own window beside Delivery Studio, where sign-in works">Open in a window</button>`;
    const unframed = site.framed === false;
    const bar = `${siteTabs(site, view)}<div class="pt-bar ls-bar wf-bar"><span class="wf-note small muted">${esc(site.brief || site.note)}</span>${unframed ? '' : `<span class="spacer"></span><button type="button" class="btn sm" data-act="wfBig" id="wfBigBtn" aria-pressed="false">Bigger view</button><button type="button" class="btn sm" data-act="wfReload">Reload</button>`}</div>`;
    const frame = unframed ? `<div class="wf-refuse" id="wfFrame" data-view="${esc(view)}" data-site="${esc(site.id)}"><span>This site does not open inside Delivery Studio. Click here to open it in a new tab, or in a window beside this one.</span><span class="wf-actions">${open}</span></div>` : ok
      ? `<iframe id="wfFrame" class="wf-frame" title="${esc(site.title)}" src="${esc(site.url)}" data-site="${esc(site.id)}" data-view="${esc(view)}" referrerpolicy="no-referrer" sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-downloads" allow=""></iframe>`
      : '<div class="notice err">This address is not on the allowed list, so it is not shown here.</div>';
    return `<div class="page-header"><div class="t"><h1>${view === 'supportdesk' ? 'Support Desk' : 'Facilio tools'}</h1><p>Support Desk, Meteor and Comet open right here. The other sites open in a new tab. Nothing from your project is sent to them.</p></div>${unframed || !ok ? '' : `<div class="ph-acts">${open}</div>`}</div>
      <div class="page-body wf">${bar}${unframed ? '' : '<p class="wf-help" id="wfHelp" role="status" hidden>If the page stays blank, this site does not allow being shown inside Delivery Studio, or it needs you to sign in in its own window. Use Open in a window.</p>'}${frame}</div>`;
  }
  function mount() { clearTimeout(timer); if (!document.querySelector('iframe#wfFrame')) return; timer = setTimeout(() => { const h = document.getElementById('wfHelp'); if (h) h.hidden = false; }, HELP_MS); }
  const view = name => ({ html: () => page(name), mount });
  V.webframe = view('webframe'); V.supportdesk = view('supportdesk');

  // the shell rebuilds the whole page on every render, which would reload the frame; the shell skips that while the same site is open (see render in shell.js)
  V.wfKeep = () => { const f = document.getElementById('wfFrame'); return !!f && f.getAttribute('data-view') === S.ui.view && f.getAttribute('data-site') === current(S.ui.view).id; };
  ACT.wfTab = a => { const id = a.getAttribute('data-v'); if (S.ui.view === 'supportdesk') V.go('webframe', { wfSite: id === 'all' ? '' : id }); else { S.ui.wfSite = id === 'all' ? '' : id; V.render(); } };
  // bigger view: the page area covers the whole window (a class only, so the frame is not reloaded); Esc or the same button goes back
  const big = on => { const w = document.querySelector('.wf'); if (!w) return; const x = on === undefined ? !w.classList.contains('wf-big') : on; w.classList.toggle('wf-big', x); document.body.classList.toggle('wf-lock', x); const b = document.getElementById('wfBigBtn'); if (b) { b.textContent = x ? 'Back to normal size' : 'Bigger view'; b.setAttribute('aria-pressed', String(x)); } };
  ACT.wfBig = () => big();
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.querySelector('.wf.wf-big')) big(false); });
  // "Open Meteor here" / "Open Comet here": a side panel on any page. It lives outside #app, so a page re-render never reloads the site; only sites that allow framing (framed is not false) can be docked.
  const dockSite = id => { const x = W.siteById(id); return x && x.framed !== false && W.isAllowed(x.url) ? x : null; };
  V.wfDockButton = (id, cls) => { const x = dockSite(id); return x ? `<button type="button" class="btn sm${cls ? ' ' + cls : ''}" data-act="wfDock" data-v="${esc(id)}" title="Opens ${esc(x.title)} large over this page. Sign in there once.">Open ${esc(x.title)} here</button>` : ''; };
  /** the panel starts where the menu ends and under the top bar, so the menu and the bar stay in view */
  function wfPlace() { const sb = document.querySelector('.sidebar'), nb = document.querySelector('.navbar'); const l = sb && sb.offsetWidth ? Math.round(sb.getBoundingClientRect().right) : 0, t = nb ? Math.round(nb.getBoundingClientRect().bottom) : 60; document.body.style.setProperty('--wf-l', l + 'px'); document.body.style.setProperty('--wf-t', t + 'px'); }
  window.addEventListener('resize', () => { if (document.getElementById('wfDock')) wfPlace(); });
  // data-url opens one saved Meteor or Comet link (a mock-up page, a video, a guide) in the panel; only the allow-listed hosts are accepted
  ACT.wfDock = a => { const u = a.getAttribute('data-url'); const x = u ? (W.isAllowed(u) ? { title: a.getAttribute('data-title') || 'Facilio tool', note: 'Opened from this project. Sign in there once.', url: u } : null) : dockSite(a.getAttribute('data-v')); if (!x) return; let d = document.getElementById('wfDock'); if (!d) { d = document.createElement('aside'); d.id = 'wfDock'; d.className = 'wf-dock'; d.setAttribute('aria-label', 'Facilio tool'); document.body.appendChild(d); }
    d.innerHTML = `<div class="wf-dock-h"><b>${esc(x.title)}</b><span class="wf-note">${esc(x.note)}</span><a class="btn sm" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Open in a new tab</a><button type="button" class="btn sm" data-act="wfDockWide" aria-pressed="false">Full screen</button><button type="button" class="btn sm" data-act="wfDockClose">Close</button></div><iframe class="wf-dock-frame" title="${esc(x.title)}" src="${esc(x.url)}" referrerpolicy="no-referrer" sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-downloads" allow=""></iframe>`; document.body.classList.add('wf-docked'); wfPlace(); };
  ACT.wfDockClose = () => { const d = document.getElementById('wfDock'); if (d) d.remove(); document.body.classList.remove('wf-docked', 'wf-docked-wide'); };
  ACT.wfDockWide = a => { const on = document.body.classList.toggle('wf-docked-wide'); a.textContent = on ? 'Smaller' : 'Full screen'; a.setAttribute('aria-pressed', String(on)); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('wfDock') && !document.querySelector('.wf.wf-big')) ACT.wfDockClose(); });
  // Open in a window: a separate browser window on the right half of the screen, where the site's own sign-in works. Same allow-list check as the frame; nothing is passed to the site.
  ACT.wfWin = a => { const x = W.siteById(a.getAttribute('data-v')); if (!x || !W.isAllowed(x.url)) return; const sw = (window.screen && window.screen.availWidth) || 1200, sh = (window.screen && window.screen.availHeight) || 800; const w = Math.round(sw / 2); window.open(x.url, 'fds_tool_' + x.id, 'popup=yes,width=' + w + ',height=' + sh + ',left=' + (sw - w) + ',top=0,noopener,noreferrer'); };
  ACT.wfReload =() => { const f = document.getElementById('wfFrame'); if (!f) return; f.src = f.getAttribute('src'); const h = document.getElementById('wfHelp'); if (h) h.hidden = true; mount(); };
})(typeof window !== 'undefined' ? window : globalThis);
