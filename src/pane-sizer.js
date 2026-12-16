// Markooj — drag handles that change the width of the Outline (left) and of the side pane (Writing Assistant,
// Thesaurus, Wording Well, US ⇄ UK) on the right. Mouse: drag the inner edge; double-click goes back to the usual width.
// Keyboard: Tab to the handle, ← → change the width (Shift: in bigger steps), Home goes back to the usual width.
// The widths are CSS variables on <html> (--mk-outline-w, --mk-pane-w), so the Outline's hide/show animation still works,
// and they are kept in the settings between sessions.
(function () {
  'use strict';
  const S = {
    outline: { key: 'ui.outlineWidth', css: '--mk-outline-w', def: 236, min: 160, max: 480, edge: 'end', label: 'Resize the outline' },
    pane: { key: 'ui.paneWidth', css: '--mk-pane-w', def: 340, min: 280, max: 640, edge: 'start', label: 'Resize the side pane' }
  };
  const PAGE_MIN = 360; // the document area never gets narrower than this while dragging
  const root = document.documentElement;
  const rtl = () => getComputedStyle(document.body).direction === 'rtl';
  const mid = () => document.querySelector('.mid-inner');
  const target = id => (id === 'outline' ? document.getElementById('outline') : document.getElementById('mkwPane'));
  const width = id => { const v = parseFloat(app.settings.get(S[id].key, S[id].def)); return Number.isFinite(v) ? v : S[id].def; };

  function maxFor(id) {
    const m = mid(); const other = target(id === 'outline' ? 'pane' : 'outline');
    const otherW = other && !other.hidden && !other.classList.contains('hide') ? other.getBoundingClientRect().width : 0;
    const room = m ? m.getBoundingClientRect().width - otherW - PAGE_MIN : S[id].max;
    return Math.max(S[id].min, Math.min(S[id].max, room));
  }
  function apply(id, w, save) {
    const c = S[id];
    w = Math.round(Math.max(c.min, Math.min(maxFor(id), w)));
    root.style.setProperty(c.css, w + 'px');
    const h = handles[id]; if (h) { h.setAttribute('aria-valuenow', String(w)); h.setAttribute('aria-valuemax', String(Math.round(maxFor(id)))); }
    if (save) app.settings.set(c.key, w === c.def ? undefined : w);
    return w;
  }

  const handles = {};
  function tip(h, id) {
    h.setAttribute('aria-label', app.t(S[id].label));
    h.dataset.tip = app.t(S[id].label);
    h.dataset.tipD = app.t('Drag to change the width. Double-click to go back to the usual width.');
  }
  function make(id) {
    const h = document.createElement('div');
    h.className = 'mk-sizer mk-sizer-' + id; h.tabIndex = 0;
    h.setAttribute('role', 'separator'); h.setAttribute('aria-orientation', 'vertical');
    h.setAttribute('aria-valuemin', String(S[id].min)); h.setAttribute('aria-valuenow', String(width(id)));
    tip(h, id);
    h.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      const el = target(id); if (!el) return;
      e.preventDefault(); h.setPointerCapture(e.pointerId);
      const x0 = e.clientX, w0 = el.getBoundingClientRect().width;
      // the Outline sits on the reading-start side, the pane on the reading-end side: flip the sign for RTL and for the pane
      const sign = (S[id].edge === 'end' ? 1 : -1) * (rtl() ? -1 : 1);
      document.body.classList.add('mk-sizing'); h.classList.add('on');
      const move = ev => apply(id, w0 + sign * (ev.clientX - x0), false);
      const up = ev => {
        h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
        document.body.classList.remove('mk-sizing'); h.classList.remove('on');
        apply(id, w0 + sign * (ev.clientX - x0), true);
        app.events.emit('layout:changed', { pane: id });
      };
      h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
    });
    h.addEventListener('dblclick', () => { apply(id, S[id].def, true); app.events.emit('layout:changed', { pane: id }); });
    h.addEventListener('keydown', e => {
      const step = e.shiftKey ? 40 : 10;
      // the arrow points the way the edge moves on screen
      const grow = (S[id].edge === 'end') !== rtl() ? 'ArrowRight' : 'ArrowLeft';
      const shrink = grow === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight';
      let w = null;
      if (e.key === grow) w = width(id) + step; else if (e.key === shrink) w = width(id) - step; else if (e.key === 'Home') w = S[id].def;
      if (w == null) return;
      e.preventDefault(); apply(id, w, true); app.events.emit('layout:changed', { pane: id });
    });
    handles[id] = h;
    return h;
  }
  // put each handle next to its panel; the pane is made on first use, so watch .mid-inner for it
  function place() {
    const m = mid(); if (!m) return;
    const o = target('outline');
    if (o && (!handles.outline || handles.outline.previousElementSibling !== o)) o.after(handles.outline || make('outline'));
    const p = target('pane');
    if (p && (!handles.pane || handles.pane.nextElementSibling !== p)) p.before(handles.pane || make('pane'));
  }
  function init() {
    const m = mid(); if (!m) return;
    for (const id of Object.keys(S)) root.style.setProperty(S[id].css, Math.round(Math.max(S[id].min, Math.min(S[id].max, width(id)))) + 'px');
    place();
    new MutationObserver(place).observe(m, { childList: true });
    // a narrower window: keep the page readable
    addEventListener('resize', () => { for (const id of Object.keys(S)) { const cur = parseFloat(getComputedStyle(root).getPropertyValue(S[id].css)); if (cur > maxFor(id)) apply(id, cur, false); } });
    app.events.on('i18n:changed', () => { for (const id of Object.keys(handles)) tip(handles[id], id); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  app.tests?.register('layout: side panels can be resized by mouse and keyboard', async () => {
    const A = (c, m) => { if (!c) throw new Error(m); };
    const before = app.settings.get(S.outline.key);
    try {
      app.settings.set('outline', true); app.events.emit('settings:changed', { key: 'outline' });
      const o = target('outline'); const h = handles.outline;
      A(o && h && h.previousElementSibling === o, 'the outline has a handle next to it');
      h.focus(); h.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
      const w0 = width('outline');
      h.dispatchEvent(new KeyboardEvent('keydown', { key: rtl() ? 'ArrowLeft' : 'ArrowRight', shiftKey: true, bubbles: true }));
      A(width('outline') === w0 + 40, 'Shift+→ widens the outline by 40 px: ' + w0 + ' → ' + width('outline'));
      A(getComputedStyle(root).getPropertyValue('--mk-outline-w').trim() === width('outline') + 'px', 'the width is applied');
      h.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      A(width('outline') === S.outline.def, 'double-click goes back to the usual width');
      apply('outline', 99999, true);
      A(width('outline') <= S.outline.max, 'the width has an upper limit');
      // the side pane gets its handle when it opens
      app.commands.run('review.writingAssistant');
      await new Promise(r => setTimeout(r, 300));
      const p = target('pane');
      A(p && !p.hidden && handles.pane && handles.pane.nextElementSibling === p, 'the side pane has a handle next to it');
      A(getComputedStyle(handles.pane).display !== 'none', 'the pane handle shows while the pane is open');
      // Wording Well (an add-in view of the same pane): its list scrolls under a fixed search box and tabs
      if (app.commands.get('phrasebank.open')) {
        await app.commands.run('phrasebank.open');
        let L = null; for (let i = 0; i < 40 && !(L = p.querySelector('.mkpb-list')); i++) await new Promise(r => setTimeout(r, 100));
        p.querySelector('.mkpb-tabs [data-tab="browse"]')?.click(); await new Promise(r => setTimeout(r, 150));
        L = p.querySelector('.mkpb-list');
        A(L && getComputedStyle(L).overflowY === 'auto', 'the Wording Well list scrolls');
        A(L.scrollHeight > L.clientHeight && L.getBoundingClientRect().bottom <= p.getBoundingClientRect().bottom + 1, 'the list fits in the pane and has more to scroll to: ' + L.scrollHeight + ' > ' + L.clientHeight);
        L.scrollTop = 200; A(L.scrollTop > 0, 'the list can be scrolled down');
      }
      app.writing?.pane?.close?.();
    } finally { app.settings.set(S.outline.key, before); apply('outline', width('outline'), false); }
  });
})();
