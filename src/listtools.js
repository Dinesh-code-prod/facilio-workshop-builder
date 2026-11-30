/* List table tools, the live Facilio list (user, 30 Nov 2026: "Yes, follow Facilio"): a bar on top of the table card with the record count on the left
   ("2 of 5 change requests") and two icon buttons on the right: column settings (tick columns on or off, kept per list in this browser) and column search
   (a row of search boxes under the headings; each box filters on its own column). A table opts in with <div class="tbl-wrap" data-lt="<key>" data-lt-noun="<record>">.
   Runs after every render (src/shell.js); typing filters the rows in place, so the box keeps its focus. */
(function (root) {
  'use strict';
  const F = root.FWB || {}; const { S, esc } = F; const V = root.FWBViews || {}; const ACT = V.ACT || {};
  const SVG = p => '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  const I_COLS = SVG('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>'), I_SEARCH = SVG('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>');
  const state = k => { S.ui.lt = S.ui.lt || {}; return S.ui.lt[k] || (S.ui.lt[k] = { q: {}, search: false }); };
  const hiddenOf = k => { try { return JSON.parse(localStorage.getItem('fwb.lt.cols.' + k) || '[]'); } catch (e) { return []; } };
  const setHidden = (k, a) => { try { localStorage.setItem('fwb.lt.cols.' + k, JSON.stringify(a)); } catch (e) { } };
  // a row stays when every column box is found (case-insensitive) in that column's text; empty boxes match everything
  const rowMatch = (cells, q) => Object.keys(q).every(i => { const v = String(q[i] || '').trim().toLowerCase(); return !v || String(cells[i] || '').toLowerCase().includes(v); });
  const label = th => (th.textContent || '').trim();

  function filter(wrap) {
    const k = wrap.getAttribute('data-lt'), st = state(k); const rows = [...wrap.querySelectorAll('tbody > tr')].filter(r => !r.querySelector('td[colspan]'));
    let shown = 0; rows.forEach(r => { const ok = rowMatch([...r.children].map(td => td.textContent), st.search ? st.q : {}); r.hidden = !ok; if (ok) shown++; });
    const c = wrap.querySelector('.lt-count'); if (c) { const noun = wrap.getAttribute('data-lt-noun') || 'record'; c.textContent = shown + ' of ' + rows.length + ' ' + noun + (rows.length === 1 ? '' : 's'); }
  }
  function cols(wrap) {
    const hid = hiddenOf(wrap.getAttribute('data-lt')); const ths = [...wrap.querySelectorAll('thead > tr:first-child > th')];
    const off = ths.map((th, i) => i > 0 && hid.includes(label(th)));   // the first column stays, like Facilio's frozen Name column
    wrap.querySelectorAll('tr').forEach(r => [...r.children].forEach((c, i) => { if (!c.hasAttribute('colspan')) c.style.display = off[i] ? 'none' : ''; }));
  }
  function apply() {
    document.querySelectorAll('.main .tbl-wrap[data-lt]').forEach(wrap => {
      const k = wrap.getAttribute('data-lt'), st = state(k), table = wrap.querySelector('table'); if (!table || !table.tHead) return;
      if (!wrap.querySelector(':scope > .lt-bar')) {
        const ths = [...table.tHead.rows[0].cells]; const hid = hiddenOf(k);
        const boxes = ths.map((th, i) => i > 0 && label(th) ? '<label class="lt-c"><input type="checkbox" data-change="ltCol" data-k="' + esc(k) + '" data-c="' + esc(label(th)) + '"' + (hid.includes(label(th)) ? '' : ' checked') + '> ' + esc(label(th)) + '</label>' : '').join('');
        wrap.insertAdjacentHTML('afterbegin', '<div class="lt-bar"><span class="lt-count" role="status"></span><span class="spacer"></span>'
          + '<details class="rv-menu lt-cols"><summary class="btn icon ghost" title="Column settings" aria-label="Column settings">' + I_COLS + '</summary><div class="rv-menu-p"><p class="lt-cap">Columns</p>' + (ths[0] ? '<p class="lt-frozen">' + esc(label(ths[0]) || 'First column') + ' (always shown)</p>' : '') + boxes + '</div></details>'
          + '<button type="button" class="btn icon ghost' + (st.search ? ' on' : '') + '" data-act="ltSearch" data-k="' + esc(k) + '" aria-pressed="' + st.search + '" title="Column search" aria-label="Column search">' + I_SEARCH + '</button></div>');
        if (st.search && !table.tHead.querySelector('.lt-q')) table.tHead.insertAdjacentHTML('beforeend', '<tr class="lt-q">' + ths.map((th, i) => '<th>' + (label(th) ? '<input type="search" data-lt-col="' + i + '" value="' + esc(st.q[i] || '') + '" placeholder="Search" aria-label="Search ' + esc(label(th)) + '">' : '') + '</th>').join('') + '</tr>');
      }
      cols(wrap); filter(wrap);
    });
    // a redraw while someone types (data arriving) puts the cursor back in the same column box
    const f = last; const ae = root.document.activeElement;
    if (f && Date.now() - f.at < 5000 && (!ae || ae === root.document.body)) { const el = root.document.querySelector('.tbl-wrap[data-lt="' + f.k + '"] input[data-lt-col="' + f.col + '"]'); if (el) { el.focus(); try { el.setSelectionRange(f.pos, f.pos); } catch (e) { } } }
  }
  let last = null;
  ACT.ltSearch = a => { const st = state(a.getAttribute('data-k')); st.search = !st.search; if (!st.search) st.q = {}; V.render(); };
  ACT.ltCol = el => { const k = el.getAttribute('data-k'), c = el.getAttribute('data-c'); const h = hiddenOf(k).filter(x => x !== c); if (!el.checked) h.push(c); setHidden(k, h); const w = el.closest('.tbl-wrap'); if (w) cols(w); };
  if (root.document) root.document.addEventListener('input', e => { const t = e.target; if (!t.matches || !t.matches('.tbl-wrap[data-lt] input[data-lt-col]')) return; const w = t.closest('.tbl-wrap'), k = w.getAttribute('data-lt'), col = t.getAttribute('data-lt-col'); state(k).q[col] = t.value; last = { k, col, pos: t.selectionStart, at: Date.now() }; filter(w); });
  V.listTools = { apply };
  if (typeof module !== 'undefined' && module.exports) module.exports = { rowMatch };
})(typeof window !== 'undefined' ? window : globalThis);
