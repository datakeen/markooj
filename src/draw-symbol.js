// Markooj — Draw a symbol (PLAN-v6 item 84). A pad where you draw a math symbol with the mouse, a touchpad, a pen or
// a finger; Markooj suggests the LaTeX commands whose symbol looks most like the drawing, and a click inserts one.
// How it recognizes (offline, no copied data): every symbol of the LaTeX command list that is one character
// (latex-commands.js) is drawn with the math font into a small square; the drawing is drawn into the same square. The
// two are compared both ways with distance maps (how far each inked cell is from the other's ink), plus how close
// their width-to-height shapes are. The lowest score is the best match.
// Insert: inside math in Simple mode, the command is typed at the cursor; anywhere else it goes in as $\command$.
(function () {
  'use strict';
  const app = window.app;
  const N = 32; // the comparison square
  const toast = (m, o) => app.ui?.toast?.(m, o);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- small bitmaps and distance maps ----------
  function inkBox(ctx, w, h) {
    const d = ctx.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return x1 < 0 ? null : { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
  // the inked area of a big canvas, scaled into the N×N square keeping its shape → {ink: Uint8Array, ar}
  function toSquare(src, w, h) {
    const box = inkBox(src.getContext('2d'), w, h); if (!box) return null;
    const c = document.createElement('canvas'); c.width = N; c.height = N; const g = c.getContext('2d', { willReadFrequently: true });
    const s = (N - 4) / Math.max(box.w, box.h), dw = box.w * s, dh = box.h * s;
    g.drawImage(src, box.x0, box.y0, box.w, box.h, (N - dw) / 2, (N - dh) / 2, dw, dh);
    const d = g.getImageData(0, 0, N, N).data, ink = new Uint8Array(N * N);
    for (let i = 0; i < N * N; i++) ink[i] = d[i * 4 + 3] > 60 ? 1 : 0;
    return { ink, ar: box.w / box.h };
  }
  function distMap(ink) { // city-block distance to the nearest inked cell, two passes
    const INF = 1e6, d = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) d[i] = ink[i] ? 0 : INF;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (x) d[i] = Math.min(d[i], d[i - 1] + 1); if (y) d[i] = Math.min(d[i], d[i - N] + 1); }
    for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const i = y * N + x; if (x < N - 1) d[i] = Math.min(d[i], d[i + 1] + 1); if (y < N - 1) d[i] = Math.min(d[i], d[i + N] + 1); }
    return d;
  }
  const meanOver = (ink, dist) => { let s = 0, n = 0; for (let i = 0; i < N * N; i++) if (ink[i]) { s += dist[i]; n++; } return n ? s / n : 99; };
  // how many closed loops (holes) a shape has: ∞ two, α and ρ one, ∼ none. Small gaps in a hand-drawn loop are closed
  // first by thickening the ink by one cell.
  function holes(ink) {
    const fat = new Uint8Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (!ink[y * N + x]) continue; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < N && Y < N) fat[Y * N + X] = 1; } }
    const seen = new Uint8Array(N * N); let count = 0;
    const fill = (start, edge) => { const st = [start]; seen[start] = 1; let touches = false, size = 0; while (st.length) { const i = st.pop(); size++; const x = i % N, y = (i / N) | 0; if (!x || !y || x === N - 1 || y === N - 1) touches = true; for (const j of [i - 1, i + 1, i - N, i + N]) { if (j < 0 || j >= N * N || seen[j] || fat[j]) continue; if ((j === i - 1 && x === 0) || (j === i + 1 && x === N - 1)) continue; seen[j] = 1; st.push(j); } } return { touches, size }; };
    for (let i = 0; i < N * N; i++) if (!fat[i] && !seen[i]) { const r = fill(i); if (!r.touches && r.size >= 3) count++; }
    return count;
  }

  // ---------- the symbols, drawn once with the math font ----------
  let library = null;
  async function symbols() {
    if (library) return library;
    try { await Promise.all(['KaTeX_Main', 'KaTeX_Math', 'KaTeX_Size2', 'KaTeX_AMS'].map(f => document.fonts.load(`48px ${f}`, 'αΣ∫'))); } catch {}
    const big = document.createElement('canvas'); big.width = 96; big.height = 96;
    const g = big.getContext('2d', { willReadFrequently: true });
    const seen = new Set(); library = [];
    for (const c of app.latexCommands || []) {
      if (!c.uni || [...c.uni].length !== 1 || seen.has(c.uni)) continue; seen.add(c.uni);
      g.clearRect(0, 0, 96, 96); g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const font = /[α-ω]/.test(c.uni) ? 'italic 64px KaTeX_Math, "Cambria Math", serif' : /[∑∏∫∬∮]/.test(c.uni) ? '64px KaTeX_Size2, "Cambria Math", serif' : '64px KaTeX_Main, "Cambria Math", serif';
      g.font = font; g.fillText(c.uni, 48, 50);
      const sq = toSquare(big, 96, 96); if (!sq) continue;
      library.push({ ...c, ink: sq.ink, ar: sq.ar, dist: distMap(sq.ink), holes: holes(sq.ink) });
    }
    return library;
  }
  /** The best matches for the drawing on this canvas: [{cmd, uni, score}] (lower is closer) */
  async function recognize(canvas) {
    const lib = await symbols();
    const sq = toSquare(canvas, canvas.width, canvas.height); if (!sq) return [];
    const myDist = distMap(sq.ink), myHoles = holes(sq.ink);
    return lib.map(s => ({ cmd: s.cmd, uni: s.uni, preview: s.preview, score: meanOver(sq.ink, s.dist) + meanOver(s.ink, myDist) + 2.5 * Math.abs(Math.log((sq.ar + 0.05) / (s.ar + 0.05))) + 1.5 * Math.min(2, Math.abs(myHoles - s.holes)) }))
      .sort((a, b) => a.score - b.score);
  }

  // ---------- where the symbol goes ----------
  function target() {
    const a = document.activeElement;
    if (a && a.matches?.('textarea') && !a.closest('.dlg')) return { ta: a, s: a.selectionStart, e: a.selectionEnd };
    return null;
  }
  function insert(cmd, where) {
    if (where?.into) { where.into(cmd); return cmd; } // the equation editor
    const ta = where?.ta;
    if (ta && ta.isConnected) {
      const before = ta.value.slice(0, where.s);
      const math = ta.classList.contains('mk-src-ta') ? app.codeComplete?.inMath?.(before) : true;
      const next = ta.value[where.e] || '';
      const text = math ? cmd + (/[A-Za-z]/.test(next) ? ' ' : '') : '$' + cmd + '$';
      ta.focus(); ta.setSelectionRange(where.s, where.e);
      if (!document.execCommand('insertText', false, text)) ta.setRangeText(text, where.s, where.e, 'end');
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      return text;
    }
    const ed = app.editors?.active?.();
    if (ed?.insert) { ed.insert('$' + cmd + '$'); return '$' + cmd + '$'; }
    toast(app.t('Click where the symbol should go, then draw it again.'), { kind: 'info' });
    return null;
  }

  // ---------- the pad ----------
  async function openPad(o = {}) {
    const where = o.into ? { into: o.into } : target();
    const body = document.createElement('div'); body.className = 'mk-ds';
    body.innerHTML = `<p class="mk-ds-lead">${esc(app.t('Draw one symbol in the box. Markooj suggests the closest ones; click one to insert it.'))}</p>
      <div class="mk-ds-row"><canvas class="mk-ds-pad" width="360" height="240" aria-label="${esc(app.t('Drawing area'))}"></canvas>
      <div class="mk-ds-side"><div class="mk-ds-sugg" role="listbox" aria-label="${esc(app.t('Suggestions'))}"></div><button type="button" class="btn mk-ds-clear">${esc(app.t('Clear'))}</button></div></div>`;
    const pad = body.querySelector('canvas'), g = pad.getContext('2d', { willReadFrequently: true }), sugg = body.querySelector('.mk-ds-sugg');
    g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#000';
    let drawing = false, last = null, closeFn = null, chosen = null;
    const pos = e => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height]; };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); pad.setPointerCapture(e.pointerId); drawing = true; last = pos(e); g.beginPath(); g.arc(last[0], last[1], 4.5, 0, Math.PI * 2); g.fill(); });
    pad.addEventListener('pointermove', e => { if (!drawing) return; const p = pos(e); g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(p[0], p[1]); g.stroke(); last = p; });
    const end = async () => { if (!drawing) return; drawing = false; await suggest(); };
    pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
    body.querySelector('.mk-ds-clear').addEventListener('click', () => { g.clearRect(0, 0, pad.width, pad.height); sugg.textContent = ''; });
    async function suggest() {
      const best = (await recognize(pad)).slice(0, 8);
      sugg.innerHTML = best.map((b, i) => `<button type="button" class="mk-ds-s" role="option" data-cmd="${esc(b.cmd)}" title="${esc(b.cmd)}">${window.katex ? window.katex.renderToString(b.preview || b.cmd, { throwOnError: false }) : esc(b.uni)}<small>${esc(b.cmd)}</small></button>`).join('');
    }
    sugg.addEventListener('click', e => { const b = e.target.closest('.mk-ds-s'); if (!b) return; chosen = b.dataset.cmd; closeFn?.('insert'); });
    symbols(); // start drawing the library while the pad opens
    const v = await app.ui.dialog({ title: app.t('Draw a symbol'), icon: 'mk-draw', body, buttons: [{ label: app.t('Close'), value: null }], onOpen: (_el, close) => { closeFn = close; } });
    if (v === 'insert' && chosen) return insert(chosen, where);
    return null;
  }

  { const defs = document.querySelector('svg defs'); if (defs && !document.getElementById('mk-draw')) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'symbol'); s.setAttribute('id', 'mk-draw'); s.setAttribute('viewBox', '0 0 24 24'); s.innerHTML = '<path d="M4 18c3-6 5-11 8-11 2.5 0 1 6 3.5 6S19 9 20 7"/><path d="M4 21h16"/>'; defs.appendChild(s); } }
  const st = document.createElement('style');
  st.textContent = '.mk-ds{display:flex;flex-direction:column;gap:10px}.mk-ds-lead{margin:0;color:var(--text-2);font-size:13px}.mk-ds-row{display:flex;gap:12px;align-items:flex-start}.mk-ds-pad{width:360px;height:240px;border-radius:12px;border:.5px dashed var(--line);background:#fff;touch-action:none;cursor:crosshair}.mk-ds-side{display:flex;flex-direction:column;gap:8px;width:220px}.mk-ds-sugg{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;min-height:120px}.mk-ds-s{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px;border-radius:9px;border:.5px solid var(--line);background:var(--surface);color:var(--text);cursor:pointer;font-size:20px}.mk-ds-s:hover{background:var(--hover);border-color:var(--accent-ring)}.mk-ds-s small{font-size:10px;color:var(--text-3);font-family:var(--mono,monospace)}';
  document.head.append(st);

  app.commands.register('math.drawSymbol', { label: app.tm('Draw a symbol…'), icon: 'mk-draw', category: app.tm('Insert'), description: app.tm('Draw a math symbol with the mouse, a pen or a finger, and insert the LaTeX command Markooj recognizes.'), run: () => openPad() });
  try { app.ribbon.addGroup('insert', { id: 'draw-symbol', label: app.tm('Symbols'), order: 66, items: [{ type: 'big', command: 'math.drawSymbol', label: app.tm('Draw'), icon: 'mk-draw' }] }); } catch {}
  app.drawSymbol = { open: openPad, recognize, symbols };

  // ---------- tests ----------
  const A = app.assert || ((c, m) => { if (!c) throw new Error(m); });
  app.tests?.register?.('draw a symbol: drawings of ∑, ∫, ∞ and → are recognized among the top choices', async () => {
    const lib = await symbols(); A(lib.length > 60, 'symbols drawn: ' + lib.length);
    const c = document.createElement('canvas'); c.width = 360; c.height = 240; const g = c.getContext('2d', { willReadFrequently: true });
    g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#000';
    const draw = (paths) => { g.clearRect(0, 0, 360, 240); for (const pts of paths) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); } };
    const top = async (want, n = 5) => { const wants = [].concat(want); const r = (await recognize(c)).slice(0, n).map(x => x.cmd); A(wants.some(w => r.includes(w)), `${wants.join(' or ')} in the top ${n}: ${r.join(' ')}`); };
    draw([[[230, 40], [130, 40], [190, 120], [130, 200], [230, 200]]]); await top(['\\sum', '\\Sigma']);         // Σ (the sum sign and capital sigma look the same)
    draw([[[205, 40], [195, 30], [185, 40], [180, 120], [175, 200], [165, 210], [155, 200]]]); await top('\\int');  // ∫
    const inf = []; for (let t = 0; t <= Math.PI * 2 + 0.01; t += 0.1) inf.push([180 + 90 * Math.sin(t), 120 + 40 * Math.sin(t) * Math.cos(t)]); draw([inf]); await top('\\infty');
    draw([[[90, 120], [270, 120]], [[230, 85], [270, 120], [230, 155]]]); await top('\\to', 6);                   // →
    // insert: inside math in Simple mode the command is typed; elsewhere it is wrapped in $…$
    const ta = document.createElement('textarea'); ta.className = 'mk-src-ta'; ta.style.cssText = 'position:fixed;left:-9000px'; document.body.append(ta);
    try { ta.value = 'a $x + $ b'; ta.focus(); ta.setSelectionRange(7, 7); A(insert('\\alpha', { ta, s: 7, e: 7 }) === '\\alpha' && ta.value === 'a $x + \\alpha$ b', 'inside math: ' + ta.value); ta.value = 'plain '; ta.setSelectionRange(6, 6); A(insert('\\beta', { ta, s: 6, e: 6 }) === '$\\beta$', 'outside math: ' + ta.value); } finally { ta.remove(); }
  });
})();
