// Markooj — Save figures, equations and diagrams as pictures (PLAN-v6 item 95).
// Right-click a picture, an equation or a Mermaid diagram on the page → Save as picture…, or Save all figures… for every
// one in the document. Formats: SVG (diagrams and SVG pictures, vector), PDF (vector), PNG, JPEG, TIFF and EPS (pictures
// at the DPI you choose; EPS holds a picture, since Markooj has no vector EPS converter). Settings: DPI, scale,
// background (white or transparent), JPEG quality, color or grayscale; they are remembered.
// How: the figure is drawn alone in a hidden window at its final pixel size (main: figure-capture / figure-pdf).
// A transparent background is made exactly from two drawings, on white and on black. Diagrams are drawn again in the
// light theme, equations in black, so a picture never carries the dark screen theme.
(function () {
  'use strict';
  const app = window.app, mk = app.mk;
  const toast = (m, o) => app.ui?.toast?.(m, o);
  const FORMATS = [
    { id: 'png', label: 'PNG', ext: 'png', raster: true, alpha: true },
    { id: 'jpeg', label: 'JPEG', ext: 'jpg', raster: true },
    { id: 'tiff', label: 'TIFF', ext: 'tif', raster: true, alpha: true },
    { id: 'svg', label: 'SVG', ext: 'svg', vector: true, alpha: true },
    { id: 'pdf', label: 'PDF', ext: 'pdf', vector: true },
    { id: 'eps', label: 'EPS', ext: 'eps', raster: true },
  ];
  const DEFAULTS = { format: 'png', dpi: 300, scale: 100, background: 'white', quality: 92, gray: false };
  const opts = () => ({ ...DEFAULTS, ...(app.settings.get('figureExport', null) || {}) });

  // ---------- which figure ----------
  const PAGE = '.mk-page';
  function figureOf(t) {
    if (!t || !t.closest) return null;
    if (!t.closest(PAGE) || t.closest('[data-mk-ui]')) return null;
    const mm = t.closest('pre.mermaid'); if (mm && mm.querySelector('svg')) return { kind: 'diagram', el: mm, svg: mm.querySelector('svg') };
    const kd = t.closest('.katex-display'); if (kd) return { kind: 'equation', el: kd.querySelector('.katex') || kd };
    const k = t.closest('.katex'); if (k) return { kind: 'equation', el: k };
    const img = t.closest('img'); if (img && img.naturalWidth) return { kind: 'picture', el: img };
    return null;
  }
  function figuresIn(page) {
    const out = [];
    for (const el of page.querySelectorAll('pre.mermaid, .katex-display, img')) {
      if (el.matches('img') && (el.closest('.katex,[data-mk-ui]') || !el.naturalWidth)) continue;
      const f = figureOf(el.matches('.katex-display') ? (el.querySelector('.katex') || el) : el);
      if (f) out.push(f);
    }
    return out;
  }
  const isSvgPicture = f => f.kind === 'picture' && /\.svg(?:[?#]|$)|^data:image\/svg/i.test(f.el.currentSrc || f.el.src);
  const allowed = f => FORMATS.filter(x => x.id !== 'svg' || f.kind === 'diagram' || isSvgPicture(f)).map(x => x.id);

  // ---------- drawing ----------
  const cssUrl = rel => new URL(rel, document.baseURI).href;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  async function lightDiagram(f) {
    // the diagram again in the light theme (exports and prints are always light)
    const src = f.el.getAttribute('data-src'); if (!src || !app.decorate) return f.svg.outerHTML;
    const stage = document.createElement('div'); stage.className = 'mk-export-stage'; stage.style.cssText = 'position:fixed;left:-20000px;top:0;width:1600px';
    const pre = document.createElement('pre'); pre.className = 'mermaid'; pre.setAttribute('data-src', src); pre.textContent = src; stage.append(pre); document.body.append(stage);
    try { await app.decorate(stage, app.docs.active()); const s = pre.querySelector('svg'); return s ? s.outerHTML : f.svg.outerHTML; } finally { stage.remove(); }
  }
  // the figure alone as HTML at zoom z, and its size in CSS pixels (before zoom)
  async function pageFor(f, z, bg) {
    const PAD = f.kind === 'picture' ? 0 : 6;
    let inner, w, h;
    if (f.kind === 'picture') {
      w = f.el.naturalWidth; h = f.el.naturalHeight;
      inner = `<img src="${esc(f.el.currentSrc || f.el.src)}" style="display:block;width:${w}px;height:${h}px">`;
    } else if (f.kind === 'diagram') {
      const svgText = await lightDiagram(f);
      const r = f.svg.getBoundingClientRect(); w = Math.ceil(r.width); h = Math.ceil(r.height);
      inner = `<div style="width:${w}px;height:${h}px">${svgText.replace(/<svg\b/, `<svg width="${w}" height="${h}"`)}</div>`;
    } else {
      const r = f.el.getBoundingClientRect(); w = Math.ceil(r.width); h = Math.ceil(r.height);
      const size = getComputedStyle(f.el).fontSize;
      inner = `<div style="font-size:${size};white-space:nowrap">${f.el.outerHTML}</div>`;
    }
    const W = w + 2 * PAD, H = h + 2 * PAD;
    const html = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${esc(cssUrl('../node_modules/katex/dist/katex.min.css'))}">`
      + `<style>html,body{margin:0;padding:0;background:${bg};overflow:hidden}#f{zoom:${z};width:${W}px;height:${H}px;padding:${PAD}px;box-sizing:border-box;color:#000;font-family:"Segoe UI",system-ui,sans-serif}#f svg,#f img{max-width:none}</style></head>`
      + `<body><div id="f">${inner}</div></body></html>`;
    return { html, W, H };
  }
  const b64ToBytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
  const bytesToB64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  async function pixels(b64, W, H) {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H); // a high-DPI screen captures more pixels: back to the exact size
    return g.getImageData(0, 0, W, H);
  }
  async function raster(f, o) {
    const z = (f.kind === 'picture' ? 1 : o.dpi / 96) * o.scale / 100;
    const transparent = o.background === 'transparent' && FORMATS.find(x => x.id === o.format).alpha;
    const pw = await pageFor(f, z, '#ffffff');
    const W = Math.ceil(pw.W * z), H = Math.ceil(pw.H * z);
    if (W > 16000 || H > 16000) throw Object.assign(new Error(app.t('Choose a lower DPI or scale: this picture would be {width} × {height} pixels.', { width: W, height: H })), { mkUser: true });
    const white = await pixels(await mk.invoke('figure-capture', { html: pw.html, width: W, height: H, background: '#ffffff' }), W, H);
    if (transparent) {
      const pb = await pageFor(f, z, '#000000');
      const black = await pixels(await mk.invoke('figure-capture', { html: pb.html, width: W, height: H, background: '#000000' }), W, H);
      const a = white.data, k = black.data;
      for (let i = 0; i < a.length; i += 4) {
        const alpha = 255 - ((a[i] - k[i]) + (a[i + 1] - k[i + 1]) + (a[i + 2] - k[i + 2])) / 3;
        const al = Math.max(0, Math.min(255, alpha));
        if (al < 1) { a[i] = a[i + 1] = a[i + 2] = a[i + 3] = 0; continue; }
        for (let c = 0; c < 3; c++) a[i + c] = Math.max(0, Math.min(255, Math.round(k[i + c] * 255 / al)));
        a[i + 3] = Math.round(al);
      }
    }
    if (o.gray) { const a = white.data; for (let i = 0; i < a.length; i += 4) { const y = Math.round(0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2]); a[i] = a[i + 1] = a[i + 2] = y; } }
    return white;
  }

  // ---------- encoders ----------
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u, a = 0, b = u.length) => { let c = 0xffffffff; for (let i = a; i < b; i++) c = CRC[(c ^ u[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  async function canvasBytes(data, type, quality) {
    const c = document.createElement('canvas'); c.width = data.width; c.height = data.height; c.getContext('2d').putImageData(data, 0, 0);
    const blob = await new Promise(r => c.toBlob(r, type, quality));
    return new Uint8Array(await blob.arrayBuffer());
  }
  // PNG with its DPI (a pHYs chunk right after IHDR)
  function pngWithDpi(u, dpi) {
    const ppm = Math.round(dpi / 0.0254), chunk = new Uint8Array(21), dv = new DataView(chunk.buffer);
    dv.setUint32(0, 9); chunk.set([0x70, 0x48, 0x59, 0x73], 4); dv.setUint32(8, ppm); dv.setUint32(12, ppm); chunk[16] = 1;
    dv.setUint32(17, crc32(chunk, 4, 17));
    const at = 8 + 25; // signature + IHDR (4 + 4 + 13 + 4)
    const out = new Uint8Array(u.length + 21); out.set(u.subarray(0, at)); out.set(chunk, at); out.set(u.subarray(at), at + 21);
    return out;
  }
  // JPEG with its DPI (the JFIF header's density)
  function jpegWithDpi(u, dpi) {
    if (u[2] === 0xff && u[3] === 0xe0 && u[6] === 0x4a && u[7] === 0x46 && u[8] === 0x49 && u[9] === 0x46) { u[13] = 1; u[14] = dpi >> 8; u[15] = dpi & 255; u[16] = dpi >> 8; u[17] = dpi & 255; }
    return u;
  }
  // baseline TIFF, uncompressed: RGB, RGBA (unassociated alpha) or gray, with its DPI
  function tiff(data, dpi, gray, alpha) {
    const W = data.width, H = data.height, spp = gray ? 1 : alpha ? 4 : 3, px = W * H * spp;
    const tags = [];
    const T = (tag, type, count, value) => tags.push({ tag, type, count, value });
    const extra = []; // values that do not fit in 4 bytes: [offsetSlot, bytes]
    const nTags = alpha && !gray ? 14 : 13;
    const ifd = 8, ifdLen = 2 + nTags * 12 + 4, bpsOff = ifd + ifdLen, resOff = bpsOff + 8, data0 = resOff + 16;
    T(256, 4, 1, W); T(257, 4, 1, H);
    T(258, 3, spp, spp === 1 ? 8 : bpsOff);
    T(259, 3, 1, 1); T(262, 3, 1, gray ? 1 : 2); T(273, 4, 1, data0); T(277, 3, 1, spp); T(278, 4, 1, H); T(279, 4, 1, px);
    T(282, 5, 1, resOff); T(283, 5, 1, resOff + 8); T(284, 3, 1, 1); T(296, 3, 1, 2);
    if (alpha && !gray) T(338, 3, 1, 2);
    tags.sort((a, b) => a.tag - b.tag);
    const buf = new Uint8Array(data0 + px), dv = new DataView(buf.buffer);
    buf.set([0x49, 0x49, 42, 0]); dv.setUint32(4, ifd, true);
    dv.setUint16(ifd, tags.length, true);
    tags.forEach((t, i) => {
      const o = ifd + 2 + i * 12; dv.setUint16(o, t.tag, true); dv.setUint16(o + 2, t.type, true); dv.setUint32(o + 4, t.count, true);
      if (t.type === 3 && t.count === 1) dv.setUint16(o + 8, t.value, true); else dv.setUint32(o + 8, t.value, true);
    });
    dv.setUint32(ifd + 2 + tags.length * 12, 0, true);
    for (let i = 0; i < 4; i++) dv.setUint16(bpsOff + i * 2, 8, true);
    dv.setUint32(resOff, dpi, true); dv.setUint32(resOff + 4, 1, true); dv.setUint32(resOff + 8, dpi, true); dv.setUint32(resOff + 12, 1, true);
    const a = data.data; let j = data0;
    for (let i = 0; i < a.length; i += 4) {
      if (gray) buf[j++] = a[i];
      else { buf[j++] = a[i]; buf[j++] = a[i + 1]; buf[j++] = a[i + 2]; if (alpha) buf[j++] = a[i + 3]; }
    }
    void extra;
    return buf;
  }
  // EPS (Level 2) holding the picture, sized for the DPI; transparent parts become white
  function eps(data, dpi, gray) {
    const W = data.width, H = data.height, wpt = W * 72 / dpi, hpt = H * 72 / dpi;
    const head = `%!PS-Adobe-3.0 EPSF-3.0\n%%BoundingBox: 0 0 ${Math.ceil(wpt)} ${Math.ceil(hpt)}\n%%HiResBoundingBox: 0 0 ${wpt.toFixed(3)} ${hpt.toFixed(3)}\n%%Creator: Markooj\n%%LanguageLevel: 2\n%%Pages: 1\n%%EndComments\n`
      + `gsave\n${wpt.toFixed(3)} ${hpt.toFixed(3)} scale\n/Device${gray ? 'Gray' : 'RGB'} setcolorspace\n`
      + `<< /ImageType 1 /Width ${W} /Height ${H} /BitsPerComponent 8 /Decode [${gray ? '0 1' : '0 1 0 1 0 1'}] /ImageMatrix [${W} 0 0 -${H} 0 ${H}] /DataSource currentfile /ASCIIHexDecode filter >> image\n`;
    const HEX = '0123456789abcdef', a = data.data, spp = gray ? 1 : 3;
    const body = new Uint8Array(W * H * spp * 2 + Math.ceil(W * H * spp / 40) + 2); let j = 0, n = 0;
    const put = v => { body[j++] = HEX.charCodeAt(v >> 4); body[j++] = HEX.charCodeAt(v & 15); if (++n % 40 === 0) body[j++] = 10; };
    for (let i = 0; i < a.length; i += 4) {
      const al = a[i + 3] / 255, mix = c => Math.round(c * al + 255 * (1 - al));
      if (gray) put(mix(a[i])); else { put(mix(a[i])); put(mix(a[i + 1])); put(mix(a[i + 2])); }
    }
    body[j++] = 62; body[j++] = 10; // ">" ends the hex data
    const tail = 'grestore\nshowpage\n%%EOF\n';
    const enc = new TextEncoder(), h = enc.encode(head), t = enc.encode(tail);
    const out = new Uint8Array(h.length + j + t.length); out.set(h); out.set(body.subarray(0, j), h.length); out.set(t, h.length + j);
    return out;
  }
  async function svgBytes(f, o) {
    let text;
    if (f.kind === 'diagram') text = await lightDiagram(f);
    else { const r = await fetch(f.el.currentSrc || f.el.src); text = await r.text(); }
    if (!/xmlns=/.test(text)) text = text.replace(/<svg\b/, '<svg xmlns="http://www.w3.org/2000/svg"');
    if (f.kind === 'diagram') {
      const r = f.svg.getBoundingClientRect(), w = Math.ceil(r.width * o.scale / 100), h = Math.ceil(r.height * o.scale / 100);
      text = text.replace(/<svg\b([^>]*)>/, (all, attrs) => '<svg' + attrs.replace(/\s(width|height)="[^"]*"/g, '').replace(/\sstyle="[^"]*max-width[^"]*"/, '') + ` width="${w}" height="${h}">`);
      if (o.background === 'white') text = text.replace(/(<svg\b[^>]*>)/, '$1<rect width="100%" height="100%" fill="#ffffff"/>');
    }
    if (o.gray) text = text.replace(/(<svg\b[^>]*>)/, '$1<defs><filter id="mk-gray"><feColorMatrix type="saturate" values="0"/></filter></defs>').replace(/<svg\b([^>]*)>/, '<svg$1 filter="url(#mk-gray)">');
    return new TextEncoder().encode('<?xml version="1.0" encoding="UTF-8"?>\n' + text.replace(/^<\?xml[^>]*>\s*/, ''));
  }
  async function encode(f, o) {
    if (o.format === 'svg') return svgBytes(f, o);
    if (o.format === 'pdf') {
      const z = o.scale / 100, pg = await pageFor(f, z, '#ffffff');
      return b64ToBytes(await mk.invoke('figure-pdf', { html: pg.html.replace('</style>', o.gray ? '#f{filter:grayscale(1)}</style>' : '</style>'), width: pg.W * z, height: pg.H * z }));
    }
    const data = await raster(f, o);
    if (o.format === 'png') return pngWithDpi(await canvasBytes(data, 'image/png'), o.dpi);
    if (o.format === 'jpeg') { for (let i = 0; i < data.data.length; i += 4) { const al = data.data[i + 3] / 255; for (let c = 0; c < 3; c++) data.data[i + c] = Math.round(data.data[i + c] * al + 255 * (1 - al)); data.data[i + 3] = 255; } return jpegWithDpi(await canvasBytes(data, 'image/jpeg', o.quality / 100), o.dpi); }
    if (o.format === 'tiff') return tiff(data, o.dpi, o.gray, o.background === 'transparent');
    return eps(data, o.dpi, o.gray);
  }

  // ---------- the options window ----------
  function nameFor(f, i) {
    const fig = f.el.closest('figure'), cap = fig && fig.querySelector('figcaption');
    const base = cap ? cap.textContent : f.kind === 'equation' ? (f.el.closest('.katex-display')?.querySelector('.tag')?.textContent || '') : (f.el.getAttribute?.('alt') || '');
    const word = { picture: app.t('Figure'), equation: app.t('Equation'), diagram: app.t('Diagram') }[f.kind];
    const clean = String(base).replace(/[\\/:*?"<>|\n\r\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
    return clean || (i != null ? `${word} ${i + 1}` : word);
  }
  function optionsDialog(title, allowedFormats) {
    const o = opts(); if (!allowedFormats.includes(o.format)) o.format = allowedFormats.includes('png') ? 'png' : allowedFormats[0];
    const body = document.createElement('div'); body.className = 'mk-fx';
    const row = (label, ctl, cls) => { const r = document.createElement('label'); r.className = 'mk-fx-row' + (cls ? ' ' + cls : ''); const s = document.createElement('span'); s.textContent = label; r.append(s, ctl); body.append(r); return r; };
    const sel = (items, v) => { const s = document.createElement('select'); s.className = 'mk-fx-in'; for (const [val, lab] of items) { const op = document.createElement('option'); op.value = val; op.textContent = lab; s.append(op); } s.value = String(v); return s; };
    const fmt = sel(FORMATS.filter(x => allowedFormats.includes(x.id)).map(x => [x.id, x.label]), o.format);
    const dpi = sel([[72, '72'], [96, '96'], [150, '150'], [300, '300'], [600, '600']].map(([v, l]) => [v, l + ' DPI']).concat([['custom', app.t('Other…')]]), [72, 96, 150, 300, 600].includes(o.dpi) ? o.dpi : 'custom');
    const dpiN = document.createElement('input'); dpiN.type = 'number'; dpiN.min = '30'; dpiN.max = '2400'; dpiN.className = 'mk-fx-in mk-fx-num'; dpiN.value = String(o.dpi);
    const dpiBox = document.createElement('span'); dpiBox.className = 'mk-fx-pair'; dpiBox.append(dpi, dpiN);
    const scale = document.createElement('input'); scale.type = 'number'; scale.min = '10'; scale.max = '800'; scale.step = '10'; scale.className = 'mk-fx-in mk-fx-num'; scale.value = String(o.scale);
    const bg = sel([['white', app.t('White')], ['transparent', app.t('Transparent')]], o.background);
    const q = document.createElement('input'); q.type = 'range'; q.min = '50'; q.max = '100'; q.value = String(o.quality); q.className = 'mk-fx-range';
    const qv = document.createElement('b'); const qBox = document.createElement('span'); qBox.className = 'mk-fx-pair'; qBox.append(q, qv);
    const color = sel([['color', app.t('Color')], ['gray', app.t('Grayscale')]], o.gray ? 'gray' : 'color');
    row(app.t('Format'), fmt);
    const rDpi = row(app.t('Resolution'), dpiBox);
    row(app.t('Size (%)'), scale);
    const rBg = row(app.t('Background'), bg);
    const rQ = row(app.t('JPEG quality'), qBox);
    row(app.t('Colors'), color);
    const note = document.createElement('p'); note.className = 'mk-fx-note'; body.append(note);
    const read = () => ({ format: fmt.value, dpi: Math.max(30, Math.min(2400, Number(dpi.value === 'custom' ? dpiN.value : dpi.value) || 300)), scale: Math.max(10, Math.min(800, Number(scale.value) || 100)), background: bg.value, quality: Number(q.value), gray: color.value === 'gray' });
    const sync = () => {
      const f = FORMATS.find(x => x.id === fmt.value);
      rDpi.hidden = !f.raster; dpiN.hidden = dpi.value !== 'custom';
      rBg.hidden = !f.alpha && fmt.value !== 'svg'; if (!f.alpha && bg.value === 'transparent') bg.value = 'white';
      rQ.hidden = fmt.value !== 'jpeg'; qv.textContent = q.value;
      note.textContent = fmt.value === 'eps' ? app.t('EPS holds a picture at the chosen resolution. For sharp lines at any size, choose PDF or SVG.')
        : fmt.value === 'pdf' ? app.t('PDF keeps text and lines sharp at any size: a good choice for journals and LaTeX.')
          : fmt.value === 'svg' ? app.t('SVG keeps the diagram sharp at any size and can be edited in Inkscape or Illustrator.')
            : app.t('Pictures print at their size when the DPI is right: 300 DPI for papers and print, 150 for slides, 96 for screens.');
    };
    for (const c of [fmt, dpi, bg, q]) c.addEventListener('input', sync);
    sync();
    return app.ui.dialog({ title, icon: 'image', body, buttons: [{ label: app.t('Cancel'), value: null }, { label: app.t('Save…'), value: () => read(), primary: true }] })
      .then(v => { if (v && typeof v === 'object') app.settings.set('figureExport', v); return v && typeof v === 'object' ? v : null; });
  }

  // ---------- commands ----------
  let lastFigure = null, lastPage = null;
  document.addEventListener('contextmenu', e => {
    const f = figureOf(e.target); if (!f) return;
    lastFigure = f; lastPage = e.target.closest(PAGE);
    e.preventDefault(); e.stopPropagation();
    const label = { picture: app.t('Save picture as…'), equation: app.t('Save equation as picture…'), diagram: app.t('Save diagram as picture…') }[f.kind];
    // equations also get the math items (math-engine.js): Math with this equation…, Check units, Python function…
    app.ui.contextMenu(e, [...(app.mathEngine?.menuItems?.(f) || []).slice(1), ...(f.kind === 'equation' ? [{ sep: 1 }] : []), { label, icon: 'image', run: () => saveOne(f) }, { label: app.t('Save all figures…'), icon: 'folder', run: () => saveAll(lastPage) }]);
  }, true);
  async function saveOne(f = lastFigure) {
    if (!f) { toast(app.t('Right-click a picture, an equation or a diagram on the page, then choose Save as picture.'), { kind: 'info' }); return false; }
    const o = await optionsDialog(app.t('Save as picture'), allowed(f)); if (!o) return false;
    const fmt = FORMATS.find(x => x.id === o.format);
    const doc = app.docs.active(), dir = app.project?.dirFor?.(doc) || null;
    const name = nameFor(f) + '.' + fmt.ext;
    let file = null;
    try { file = await mk.invoke('save-dialog', { title: app.t('Save as picture'), defaultPath: dir ? dir + (dir.includes('\\') ? '\\' : '/') + name : name, filters: [{ name: fmt.label, extensions: [fmt.ext] }], kind: 'pictures' }); } catch (e) { app.ui.fail?.(e); return false; }
    if (!file) return false;
    try {
      const bytes = await encode(f, o);
      await mk.invoke('figure-write', { file, data: bytesToB64(bytes) });
      toast(app.t('Saved {name}', { name: file.split(/[\\/]/).pop() }), { kind: 'ok', actions: [{ label: app.t('Show in folder'), run: () => mk.invoke('reveal', file) }] });
      return file;
    } catch (e) { app.ui.fail?.(e, { lead: e.mkUser ? e.message : app.t('Try a lower DPI or another format, then save again.') }); return false; }
  }
  async function saveAll(page = lastPage || document.querySelector('#editorHost ' + PAGE) || document.querySelector(PAGE)) {
    const list = page ? figuresIn(page) : [];
    if (!list.length) { toast(app.t('This document has no pictures, equations or diagrams to save.'), { kind: 'info' }); return 0; }
    const o = await optionsDialog(app.tn('Save all {count} figures', list.length), FORMATS.map(x => x.id)); if (!o) return 0;
    let dir = null;
    try { dir = await mk.invoke('pick-folder', { title: app.t('Choose a folder for the pictures'), defaultPath: app.project?.dirFor?.(app.docs.active()) || undefined }); } catch {}
    if (!dir) return 0;
    let n = 0; const used = new Set(), skipped = [];
    for (const [i, f] of list.entries()) {
      const fo = { ...o }; if (!allowed(f).includes(fo.format)) { fo.format = fo.format === 'svg' ? 'pdf' : 'png'; skipped.push(nameFor(f, i)); }
      const fmt = FORMATS.find(x => x.id === fo.format);
      let base = nameFor(f, i), k = 2; while (used.has(base.toLowerCase())) base = nameFor(f, i) + ' (' + (k++) + ')'; used.add(base.toLowerCase());
      try { await mk.invoke('figure-write', { file: dir + (dir.includes('\\') ? '\\' : '/') + base + '.' + fmt.ext, data: bytesToB64(await encode(f, fo)) }); n++; }
      catch (e) { console.warn('figure', e); }
    }
    toast(app.tn('{count} figures saved in {folder}.', n, { folder: dir }) + (skipped.length ? ' ' + app.t('Equations and pictures that cannot be SVG were saved as PDF.') : ''), { kind: n === list.length ? 'ok' : 'warn', actions: [{ label: app.t('Open folder'), run: () => mk.invoke('open-folder', dir) }] });
    return n;
  }
  app.commands.register('pictures.saveAsPicture', { label: app.tm('Save as picture…'), icon: 'image', category: app.tm('Insert'), description: app.tm('Save the picture, equation or diagram you right-clicked as PNG, JPEG, TIFF, SVG, PDF or EPS, at the DPI you choose.'), run: () => saveOne() });
  app.commands.register('pictures.saveAllFigures', { label: app.tm('Save all figures…'), icon: 'image', category: app.tm('Insert'), description: app.tm('Save every picture, equation and diagram in this document as picture files in one folder.'), run: () => saveAll() });

  const st = document.createElement('style');
  st.textContent = '.mk-fx{display:flex;flex-direction:column;gap:10px;min-width:380px}.mk-fx-row{display:grid;grid-template-columns:130px 1fr;align-items:center;gap:12px;font-size:13px}.mk-fx-row[hidden]{display:none}.mk-fx-in{font:inherit;padding:5px 8px;border-radius:7px;border:.5px solid var(--line);background:var(--surface);color:var(--text)}.mk-fx-num{width:90px}.mk-fx-pair{display:flex;align-items:center;gap:8px}.mk-fx-range{flex:1}.mk-fx-note{margin:4px 0 0;font-size:12px;color:var(--text-2);line-height:1.45}';
  document.head.append(st);

  app.figureExport = { saveOne, saveAll, encode, figuresIn, figureOf, _tiff: tiff, _eps: eps, _pngWithDpi: pngWithDpi };

  // ---------- tests ----------
  const A = app.assert || ((c, m) => { if (!c) throw new Error(m); });
  app.tests?.register?.('figures: an equation, a diagram and a picture save as PNG (with DPI), JPEG, TIFF, EPS, PDF and SVG', async () => {
    const shot = await mk.invoke('smoke-shot', 'figures-before').catch(() => null); if (!shot) return; // needs the test folder
    const dir = shot.replace(/[\\/][^\\/]*$/, ''), sep = dir.includes('\\') ? '\\' : '/';
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:0;top:0;width:700px;opacity:0;pointer-events:none';
    const page = document.createElement('article'); page.className = 'mk-page'; host.append(page); document.body.append(host);
    const PNG1 = 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR42mP8z8Dwn4GBgYGJgYGBAQAOBAEBZxvXGAAAAABJRU5ErkJggg==';
    const text = '$$Q = \\frac{1}{n} A R^{2/3} S^{1/2}$$\n\n```mermaid\ngraph LR\n  A[Inflow] --> B[Reach] --> C[Outflow]\n```\n\n![Flume](data:image/png;base64,' + PNG1 + ')\n';
    try {
      const d = { id: 'fig-test', text, kind: 'markdown', meta: {} };
      const r = await app.render(text, { doc: d }); page.innerHTML = r.html; await app.decorate(page, d);
      for (let i = 0; i < 40 && !page.querySelector('pre.mermaid svg'); i++) await new Promise(res => setTimeout(res, 50));
      const figs = figuresIn(page);
      A(figs.map(f => f.kind).join(',') === 'equation,diagram,picture', 'three figures in order: ' + figs.map(f => f.kind).join(','));
      const [eq, dg, pic] = figs;
      const png = await encode(eq, { ...DEFAULTS, format: 'png', dpi: 300 });
      A(png[0] === 0x89 && String.fromCharCode(...png.subarray(37, 41)) === 'pHYs', 'PNG carries its DPI (pHYs)');
      const w = new DataView(png.buffer).getUint32(16); A(w > 100, 'a 300 DPI equation is wide: ' + w + ' px');
      const tr = await encode(eq, { ...DEFAULTS, format: 'png', dpi: 96, background: 'transparent' });
      A(tr.length > 100, 'transparent PNG');
      const jpg = await encode(dg, { ...DEFAULTS, format: 'jpeg', dpi: 150, quality: 85 }); A(jpg[0] === 0xff && jpg[1] === 0xd8, 'JPEG');
      const tif = await encode(pic, { ...DEFAULTS, format: 'tiff', dpi: 300, gray: true }); A(tif[0] === 0x49 && tif[2] === 42, 'TIFF');
      const ep = new TextDecoder().decode((await encode(eq, { ...DEFAULTS, format: 'eps', dpi: 150 })).subarray(0, 40)); A(/^%!PS-Adobe-3\.0 EPSF-3\.0/.test(ep), 'EPS header');
      const pdf = new TextDecoder().decode((await encode(eq, { ...DEFAULTS, format: 'pdf' })).subarray(0, 5)); A(pdf === '%PDF-', 'PDF');
      const svg = new TextDecoder().decode(await encode(dg, { ...DEFAULTS, format: 'svg' })); A(/<svg[^>]+xmlns=/.test(svg) && /Inflow/.test(svg), 'diagram SVG keeps its text');
      A(!allowed(eq).includes('svg') && allowed(dg).includes('svg'), 'SVG only for diagrams and SVG pictures');
      const out = dir + sep + 'figure-equation.png';
      await mk.invoke('figure-write', { file: out, data: bytesToB64(png) });
      A(true, 'written ' + out);
    } finally { host.remove(); }
  });
})();
