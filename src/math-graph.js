// Markooj — Graph this equation (PLAN-v6 item 103). Right-click an equation → Graph this equation…
// Pick the variable for the horizontal axis and its range; the left side goes up the vertical axis. The other variables
// get a value box and a slider, and the curve follows them live. "Several values of" draws one curve per value, with
// a legend. Points from a table whose columns name the variables can be shown on top. "Insert as figure" saves the
// graph as an SVG in light colors (the pictures folder, or the project's) and adds it under the equation as a numbered
// figure, so Save as picture, print and the exports work with it.
// The right side is turned into JavaScript by SymPy once (mk_js), so moving a slider redraws at once.
(function () {
  'use strict';
  const app = window.app, mk = app.mk;
  const E = () => app.mathEngine;
  const toast = (m, o) => app.ui?.toast?.(m, o);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const COLORS = ['#1f5fbf', '#d1495b', '#2a9d55', '#e08a00', '#7a4fe0', '#0f8b8d'];
  const PRETTY = n => String(n).replace(/^(alpha|beta|gamma|delta|epsilon|zeta|eta|theta|iota|kappa|lambda|mu|nu|xi|rho|sigma|tau|upsilon|phi|chi|psi|omega)/, g => ({ alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', rho: 'ρ', sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω' })[g]);
  const fmt = v => { if (!isFinite(v)) return ''; const a = Math.abs(v); return a !== 0 && (a < 1e-3 || a >= 1e5) ? v.toExponential(2) : String(+v.toPrecision(4)); };
  function niceTicks(lo, hi, n = 6) {
    if (!(hi > lo)) { hi = lo + 1; }
    const span = hi - lo, step0 = span / n, mag = Math.pow(10, Math.floor(Math.log10(step0))), r = step0 / mag;
    const step = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag;
    // from the step at or below the data to the step at or above it, so the axis ends on a round number
    const out = [], end = Math.ceil(hi / step - 1e-9) * step; for (let v = Math.floor(lo / step + 1e-9) * step; v <= end + step * 1e-9; v += step) out.push(+v.toPrecision(12));
    return out;
  }
  /** The graph as SVG text. series: [{label, color, pts:[[x,y]…]}]; points: [[x,y]…] from a table */
  // ---- math in SVG text: the axis titles and the legend are set like the equation (italic letters, real sub- and
  // superscripts, ∂ and Greek letters, a/b for \frac), units in the last "( … )" upright. Plain SVG text, so the
  // picture stays sharp and editable in other programs.
  const GREEK = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω', Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω' };
  const SYMS = { partial: '∂', cdot: '·', times: '×', infty: '∞', pm: '±', le: '≤', ge: '≥', leq: '≤', geq: '≥', neq: '≠', approx: '≈', nabla: '∇', degree: '°', circ: '°', to: '→', rightarrow: '→', sum: 'Σ', int: '∫', prime: '′', ell: 'ℓ' };
  const FUNCS = new Set(['sin', 'cos', 'tan', 'exp', 'ln', 'log', 'max', 'min', 'sqrt', 'lim', 'sinh', 'cosh', 'tanh', 'arcsin', 'arccos', 'arctan']);
  function texSvg(src, upright) {
    const s = String(src || '');
    let i = 0;
    const group = () => {
      while (s[i] === ' ') i++;
      if (s[i] === '{') { let d = 1, j = i + 1; for (; j < s.length && d; j++) { if (s[j] === '{') d++; else if (s[j] === '}') d--; } const g = s.slice(i + 1, j - 1); i = j; return g; }
      if (s[i] === '\\') { const m = /^\\([A-Za-z]+|.)/.exec(s.slice(i)); i += m[0].length; return m[0]; }
      return s[i++] || '';
    };
    let out = '';
    while (i < s.length) {
      const c = s[i];
      if (c === '\\') {
        const m = /^\\([A-Za-z]+|.)/.exec(s.slice(i)); i += m[0].length; const n = m[1];
        if (/^[A-Za-z]/.test(n)) while (s[i] === ' ') i++; // the space after a command name only ends it, as in TeX
        if (n === 'frac' || n === 'dfrac' || n === 'tfrac') { const a = group(), b = group(); const wrap = t => (/[+\-]/.test(t.replace(/^-/, '')) ? '(' + texSvg(t, upright) + ')' : texSvg(t, upright)); out += wrap(a) + '/' + wrap(b); continue; }
        if (n === 'left' || n === 'right' || n === 'big' || n === 'Big' || n === 'displaystyle') continue;
        if (n === ',' || n === ';' || n === ':' || n === ' ' || n === 'quad') { out += ' '; continue; }
        if (n === '!') continue;
        if (n === 'mathrm' || n === 'text' || n === 'operatorname' || n === 'mathit') { out += texSvg(group(), n !== 'mathit'); continue; }
        if (n === 'sqrt') { out += '√(' + texSvg(group(), upright) + ')'; continue; }
        if (n === 'overline' || n === 'bar') { out += texSvg(group(), upright) + '̅'; continue; }
        if (n === 'hat') { out += texSvg(group(), upright) + '̂'; continue; }
        if (GREEK[n]) { out += upright || /^[A-Z]/.test(n) ? GREEK[n] : `<tspan font-style="italic">${GREEK[n]}</tspan>`; continue; }
        if (SYMS[n]) { out += SYMS[n]; continue; }
        if (FUNCS.has(n)) { out += n; continue; }
        out += esc(n.length === 1 ? n : n); continue;
      }
      if (c === '_' || c === '^') {
        i++; const g = group();
        out += `<tspan baseline-shift="${c === '_' ? 'sub' : 'super'}" font-size="72%">${texSvg(g, upright)}</tspan><tspan font-size="100%"> </tspan>`.replace('<tspan font-size="100%"> </tspan>', '');
        continue;
      }
      if (c === '{' || c === '}') { i++; continue; }
      if (/[A-Za-z]/.test(c)) {
        let j = i; while (j < s.length && /[A-Za-z]/.test(s[j])) j++;
        const w = s.slice(i, j); i = j;
        out += upright || FUNCS.has(w) ? esc(w) : `<tspan font-style="italic">${esc(w.length > 1 && /^[A-Za-z]+$/.test(w) && w.length <= 2 ? w : w)}</tspan>`;
        continue;
      }
      out += esc(c); i++;
    }
    return out;
  }
  /** an axis title or legend entry: math, then units in the last ( … ) upright */
  const svgLabel = t => { const s = String(t || ''); const m = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(s); return m && m[1].trim() ? texSvg(m[1]) + ' (' + texSvg(m[2], true) + ')' : texSvg(s); };
  /** plain text of a label, for widths and tests */
  const plainLabel = t => svgLabel(t).replace(/<[^>]+>/g, '');
  const SIZES = { small: [12, 15], medium: [15, 19], large: [17, 23] }; // [numbers, titles] in a 640 × 400 picture, which pages and dialogs often show smaller
  function tickText(v, f) {
    if (!isFinite(v)) return '';
    if (f === 'sci') { if (v === 0) return '0'; const e = Math.floor(Math.log10(Math.abs(v))), m = v / 10 ** e; return (Math.abs(m - 1) < 1e-9 ? '' : String(+m.toFixed(2)) + '×') + '10<tspan baseline-shift="super" font-size="72%">' + e + '</tspan>'; }
    if (/^0(\.0+)?$/.test(f || '')) return v.toFixed((f.split('.')[1] || '').length);
    return esc(fmt(v));
  }
  function stepTicks(a, b, step) { const out = []; if (!(step > 0)) return null; let t = Math.ceil(a / step - 1e-9) * step; for (let k = 0; t <= b + 1e-9 && k < 200; k++, t = +(Math.ceil(a / step - 1e-9) * step + k * step).toPrecision(12)) out.push(+t.toPrecision(12)); return out.length >= 2 ? out : null; }
  const logTicks = (a, b) => { const out = []; for (let e = Math.floor(Math.log10(a)); e <= Math.ceil(Math.log10(b)); e++) out.push(10 ** e); return out; };
  /**
   * The chart as SVG text. series [{label, color, pts}], points [[x, y]], xLabel/yLabel (TeX-like, units in brackets),
   * look: {xLog, yLog, xStep, yStep, num: 'auto'|'0'|'0.0'|'0.00'|'0.000'|'sci', ticks: true, grid: true, size}
   */
  function chartSvg({ series, points = [], xLabel, yLabel, width = 640, height = 400, dark = false, look = {} }) {
    const L = { xLog: false, yLog: false, xStep: null, yStep: null, num: 'auto', ticks: true, grid: true, size: 'medium', ...look };
    const [ts, fs] = SIZES[L.size] || SIZES.medium; // ts: the numbers, fs: the axis titles
    const M = { l: 34 + fs * 3.2, r: 22, t: 18, b: 26 + fs + ts * 1.4 }, W = width - M.l - M.r, H = height - M.t - M.b;
    const okX = x => isFinite(x) && (!L.xLog || x > 0), okY = y => isFinite(y) && (!L.yLog || y > 0);
    const xs = [], ys = [];
    for (const s of series) for (const [x, y] of s.pts) if (okX(x) && okY(y)) { xs.push(x); ys.push(y); }
    for (const [x, y] of points) if (okX(x) && okY(y)) { xs.push(x); ys.push(y); }
    let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (!xs.length) { x0 = L.xLog ? 1 : 0; x1 = L.xLog ? 10 : 1; y0 = L.yLog ? 1 : 0; y1 = L.yLog ? 10 : 1; }
    if (!L.yLog && y0 > 0 && y0 < (y1 - y0) * 0.6) y0 = 0; // start at 0 when it is close
    if (y1 === y0) y1 = L.yLog ? y0 * 10 : y0 + 1;
    if (x1 === x0) x1 = L.xLog ? x0 * 10 : x0 + 1;
    const tx = L.xLog ? logTicks(x0, x1) : (stepTicks(x0, x1, L.xStep) || niceTicks(x0, x1));
    const ty = L.yLog ? logTicks(y0, y1) : (stepTicks(y0, y1, L.yStep) || niceTicks(y0, y1));
    if (L.xLog || !L.xStep) { x0 = Math.min(x0, tx[0]); x1 = Math.max(x1, tx[tx.length - 1]); }
    if (L.yLog || !L.yStep) { y0 = Math.min(y0, ty[0]); y1 = Math.max(y1, ty[ty.length - 1]); }
    const fx = L.xLog ? Math.log10 : v => v, fy = L.yLog ? Math.log10 : v => v;
    const X = x => M.l + (fx(x) - fx(x0)) / (fx(x1) - fx(x0)) * W, Y = y => M.t + H - (fy(y) - fy(y0)) / (fy(y1) - fy(y0)) * H;
    const fg = dark ? '#e8e8ea' : '#1d1d1f', grid = dark ? '#3a3a3c' : '#e5e5ea', axis = dark ? '#8e8e93' : '#55555a', bg = dark ? '#1c1c1e' : '#ffffff';
    const MATH = 'Cambria Math, STIX Two Math, Cambria, Times New Roman, serif';
    let o = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="${ts}"><rect width="100%" height="100%" fill="${bg}"/>`;
    for (const t of tx) { if (t < x0 - 1e-12 || t > x1 + 1e-12) continue; const x = X(t).toFixed(1); if (L.grid) o += `<line x1="${x}" y1="${M.t}" x2="${x}" y2="${M.t + H}" stroke="${grid}"/>`; o += `<line x1="${x}" y1="${M.t + H}" x2="${x}" y2="${M.t + H + 5}" stroke="${axis}"/>`; if (L.ticks) o += `<text x="${x}" y="${M.t + H + ts + 6}" text-anchor="middle" fill="${axis}">${tickText(t, L.xLog && L.num === 'auto' ? 'sci' : L.num)}</text>`; }
    for (const t of ty) { if (t < y0 - 1e-12 || t > y1 + 1e-12) continue; const y = Y(t).toFixed(1); if (L.grid) o += `<line x1="${M.l}" y1="${y}" x2="${M.l + W}" y2="${y}" stroke="${grid}"/>`; o += `<line x1="${M.l - 5}" y1="${y}" x2="${M.l}" y2="${y}" stroke="${axis}"/>`; if (L.ticks) o += `<text x="${M.l - 8}" y="${(+y + ts * 0.35).toFixed(1)}" text-anchor="end" fill="${axis}">${tickText(t, L.yLog && L.num === 'auto' ? 'sci' : L.num)}</text>`; }
    o += `<rect x="${M.l}" y="${M.t}" width="${W}" height="${H}" fill="none" stroke="${axis}"/>`;
    o += `<text x="${M.l + W / 2}" y="${height - 10}" text-anchor="middle" fill="${fg}" font-size="${fs}" font-family="${MATH}">${svgLabel(xLabel)}</text>`;
    o += `<text transform="translate(${fs + 4} ${M.t + H / 2}) rotate(-90)" text-anchor="middle" fill="${fg}" font-size="${fs}" font-family="${MATH}">${svgLabel(yLabel)}</text>`;
    o += `<clipPath id="mkg-clip"><rect x="${M.l}" y="${M.t}" width="${W}" height="${H}"/></clipPath><g clip-path="url(#mkg-clip)">`;
    for (const s of series) {
      let d = '', pen = false;
      for (const [x, y] of s.pts) { if (!okX(x) || !okY(y)) { pen = false; continue; } d += (pen ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(y).toFixed(1); pen = true; }
      o += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round"/>`;
    }
    for (const [x, y] of points) if (okX(x) && okY(y)) o += `<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="3.5" fill="${bg}" stroke="${fg}" stroke-width="1.5"/>`;
    o += '</g>';
    if (series.length > 1 || points.length) {
      const items = series.map(s => [s.color, s.label, 'line']).concat(points.length ? [[fg, app.t('Measured'), 'dot']] : []);
      const rowH = ts + 7, lw = Math.max(...items.map(i => plainLabel(i[1]).length)) * ts * 0.58 + 36, lh = items.length * rowH + 8;
      const all = series.flatMap(s => s.pts).concat(points).filter(([x, y]) => okX(x) && okY(y)).map(([x, y]) => [X(x), Y(y)]);
      const corners = [[M.l + W - lw - 8, M.t + 8], [M.l + 8, M.t + 8], [M.l + W - lw - 8, M.t + H - lh - 8], [M.l + 8, M.t + H - lh - 8]];
      const [lx, ly] = corners.map(([cx, cy]) => [cx, cy, all.filter(([px, py]) => px >= cx - 6 && px <= cx + lw + 6 && py >= cy - 6 && py <= cy + lh + 6).length]).sort((a, b) => a[2] - b[2])[0];
      o += `<rect x="${lx}" y="${ly}" width="${lw}" height="${lh}" rx="6" fill="${bg}" stroke="${grid}"/>`;
      items.forEach(([c, l, k], i) => { const y = ly + 4 + rowH * (i + 1) - 4, x = lx + 8; o += k === 'line' ? `<line x1="${x}" y1="${y - ts * 0.35}" x2="${x + 18}" y2="${y - ts * 0.35}" stroke="${c}" stroke-width="2.5"/>` : `<circle cx="${x + 9}" cy="${y - ts * 0.35}" r="3.5" fill="${bg}" stroke="${c}" stroke-width="1.5"/>`; o += `<text x="${x + 24}" y="${y}" fill="${fg}" font-family="${k === 'line' ? MATH : 'inherit'}">${k === 'line' ? svgLabel(l) : esc(l)}</text>`; });
    }
    return o + '</svg>';
  }

  async function openGraph(el) {
    const ME = E(); const doc = app.docs.active();
    if (!el || !doc) { toast(app.t('Right-click an equation on the page first.'), { kind: 'info' }); return false; }
    const tex = el.getAttribute('data-tex') || ''; const eq = ME.locate(doc, tex, ME.nthOf(el));
    if (!eq) { toast(app.t('Markooj could not find this equation in the text. Save, then try again.'), { kind: 'warn' }); return false; }
    let info;
    try { const p = ME.parseSides(tex); info = await ME.call('mk_js', p.py, p.names); }
    catch (e) { app.ui.fail?.(e, { lead: e instanceof ME.TexError ? app.t('This equation cannot be used for math yet: {reason}', { reason: e.message }) : /no closed form/.test(e.message) ? app.t('Markooj can draw equations without unworked integrals or derivatives. Work them out first with Math with this equation.') : e.pyFeature || e.pyMissing ? app.t('Install Python from File → Options → Features to use the math engine.') : app.t('Check the equation, then try again.') }); return false; }
    if (!info.args.length) { toast(app.t('This equation has no variable to draw against.'), { kind: 'info' }); return false; }
    let f; try { f = new Function(...info.args, `return (${info.js});`); } catch { toast(app.t('Check the equation, then try again.'), { kind: 'warn' }); return false; }
    const units = ME.unitsFor(doc, eq);
    const simple = n => /^[A-Za-z][A-Za-z0-9]*(_[A-Za-z0-9]+)?$/.test(String(n || '')) && !/__/.test(n);
    const lhsTex = (() => { if (info.lhs && simple(info.lhs)) return ME.varTex(info.lhs); try { const sd = ME.sidesOf(tex); if (sd && sd.length === 2 && String(sd[0]).trim()) return String(sd[0]).trim(); } catch {} return info.lhs ? ME.varTex(info.lhs) : 'y'; })();
    const unitTex = n => { const u = units[n]; if (!u || u === '1') return ''; return String(u).replace(/\*\*/g, '^').replace(/\^\(([^)]*)\)/g, '^{$1}').replace(/\*/g, '·'); };
    // a variable as math in the dialog (KaTeX), or its plain name when KaTeX is not there
    const kx = n => { try { return window.katex.renderToString(ME.varTex(n), { throwOnError: true }); } catch { return esc(PRETTY(n)); } };
    const titleOf = (texName, n) => texName + (unitTex(n) ? ' (' + unitTex(n) + ')' : '');
    const label = n => PRETTY(n) + (units[n] && units[n] !== '1' ? ` (${String(units[n]).replace(/\^\(?(-?[\d/]+)\)?/g, (a, p) => ({ 2: '²', 3: '³', '-1': '⁻¹', '-2': '⁻²' })[p] || '^(' + p + ')')})` : '');
    // table points and starting values: a table whose headers name the variables
    const page = el.closest('.mk-page'); const tables = ME.tablesIn(page);
    const all = info.lhs ? [...info.args, info.lhs] : info.args;
    const table = tables.find(t => t.head.filter(h => ME._headVar(h, all)).length >= 2) || null;
    const col = n => { if (!table) return null; const i = table.head.findIndex(h => ME._headVar(h, all) === n); return i < 0 ? null : table.rows.map(r => parseFloat(String(r[i]).replace(/,/g, ''))); };
    const st = { x: info.args[0], from: 0, to: 1, vals: {}, family: '', famVals: '', showPts: !!table, look: { xLog: false, yLog: false, xStep: null, yStep: null, num: 'auto', ticks: true, grid: true, size: 'medium' }, xTitle: null, yTitle: null };
    const xTitle = () => st.xTitle ?? titleOf(ME.varTex(st.x), st.x), yTitle = () => st.yTitle ?? (info.lhs && simple(info.lhs) ? titleOf(lhsTex, info.lhs) : lhsTex);
    // a start value for each variable: the mean of its table column, else a value written in the text ("$S = 0.001$"), else 1
    const txt = String(app.docs.active()?.text || '');
    const written = a => {
      const names = [...new Set([a, a.replace(/_(\w+)$/, '_{$1}')])].map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      const m = new RegExp(`(?:^|[\\s$(,])(?:${names.join('|')})\\s*=\\s*(-?\\d+(?:\\.\\d+)?(?:[eE]-?\\d+)?)(?![\\d.])`).exec(txt);
      return m ? +m[1] : null;
    };
    for (const a of info.args) { const c = col(a); const good = c && c.filter(isFinite); st.vals[a] = good && good.length ? +(good.reduce((p, q) => p + q, 0) / good.length).toPrecision(4) : (written(a) ?? 1); }
    const setRange = () => { const c = col(st.x); const g = c && c.filter(isFinite); if (g && g.length) { st.from = Math.min(0, ...g); st.to = +(Math.max(...g) * 1.1).toPrecision(3); } else { st.from = 0; st.to = Math.max(1, st.vals[st.x] * 2); } };
    setRange();

    const body = document.createElement('div'); body.className = 'mk-gr';
    body.innerHTML = `<div class="mk-gr-plot"></div>
      <div class="mk-gr-side">
        <div class="mk-gr-sec"><b>${esc(app.t('Horizontal axis'))}</b><div class="mk-gr-xs"></div>
          <div class="mk-gr-range"><label>${esc(app.t('from'))} <input class="mk-mx-in" data-k="from"></label><label>${esc(app.t('to'))} <input class="mk-mx-in" data-k="to"></label></div></div>
        <div class="mk-gr-sec"><b>${esc(app.t('Values'))}</b><div class="mk-gr-vals"></div></div>
        <div class="mk-gr-sec"><b>${esc(app.t('Several values of'))}</b><select class="mk-mx-in mk-gr-fam"></select><input class="mk-mx-in mk-gr-famv" placeholder="${esc(app.t('for example 0.013, 0.025, 0.035'))}"></div>
        ${table ? `<label class="mk-gr-pts"><input type="checkbox" checked> ${esc(app.t('Show the points of the table'))}</label>` : ''}
        <details class="mk-gr-sec mk-gr-look"><summary><b>${esc(app.t('Look@@graph'))}</b></summary>
          <label class="mk-gr-l">${esc(app.t('Horizontal title'))}<input class="mk-mx-in" data-l="xTitle"></label>
          <label class="mk-gr-l">${esc(app.t('Vertical title'))}<input class="mk-mx-in" data-l="yTitle"></label>
          <small class="mk-gr-hint">${esc(app.t('Units go in brackets at the end, such as (m^3/s). _ and ^ make subscripts and superscripts.'))}</small>
          <div class="mk-gr-2"><label><input type="checkbox" data-l="xLog"> ${esc(app.t('Log scale, horizontal'))}</label><label><input type="checkbox" data-l="yLog"> ${esc(app.t('Log scale, vertical'))}</label></div>
          <div class="mk-gr-2"><label class="mk-gr-l">${esc(app.t('Step, horizontal'))}<input class="mk-mx-in" data-l="xStep" placeholder="${esc(app.t('automatic'))}"></label><label class="mk-gr-l">${esc(app.t('Step, vertical'))}<input class="mk-mx-in" data-l="yStep" placeholder="${esc(app.t('automatic'))}"></label></div>
          <label class="mk-gr-l">${esc(app.t('Numbers on the axes'))}<select class="mk-mx-in" data-l="num"><option value="auto">${esc(app.t('Automatic'))}</option><option value="0">0</option><option value="0.0">0.0</option><option value="0.00">0.00</option><option value="0.000">0.000</option><option value="sci">${esc(app.t('Scientific (1×10³)'))}</option></select></label>
          <div class="mk-gr-2"><label><input type="checkbox" data-l="ticks" checked> ${esc(app.t('Numbers'))}</label><label><input type="checkbox" data-l="grid" checked> ${esc(app.t('Grid'))}</label></div>
          <label class="mk-gr-l">${esc(app.t('Text size'))}<select class="mk-mx-in" data-l="size"><option value="small">${esc(app.t('Small'))}</option><option value="medium" selected>${esc(app.t('Medium'))}</option><option value="large">${esc(app.t('Large'))}</option></select></label>
        </details>
      </div>`;
    const plot = body.querySelector('.mk-gr-plot'), xsEl = body.querySelector('.mk-gr-xs'), valsEl = body.querySelector('.mk-gr-vals'), famSel = body.querySelector('.mk-gr-fam'), famIn = body.querySelector('.mk-gr-famv');
    const sample = (vals, n = 240) => { const pts = []; for (let k = 0; k <= n; k++) { const x = st.from + (st.to - st.from) * k / n; const a = info.args.map(v => (v === st.x ? x : vals[v])); let y; try { y = f(...a); } catch { y = NaN; } pts.push([x, typeof y === 'number' ? y : NaN]); } return pts; };
    function series() {
      const fam = st.family && st.family !== st.x ? st.famVals.split(/[,;\s]+/).map(Number).filter(isFinite).slice(0, 6) : [];
      if (!fam.length) return [{ label: lhsTex, color: COLORS[0], pts: sample(st.vals) }];
      return fam.map((v, i) => ({ label: `${ME.varTex(st.family)} = ${fmt(v)}`, color: COLORS[i % COLORS.length], pts: sample({ ...st.vals, [st.family]: v }) }));
    }
    const tablePts = () => { if (!st.showPts || !table || !info.lhs) return []; const xc = col(st.x), yc = col(info.lhs); if (!xc || !yc) return []; return xc.map((x, i) => [x, yc[i]]).filter(([x, y]) => isFinite(x) && isFinite(y)); };
    const svgFor = dark => chartSvg({ series: series(), points: tablePts(), xLabel: xTitle(), yLabel: yTitle(), dark, look: st.look });
    const dark = () => document.documentElement.dataset.theme === 'dark';
    function drawPlot() { plot.innerHTML = svgFor(dark()); }
    function drawSide() {
      xsEl.textContent = '';
      for (const a of info.args) { const b = document.createElement('button'); b.type = 'button'; b.className = 'mk-mx-chip' + (a === st.x ? ' on' : ''); b.innerHTML = kx(a); b.dataset.var = a; b.addEventListener('click', () => { st.x = a; st.xTitle = null; setRange(); drawSide(); fillTitles(); drawPlot(); }); xsEl.append(b); }
      body.querySelector('[data-k="from"]').value = st.from; body.querySelector('[data-k="to"]').value = st.to;
      valsEl.textContent = '';
      for (const a of info.args.filter(a => a !== st.x)) {
        const v = st.vals[a], max = v > 0 ? v * 2 : v < 0 ? 0 : 1, min = v < 0 ? v * 2 : 0;
        const row = document.createElement('div'); row.className = 'mk-gr-val';
        row.innerHTML = `<span>${kx(a)}${unitTex(a) ? ' <small>(' + esc(unitTex(a).replace(/[{}]/g, '')) + ')</small>' : ''}</span><input type="range" min="${min}" max="${max}" step="${(max - min) / 200 || 0.01}" value="${v}"><input class="mk-mx-in" value="${v}">`;
        const [rg, nb] = row.querySelectorAll('input');
        rg.addEventListener('input', () => { st.vals[a] = +rg.value; nb.value = fmt(+rg.value); drawPlot(); });
        nb.addEventListener('change', () => { const x = parseFloat(nb.value.replace(',', '.')); if (isFinite(x)) { st.vals[a] = x; drawSide(); drawPlot(); } });
        valsEl.append(row);
      }
      famSel.innerHTML = `<option value="">${esc(app.t('none'))}</option>` + info.args.filter(a => a !== st.x).map(a => `<option value="${esc(a)}"${a === st.family ? ' selected' : ''}>${esc(PRETTY(a))}</option>`).join('');
    }
    body.querySelector('.mk-gr-range').addEventListener('change', e => { const k = e.target.dataset.k; const x = parseFloat(String(e.target.value).replace(',', '.')); if (k && isFinite(x)) { st[k] = x; if (st.to <= st.from) st.to = st.from + 1; drawPlot(); } });
    famSel.addEventListener('change', () => { st.family = famSel.value; if (st.family && !famIn.value) { const v = st.vals[st.family]; famIn.value = [0.5, 1, 1.5].map(k => fmt(v * k || k)).join(', '); } st.famVals = famIn.value; drawPlot(); });
    famIn.addEventListener('input', () => { st.famVals = famIn.value; drawPlot(); });
    body.querySelector('.mk-gr-pts input')?.addEventListener('change', e => { st.showPts = e.target.checked; drawPlot(); });
    const look = body.querySelector('.mk-gr-look');
    const fillTitles = () => { look.querySelector('[data-l="xTitle"]').value = xTitle(); look.querySelector('[data-l="yTitle"]').value = yTitle(); };
    look.addEventListener('input', e => {
      const k = e.target.dataset.l; if (!k) return;
      if (k === 'xTitle' || k === 'yTitle') { st[k] = e.target.value; }
      else if (k === 'xStep' || k === 'yStep') { const x = parseFloat(String(e.target.value).replace(',', '.')); st.look[k] = isFinite(x) && x > 0 ? x : null; }
      else if (e.target.type === 'checkbox') st.look[k] = e.target.checked;
      else st.look[k] = e.target.value;
      drawPlot();
    });
    look.addEventListener('change', e => { if (e.target.tagName === 'SELECT' || e.target.type === 'checkbox') look.dispatchEvent(new Event('input', { bubbles: true })) || null; });
    drawSide(); fillTitles(); drawPlot();
    const v = await app.ui.dialog({ title: app.t('Graph this equation'), icon: 'mk-chart', wide: true, body, buttons: [{ label: app.t('Close'), value: null }, { label: app.t('Insert as figure'), value: 'insert', primary: true }] });
    if (v !== 'insert') return false;
    st.lhsTex = lhsTex;
    return insertGraph(doc, eq, svgFor(false), info, st);
  }
  async function insertGraph(doc, eq, svg, info, st) {
    const ME = E();
    const slug = (eq.label || 'equation').replace(/[^A-Za-z0-9_-]+/g, '-');
    let link;
    try { link = await mk.invoke('save-asset', { docPath: doc.path || null, name: `graph-${slug}.svg`, data: btoa(unescape(encodeURIComponent(svg))), projectDir: app.project?.dirFor?.(doc) || null, assetsName: app.project?.assetsName?.() }); }
    catch (e) { app.ui.fail?.(e); return false; }
    const m = v => '$' + ME.varTex(v) + '$';
    const caption = app.t('{y} against {x}, from {ref}', { y: '$' + st.lhsTex + '$', x: m(st.x), ref: ME.refFor(eq) }) + (st.family && st.famVals ? app.t(' for {var} = {values}', { var: m(st.family), values: st.famVals }) : '');
    let id = 'graph-' + slug, k = 2; while (new RegExp('\\{#fig:' + id + '\\}').test(doc.text)) id = 'graph-' + slug + '-' + (k++);
    ME.insertAfter(doc, eq, `![${caption}](${link}){#fig:${id}}`);
    toast(app.t('The graph is under the equation as a figure. Right-click it to save it as a picture.'), { kind: 'ok' });
    return true;
  }

  // the chart icon (the app's sprite has none)
  { const defs = document.querySelector('svg defs'); if (defs && !document.getElementById('mk-chart')) { const sym = document.createElementNS('http://www.w3.org/2000/svg', 'symbol'); sym.setAttribute('id', 'mk-chart'); sym.setAttribute('viewBox', '0 0 24 24'); sym.innerHTML = '<path d="M4 4v16h16"/><path d="M7 16c3-1 4-8 7-9s4 3 6 2"/>'; defs.appendChild(sym); } }
  const st = document.createElement('style');
  st.textContent = '.mk-gr{display:grid;grid-template-columns:minmax(0,1fr) 228px;gap:14px;min-width:0;max-width:100%}.mk-gr-plot svg{width:100%;height:auto;border-radius:10px;border:.5px solid var(--line)}.mk-gr-side{display:flex;flex-direction:column;gap:12px;font-size:13px;max-height:70vh;overflow:auto;padding-right:2px}.mk-gr-look summary{cursor:pointer;list-style:revert}.mk-gr-look[open]{display:flex;flex-direction:column;gap:7px}.mk-gr-l{display:flex;flex-direction:column;gap:3px;font-size:12px}.mk-gr-2{display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:12px}.mk-gr-hint{color:var(--text-2);font-size:11px;line-height:1.35}.mk-gr-sec{display:flex;flex-direction:column;gap:6px}.mk-gr-sec b{font-weight:600;font-size:12px;color:var(--text-2)}.mk-gr-xs{display:flex;flex-wrap:wrap;gap:6px}.mk-gr-range{display:flex;gap:8px}.mk-gr-range label{display:flex;align-items:center;gap:4px}.mk-gr-range .mk-mx-in{width:64px}.mk-gr-val{display:grid;grid-template-columns:64px minmax(0,1fr) 58px;align-items:center;gap:6px}.mk-gr-val span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}.mk-gr-val input[type=range]{width:100%;min-width:0}.mk-gr-val .mk-mx-in{width:58px}.mk-gr-fam,.mk-gr-famv{width:100%}.mk-gr-pts{display:flex;align-items:center;gap:6px}@media (max-width:900px){.mk-gr{grid-template-columns:1fr;min-width:0}}';
  document.head.append(st);

  app.commands.register('math.graph', { label: app.tm('Graph this equation…'), icon: 'mk-chart', category: app.tm('Insert'), description: app.tm('Draw the equation against one of its variables, with sliders for the others, several curves and the points of a table, and insert the graph as a figure.'), run: () => openGraph(app.mathEngine?._lastEl?.()) });
  app.mathGraph = { open: openGraph, chartSvg, niceTicks };

  // ---------- tests ----------
  const A = app.assert || ((c, m) => { if (!c) throw new Error(m); });
  app.tests?.register?.('graph: nice axis steps, and a chart with curves, points and a legend', () => {
    A(niceTicks(0, 1).length >= 5 && niceTicks(0, 1)[0] === 0, 'ticks: ' + niceTicks(0, 1).join());
    A(niceTicks(0, 14.6).slice(-1)[0] >= 14.6 && niceTicks(0.3, 14.6)[0] <= 0.3, 'ticks cover the data: ' + niceTicks(0, 14.6).join());
    const svg = chartSvg({ series: [{ label: 'n = 0.013', color: COLORS[0], pts: [[0, 0], [1, 2], [2, 4]] }, { label: 'n = 0.03', color: COLORS[1], pts: [[0, 0], [1, 1], [2, 2]] }], points: [[1, 1.9]], xLabel: 'y (m)', yLabel: 'Q (m³/s)' });
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml'); const texts = [...doc.querySelectorAll('text')].map(t => t.textContent);
    A(/<svg[^>]+xmlns/.test(svg) && (svg.match(/<path /g) || []).length === 2 && /<circle/.test(svg) && texts.includes('n = 0.013') && texts.includes('Q (m³/s)'), 'chart parts: ' + texts.join(' | '));
    A(!doc.querySelector('parsererror'), 'the SVG is well formed');
    // math in the labels: italic letters, real subscripts, ∂ and a/b for \frac, units upright
    const t1 = svgLabel('\\frac{\\partial A}{\\partial t} + \\frac{\\partial Q}{\\partial x}');
    A(t1.replace(/<[^>]+>/g, '') === '∂A/∂t + ∂Q/∂x' && /font-style="italic">A</.test(t1), 'the left side reads ∂A/∂t + ∂Q/∂x: ' + t1.replace(/<[^>]+>/g, ''));
    const t2 = svgLabel('q_{l} (m^{2}/s)');
    A(/italic">q<\/tspan><tspan baseline-shift="sub"[^>]*><tspan font-style="italic">l/.test(t2) && /\(m<tspan baseline-shift="super"[^>]*>2<\/tspan>\/s\)/.test(t2), 'q with a subscript l, units upright with a superscript: ' + t2);
    // look: log axes, a fixed step, a number format, no grid
    const lg = chartSvg({ series: [{ label: 'y', color: COLORS[0], pts: [[1, 1], [10, 100], [100, 10000]] }], xLabel: 'x', yLabel: 'y', look: { xLog: true, yLog: true } });
    const lgT = [...new DOMParser().parseFromString(lg, 'image/svg+xml').querySelectorAll('text')].map(t => t.textContent);
    A(lgT.includes('100') && lgT.includes('104') && lgT.includes('101'), 'log axes count in powers of ten: ' + lgT.join(','));
    const st = chartSvg({ series: [{ label: 'y', color: COLORS[0], pts: [[0, 0], [2, 3]] }], xLabel: 'x', yLabel: 'y', look: { xStep: 0.5, num: '0.00', grid: false } });
    const stT = [...new DOMParser().parseFromString(st, 'image/svg+xml').querySelectorAll('text')].map(t => t.textContent);
    A(stT.includes('0.50') && stT.includes('1.50') && stT.includes('2.00') && !/stroke="#e5e5ea"/.test(st.replace(/<rect[^>]*>/g, '')), 'a fixed step, two decimals and no grid: ' + stT.slice(0, 8).join(','));
  });
  app.tests?.register?.('graph: an equation whose left side is not one variable gets its own math in the caption', async () => {
    try { await E().engine(); } catch { return; }
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const M = '\\frac{\\partial A}{\\partial t} + \\frac{\\partial Q}{\\partial x} = q_l';
    const m0 = app.mode, prev = app.docs.active();
    const d = app.docs.create({ text: '# Continuity\n\n$$\n' + M + '\n$$ {#eq:cont}\n\nwhere $q_l$ is the lateral inflow (m^2/s).\n', title: 'Graph continuity test' });
    try {
      app.setMode('word'); await sleep(600);
      const el = [...document.querySelectorAll('#editorHost .mk-math.display')].find(x => x.getAttribute('data-tex') === M); A(el, 'the equation is on the page');
      const run = openGraph(el);
      let dlg = null; for (let i = 0; i < 100 && !(dlg && dlg.querySelector('.mk-gr-plot path')); i++) { await sleep(80); dlg = [...document.querySelectorAll('.dlg.show')].find(x => x.querySelector('.mk-gr')); }
      A(dlg, 'the graph opens');
      const texts = [...dlg.querySelectorAll('.mk-gr-plot text')].map(t => t.textContent);
      A(texts.some(t => t.startsWith('∂A/∂t + ∂Q/∂x')) && !texts.some(t => /__/.test(t)), 'the vertical title is the left side: ' + texts.slice(-3).join(' | '));
      A(texts.some(t => /^ql \(m2\/s\)$/.test(t)), 'the horizontal title has its unit: ' + texts.join(' | '));
      try { await app.mk.invoke('smoke-shot', 'graph-continuity'); } catch {}
      [...dlg.querySelectorAll('.dlg-foot .btn')].find(b => b.classList.contains('primary')).click();
      await run; await sleep(300);
      const cap = (/!\[([^\]]*)\]\([^)]*\)\{#fig:graph-cont\}/.exec(d.text) || [])[1] || '';
      A(cap.includes('$\\frac{\\partial A}{\\partial t} + \\frac{\\partial Q}{\\partial x}$ against $q_{l}$'), 'caption: ' + cap);
      const tex = [...cap.matchAll(/\$([^$]+)\$/g)].map(m => m[1]);
      A(tex.length === 2 && tex.every(t => { try { window.katex.renderToString(t, { throwOnError: true }); return true; } catch { return false; } }), 'KaTeX reads the caption math');
    } finally { await app.docs.close(d.id, { force: true }); if (prev && app.docs.get(prev.id)) app.docs.activate(prev.id); app.setMode(m0); await sleep(150); }
  });
  app.tests?.register?.('graph: an equation is drawn, sliders move it, and Insert as figure adds a numbered figure', async () => {
    try { await E().engine(); } catch { return; }
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const M = 'Q = \\frac{1}{n} b y \\left(\\frac{b y}{b + 2 y}\\right)^{2/3} S^{1/2}';
    const text = '# Rating curve\n\n$$\n' + M + '\n$$ {#eq:rating}\n\nwhere $Q$ is the discharge (m³/s), $n$ Manning\'s roughness (s/m^{1/3}), $b$ the width (m), $y$ the depth (m) and $S$ the slope (-).\n\n| y (m) | Q (m³/s) | n | b | S |\n|---|---|---|---|---|\n| 0.5 | 2.1 | 0.03 | 4 | 0.001 |\n| 1.0 | 6.5 | 0.03 | 4 | 0.001 |\n| 1.5 | 12.4 | 0.03 | 4 | 0.001 |\n';
    const m0 = app.mode, prev = app.docs.active();
    const d = app.docs.create({ text, title: 'Graph test' });
    try {
      app.setMode('word'); await sleep(500);
      const el = [...document.querySelectorAll('#editorHost .mk-math.display')].find(x => x.getAttribute('data-tex') === M);
      A(el, 'the equation is on the page');
      const run = openGraph(el);
      let dlg = null; for (let i = 0; i < 100 && !(dlg && dlg.querySelector('.mk-gr-plot path')); i++) { await sleep(80); dlg = [...document.querySelectorAll('.dlg.show')].find(x => x.querySelector('.mk-gr')); }
      A(dlg && dlg.querySelector('.mk-gr-plot path') && dlg.querySelectorAll('.mk-gr-plot g circle').length === 3, 'curve and the 3 table points drawn: ' + (dlg ? dlg.querySelectorAll('.mk-gr-plot g circle').length + ' circles, ' + dlg.querySelectorAll('.mk-gr-plot circle').length + ' in all' : 'no dialog'));
      [...dlg.querySelectorAll('.mk-gr-xs .mk-mx-chip')].find(b => b.dataset.var === 'y')?.click(); await sleep(60);
      const d0 = dlg.querySelector('.mk-gr-plot path').getAttribute('d');
      const fam = dlg.querySelector('.mk-gr-fam'); fam.value = 'n'; fam.dispatchEvent(new Event('change')); await sleep(60);
      A(dlg.querySelectorAll('.mk-gr-plot path').length === 3, 'three curves for several values of n');
      try { await mk.invoke('smoke-shot', 'graph'); } catch {}
      fam.value = ''; fam.dispatchEvent(new Event('change')); await sleep(40);
      const rg = dlg.querySelector('.mk-gr-val input[type=range]'); rg.value = String(+rg.max * 0.9); rg.dispatchEvent(new Event('input')); await sleep(40);
      A(dlg.querySelector('.mk-gr-plot path').getAttribute('d') !== d0, 'a slider moves the curve');
      [...dlg.querySelectorAll('.dlg-foot .btn')].find(b => b.classList.contains('primary')).click();
      A(await run, 'inserted');
      A(/!\[\$Q\$ against \$y\$, from @eq:rating\]\((?:data:image\/svg\+xml;base64,|[^)]*graph-rating\.svg)[^)]*\)\{#fig:graph-rating\}/.test(d.text), 'a numbered figure under the equation: ' + JSON.stringify(d.text.slice(d.text.indexOf('!['), d.text.indexOf('![') + 120)));
      // an unsaved document keeps the graph inside the file (data:image/svg+xml): it must show as a picture, not as text
      const html = (await app.render('![g](data:image/svg+xml;base64,PHN2Zy8+)')).html || '';
      A(/<img[^>]+src="data:image\/svg\+xml/.test(html), 'an SVG kept in the file shows as a picture: ' + html.slice(0, 160));
    } finally { await app.docs.close(d.id, { force: true }); if (prev && app.docs.get(prev.id)) app.docs.activate(prev.id); app.setMode(m0); await sleep(150); }
  });
})();
