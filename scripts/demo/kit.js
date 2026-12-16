// Demo kit for feature videos (dev only, injected by main.js with --demo). Not part of the app.
// window.demo: a drawn cursor, click ripples, short captions, title and end cards, key chips, typing.
(() => {
  if (window.demo) return;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const css = `
  body.mk-demo .toast{display:none!important}
  #mkDemo{position:fixed;inset:0;z-index:2147483647;pointer-events:none;font-family:"Segoe UI Variable Display","Segoe UI",system-ui,sans-serif}
  #mkDemo .cur{position:absolute;left:0;top:0;width:30px;height:30px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35));transition:transform .08s}
  #mkDemo .cur.down svg{transform:scale(.86);transform-origin:4px 3px}
  #mkDemo .rip{position:absolute;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;border:3px solid #2f6fed;animation:mkrip .55s ease-out forwards}
  @keyframes mkrip{from{transform:scale(.4);opacity:.9}to{transform:scale(3.2);opacity:0}}
  #mkDemo .cap{position:absolute;left:50%;bottom:44px;transform:translate(-50%,16px);opacity:0;transition:opacity .35s,transform .35s;display:flex;align-items:center;gap:14px;
    max-width:78%;padding:13px 26px 13px 14px;border-radius:16px;background:rgba(15,23,42,.92);color:#fff;font-size:23px;font-weight:500;line-height:1.3;box-shadow:0 10px 30px rgba(0,0,0,.28)}
  #mkDemo .cap.on{opacity:1;transform:translate(-50%,0)}
  #mkDemo .cap .n{flex:none;width:34px;height:34px;border-radius:50%;background:#2f6fed;display:grid;place-items:center;font-size:17px;font-weight:700}
  #mkDemo .cap .n.i{background:#16a34a}
  #mkDemo .keys{position:absolute;right:40px;top:28px;display:flex;gap:8px;opacity:0;transition:opacity .25s}
  #mkDemo .keys.on{opacity:1}
  #mkDemo .keys kbd{font:600 20px "Segoe UI",system-ui;color:#0f172a;background:#fff;border:1px solid #cbd5e1;border-bottom-width:3px;border-radius:9px;padding:6px 14px;box-shadow:0 6px 16px rgba(0,0,0,.18)}
  #mkDemo .ring{position:absolute;border-radius:12px;box-shadow:0 0 0 3px #2f6fed,0 0 0 9999px rgba(15,23,42,.28);transition:all .45s cubic-bezier(.2,.8,.2,1);opacity:0}
  #mkDemo .ring.on{opacity:1}
  #mkDemo .card{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;color:#fff;text-align:center;opacity:0;transition:opacity .6s;
    background:radial-gradient(1200px 700px at 30% 20%,#2f6fed 0%,#1e3a8a 45%,#0b1020 100%)}
  #mkDemo .card.on{opacity:1}
  #mkDemo .card img{width:112px;height:112px;border-radius:24px;box-shadow:0 14px 40px rgba(0,0,0,.35)}
  #mkDemo .card h1{margin:6px 0 0;font-size:58px;font-weight:700;letter-spacing:-.5px;max-width:80%}
  #mkDemo .card p{margin:0;font-size:26px;opacity:.88;max-width:70%}
  #mkDemo .card .tags{display:flex;gap:10px;margin-top:10px}
  #mkDemo .card .tags span{font-size:18px;padding:6px 14px;border-radius:999px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.25)}
  #mkDemo .card .url{margin-top:16px;font-size:24px;font-weight:600;padding:10px 22px;border-radius:12px;background:#fff;color:#1e3a8a}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.append(st); document.body.classList.add('mk-demo');
  const root = document.createElement('div'); root.id = 'mkDemo'; document.body.append(root);
  const cur = document.createElement('div'); cur.className = 'cur';
  cur.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M4 2.5v17.2l4.6-4.3 2.9 6.6 3-1.3-2.9-6.5H18L4 2.5z" fill="#fff" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  root.append(cur);
  const cap = document.createElement('div'); cap.className = 'cap'; root.append(cap);
  const keys = document.createElement('div'); keys.className = 'keys'; root.append(keys);
  const ring = document.createElement('div'); ring.className = 'ring'; root.append(ring);
  let x = innerWidth * 0.6, y = innerHeight * 0.6;
  const place = () => { cur.style.transform = `translate(${x - 4}px,${y - 3}px)`; };
  place();

  const D = window.demo = { sleep };
  D.logo = new URL('../build/icon.png', location.href).href;
  D.rect = el => el.getBoundingClientRect();
  D.find = (sel, text, scope = document) => [...scope.querySelectorAll(sel)].find(e => e.offsetParent !== null && (text == null || (text instanceof RegExp ? text.test(e.textContent) : e.textContent.trim() === text)));
  D.wait = async (fn, ms = 20000) => { const t0 = Date.now(); for (;;) { const v = fn(); if (v) return v; if (Date.now() - t0 > ms) throw new Error('demo: timed out waiting'); await sleep(60); } };
  D.move = (tx, ty, ms) => new Promise(res => {
    const x0 = x, y0 = y, dist = Math.hypot(tx - x0, ty - y0);
    ms = ms ?? Math.min(1100, 380 + dist * 0.75);
    const t0 = performance.now();
    const step = now => { const t = Math.min(1, (now - t0) / ms), k = ease(t); x = x0 + (tx - x0) * k; y = y0 + (ty - y0) * k; place(); if (t < 1) requestAnimationFrame(step); else res(); };
    requestAnimationFrame(step);
  });
  D.to = (el, o = {}) => { const r = D.rect(el); return D.move(r.left + (o.fx ?? 0.5) * r.width + (o.dx || 0), r.top + (o.fy ?? 0.5) * r.height + (o.dy || 0), o.ms); };
  D.ripple = () => { const r = document.createElement('div'); r.className = 'rip'; r.style.left = x + 'px'; r.style.top = y + 'px'; root.append(r); setTimeout(() => r.remove(), 700); };
  D.click = async (el, o = {}) => {
    await D.to(el, o); await sleep(o.pause ?? 180);
    cur.classList.add('down'); D.ripple(); await sleep(110); cur.classList.remove('down');
    const opt = { bubbles: true, cancelable: true, clientX: x, clientY: y, button: o.right ? 2 : 0, view: window };
    const target = document.elementFromPoint(x, y) || el;
    const hit = el.contains(target) ? target : el;
    if (o.right) { hit.dispatchEvent(new MouseEvent('mousedown', opt)); hit.dispatchEvent(new MouseEvent('mouseup', opt)); hit.dispatchEvent(new MouseEvent('contextmenu', opt)); }
    else { hit.dispatchEvent(new PointerEvent('pointerdown', opt)); hit.dispatchEvent(new MouseEvent('mousedown', opt)); hit.dispatchEvent(new PointerEvent('pointerup', opt)); hit.dispatchEvent(new MouseEvent('mouseup', opt)); hit.click(); }
    await sleep(o.after ?? 350);
  };
  // a caption at the bottom: n = step number (or 'i' for a tip), text short
  D.say = async (text, o = {}) => {
    cap.classList.remove('on'); await sleep(cap.textContent ? 260 : 0);
    cap.innerHTML = (o.n != null ? `<span class="n${o.n === 'i' ? ' i' : ''}">${o.n === 'i' ? '✓' : o.n}</span>` : '') + `<span></span>`;
    cap.lastChild.textContent = text; if (o.n == null) cap.style.paddingLeft = '26px'; else cap.style.paddingLeft = '';
    cap.classList.add('on'); await sleep(o.hold ?? 1600);
  };
  D.hush = async () => { cap.classList.remove('on'); await sleep(300); cap.textContent = ''; };
  D.keys = async (list, ms = 1300) => { keys.innerHTML = list.map(k => `<kbd>${k}</kbd>`).join('<span style="color:#fff;font:600 20px Segoe UI;align-self:center">+</span>'); keys.classList.add('on'); await sleep(ms); keys.classList.remove('on'); };
  D.ring = (el, pad = 8) => { if (!el) { ring.classList.remove('on'); return; } const r = D.rect(el); Object.assign(ring.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + 2 * pad + 'px', height: r.height + 2 * pad + 'px' }); ring.classList.add('on'); };
  D.card = async (o) => {
    const c = document.createElement('div'); c.className = 'card';
    c.innerHTML = `<img src="${D.logo}" alt=""><h1></h1>${o.sub ? '<p></p>' : ''}${o.tags ? '<div class="tags">' + o.tags.map(() => '<span></span>').join('') + '</div>' : ''}${o.url ? '<div class="url"></div>' : ''}`;
    c.querySelector('h1').textContent = o.title; if (o.sub) c.querySelector('p').textContent = o.sub;
    if (o.tags) [...c.querySelectorAll('.tags span')].forEach((s, i) => { s.textContent = o.tags[i]; });
    if (o.url) c.querySelector('.url').textContent = o.url;
    root.append(c);
    if (o.instant) c.classList.add('on'); else { await sleep(30); c.classList.add('on'); await sleep(650); }
    return { el: c, hide: async () => { c.classList.remove('on'); await sleep(650); c.remove(); } };
  };
  // type into the focused field or editor, at a human pace
  D.type = async (text, o = {}) => {
    const cps = o.cps || 16;
    for (const ch of text) {
      const a = document.activeElement;
      if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) { a.value += ch; a.dispatchEvent(new Event('input', { bubbles: true })); }
      else document.execCommand('insertText', false, ch);
      await sleep(1000 / cps * (ch === ' ' ? 0.6 : 0.8 + Math.random() * 0.5));
    }
  };
  // move a range slider smoothly from its value to a target
  D.slide = async (input, to, ms = 1600) => {
    const from = +input.value, t0 = performance.now(), r = D.rect(input), min = +input.min, max = +input.max;
    const px = v => r.left + ((v - min) / (max - min)) * r.width;
    await D.move(px(from), r.top + r.height / 2); cur.classList.add('down');
    for (;;) {
      const t = Math.min(1, (performance.now() - t0) / ms), v = from + (to - from) * ease(t);
      input.value = String(v); input.dispatchEvent(new Event('input', { bubbles: true }));
      x = px(v); place();
      if (t >= 1) break; await sleep(33);
    }
    cur.classList.remove('down'); input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  D.rec = name => mk.invoke('demo-rec-start', name);
  D.stop = o => mk.invoke('demo-rec-stop', o || {});
  D.still = (name, o) => mk.invoke('demo-still', name, o || {});
  D.grab = () => mk.invoke('demo-grab');

  // ---- camera: zoom the whole app onto a region; the overlay (cursor, captions) stays at screen size
  const html = document.documentElement;
  let cam = { s: 1, tx: 0, ty: 0 };
  const applyCam = c => {
    html.style.transformOrigin = '0 0';
    html.style.transform = c.s === 1 && !c.tx && !c.ty ? '' : `translate(${c.tx}px,${c.ty}px) scale(${c.s})`;
    root.style.transformOrigin = '0 0';
    root.style.transform = html.style.transform ? `scale(${1 / c.s}) translate(${-c.tx}px,${-c.ty}px)` : '';
  };
  html.style.overflow = 'hidden';
  // el: element (or rect in screen px) to frame; s: zoom; null = back to the full view
  D.camera = (el, s = 1.6, ms = 900) => new Promise(res => {
    const W = innerWidth, H = innerHeight;
    let to = { s: 1, tx: 0, ty: 0 };
    if (el) {
      const r = el.getBoundingClientRect ? el.getBoundingClientRect() : el;
      // back to page coordinates (undo the current camera), then frame the center
      const cx = ((r.left + r.width / 2) - cam.tx) / cam.s, cy = ((r.top + r.height / 2) - cam.ty) / cam.s;
      to = { s, tx: Math.min(0, Math.max(W - W * s, W / 2 - cx * s)), ty: Math.min(0, Math.max(H - H * s, H / 2 - cy * s)) };
    }
    const from = { ...cam }, t0 = performance.now();
    const step = now => {
      const t = Math.min(1, (now - t0) / ms), k = ease(t);
      cam = { s: from.s + (to.s - from.s) * k, tx: from.tx + (to.tx - from.tx) * k, ty: from.ty + (to.ty - from.ty) * k };
      applyCam(cam); if (t < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });

  // ---- chapter tag, top left: "01  Writing that checks itself"
  const chap = document.createElement('div');
  chap.style.cssText = 'position:absolute;left:28px;top:118px;display:flex;align-items:center;gap:12px;padding:10px 20px 10px 10px;border-radius:14px;background:rgba(15,23,42,.92);color:#fff;font-size:21px;font-weight:600;box-shadow:0 10px 30px rgba(0,0,0,.25);transform:translateX(-120%);transition:transform .55s cubic-bezier(.2,.9,.2,1)';
  root.append(chap);
  D.chapter = async (n, text) => {
    if (chap.style.transform === 'translateX(0px)') { chap.style.transform = 'translateX(-120%)'; await sleep(450); }
    chap.innerHTML = `<span style="background:#facc15;color:#111;border-radius:9px;padding:4px 10px;font-weight:800">${n}</span><span></span>`;
    chap.lastChild.textContent = text; chap.style.transform = 'translateX(0px)'; await sleep(600);
  };
  D.chapterOff = async () => { chap.style.transform = 'translateX(-120%)'; await sleep(450); };

  // ---- kinetic title: words land one by one, then line up under the logo
  D.kinetic = async (words, o = {}) => {
    const c = document.createElement('div'); c.className = 'card on';
    c.style.transition = 'opacity .6s';
    c.innerHTML = '<div class="kw" style="position:relative;height:150px;width:100%"></div><div class="kl" style="display:flex;gap:26px;opacity:0;transition:opacity .5s"></div>';
    root.append(c);
    const box = c.querySelector('.kw'), line = c.querySelector('.kl');
    for (const [i, w] of words.entries()) {
      const s = document.createElement('div');
      s.textContent = w;
      s.style.cssText = `position:absolute;left:0;right:0;text-align:center;font-size:132px;font-weight:800;letter-spacing:-3px;color:${i === words.length - 1 ? '#facc15' : '#fff'};opacity:0;transform:scale(1.5);filter:blur(14px);transition:all .42s cubic-bezier(.2,.9,.25,1)`;
      box.append(s); await sleep(20);
      s.style.opacity = '1'; s.style.transform = 'scale(1)'; s.style.filter = 'blur(0)';
      await sleep(o.beat || 640);
      s.style.opacity = '0'; s.style.transform = 'scale(.8) translateY(-30px)';
    }
    await sleep(300); box.remove();
    line.innerHTML = `<img src="${D.logo}" style="width:96px;height:96px;border-radius:22px;box-shadow:0 14px 40px rgba(0,0,0,.35)"><div style="text-align:left"><div style="font-size:64px;font-weight:800;letter-spacing:-1px">${o.title || 'Markooj'}</div><div style="font-size:26px;opacity:.88">${o.sub || ''}</div></div>`;
    line.style.opacity = '1';
    await sleep(o.hold || 2400);
    c.classList.remove('on'); await sleep(650); c.remove();
  };

  // ---- a Product Hunt gallery image: headline on top, a framed crop of the app below (screen px of the grabbed shot)
  D.gallery = async (shot, focus, o) => {
    const W = innerWidth, H = innerHeight, maxW = 1240, maxH = 560;
    const s = Math.min(maxW / focus.w, maxH / focus.h);
    const g = document.createElement('div');
    g.style.cssText = 'position:fixed;inset:0;z-index:2147483646;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;background:radial-gradient(1100px 650px at 25% 15%,#2f6fed 0%,#1e3a8a 48%,#0b1020 100%);font-family:"Segoe UI Variable Display","Segoe UI",system-ui;color:#fff';
    g.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center">
      <span style="font-size:20px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#facc15">${o.eyebrow}</span>
      <span style="font-size:50px;font-weight:800;letter-spacing:-1px;line-height:1.08;max-width:1250px">${o.title}</span></div>
      <div style="width:${focus.w * s}px;height:${focus.h * s}px;border-radius:16px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.5);border:1px solid rgba(255,255,255,.25);background:url('${shot}') no-repeat;background-size:${W * s}px ${H * s}px;background-position:${-focus.x * s}px ${-focus.y * s}px"></div>`;
    document.body.append(g); cur.style.opacity = '0'; cap.style.opacity = '0'; chap.style.opacity = '0';
    await sleep(500);
    const file = await D.still(o.name, { w: 1270, h: 760 });
    g.remove(); cur.style.opacity = ''; cap.style.opacity = ''; chap.style.opacity = '';
    return file;
  };
})();
