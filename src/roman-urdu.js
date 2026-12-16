// Markooj — Roman Urdu to Urdu script as you type (owner: rtl; PLAN-v6 novelty N4).
//
// Many people write Urdu in Latin letters ("main ghar ja raha hun"). With View → Keyboard → Roman Urdu (or the
// keyboard chip in the status bar, or Alt+Q "Roman Urdu"), each word typed in Latin letters becomes Urdu script when
// the word ends (Space, Enter or a punctuation mark): "kitab " → "کتاب ". Backspace right after a word brings the Latin
// spelling back and keeps it; Ctrl+Z works too.
//
// How a word is chosen:
//   1. the Roman spellings in the Urdu language pack's word list (lexicon.json, column roman: "ke", "kay" → کے);
//   2. otherwise every way of writing the word with the pack's Roman letter map (roman.json: kh → خ or کھ, a → ا, ع,
//      آ, ہ or nothing inside a word, where Urdu leaves short vowels unwritten), kept only while it is the start of a
//      word in the word list; of the words found, the most common one wins (the list's counts);
//   3. otherwise a plain letter-by-letter spelling (short vowels left out inside the word).
// Without the Urdu pack only step 3 works (with the letter map below), and Markooj offers the pack once.
// English words that have no Roman Urdu spelling in the list ("computer", "the") and words with capitals inside
// ("iPhone", "NASA") stay as typed. Code, math, links and e-mail addresses are never changed.
(function () {
  'use strict';
  const app = window.app;
  if (!app) return;
  const A = app.assert || ((c, m) => { if (!c) throw new Error(m); });
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // the letter map of the Urdu pack (roman.json, format 2), for when the pack is not installed
  const MAP0 = { "'": ['ع', 'ء', 'ئ'], a: ['ا', 'ع', 'آ', 'ہ'], aa: ['آ', 'ا', 'عا'], ae: ['ئے', 'ے', 'اے'], ai: ['ے', 'ی', 'ای', 'ائی'], ao: ['اؤ', 'ؤ'], au: ['او', 'و'], ay: ['ے', 'ی'],
    b: ['ب'], bh: ['بھ'], c: ['ک', 'س'], ch: ['چ'], chh: ['چھ'], d: ['د', 'ڈ'], dh: ['دھ', 'ڈھ', 'ذ'], e: ['ے', 'ی', 'ای', 'ع'], ee: ['ی', 'ای', 'ئی'], ei: ['ئی', 'ی'], f: ['ف'],
    g: ['گ', 'غ'], gh: ['غ', 'گھ'], h: ['ہ', 'ح', 'ھ'], i: ['ی', 'ا', 'ع', 'ئ'], ia: ['یا'], ie: ['یے', 'ئے'], ii: ['ی'], j: ['ج'], jh: ['جھ'], k: ['ک', 'ق'], kh: ['خ', 'کھ'],
    l: ['ل'], m: ['م'], n: ['ن', 'ں'], ng: ['نگ', 'ں'], o: ['و', 'او', 'ع'], oo: ['و', 'او'], ou: ['و', 'او'], p: ['پ'], ph: ['پھ', 'ف'], q: ['ق'], r: ['ر', 'ڑ'], rh: ['ڑھ', 'رھ'],
    s: ['س', 'ص', 'ث'], sh: ['ش'], t: ['ت', 'ٹ', 'ط'], th: ['تھ', 'ٹھ', 'ث'], u: ['ا', 'و', 'ع'], ui: ['وئی'], v: ['و'], w: ['و'], x: ['کس', 'خ'], y: ['ی', 'ے'], z: ['ز', 'ذ', 'ض', 'ظ'], zh: ['ژ'] };
  const PUNCT = { '.': '۔', ',': '،', '?': '؟', ';': '؛' };
  const SHORT = new Set(['a', 'i', 'u', 'e']);
  const LONG_END = /(aa|ee|ii|oo|ai|ei|e|o|ou|au)$/;
  const AR = /[؀-ۿ]/;

  let on = app.settings.get('keyboard.romanUrdu', false) === true;
  let data = null, loading = null, offered = false;
  let last = null;      // the word just changed: { target, urdu, roman, trig }
  let keep = null;      // a Latin word brought back with Backspace: left as typed once

  // ------------------------------------------------------------------ the word list
  function load() {
    if (data) return Promise.resolve(data);
    if (loading) return loading;
    loading = (async () => {
      const d = { map: MAP0, maxKey: 3, roman: new Map(), count: new Map(), sorted: [], english: new Set(), pack: false };
      try {
        const rm = await app.lang?.roman?.('ur');
        if (rm && rm.map && typeof rm.map === 'object') { d.map = rm.map; d.maxKey = rm.maxKey || 3; }
      } catch {}
      try {
        const lex = await app.lang?.lexicon?.('ur');
        if (lex && Array.isArray(lex.fields)) {
          const f = n => lex.fields.indexOf(n);
          const wi = f('word'), ri = f('roman'), ci = f('count') >= 0 ? f('count') : f('freq');
          for (const r of lex.rows || []) {
            const w = String(r[wi] || '').normalize('NFC'); if (!w) continue;
            const c = Number(r[ci]) || 1;
            if ((d.count.get(w) || 0) < c) d.count.set(w, c);
            if (ri >= 0 && r[ri]) {
              for (const s of (Array.isArray(r[ri]) ? r[ri] : String(r[ri]).split(/[|,;]/))) {
                const k = String(s).trim().toLowerCase(); if (!k) continue;
                const list = d.roman.get(k) || []; if (!list.includes(w)) list.push(w); d.roman.set(k, list);
              }
            }
          }
          d.sorted = [...d.count.keys()].sort();
          for (const [k, list] of d.roman) d.roman.set(k, list.sort((x, y) => (d.count.get(y) || 0) - (d.count.get(x) || 0)));
          d.pack = d.sorted.length > 0;
        }
      } catch {}
      try {
        const txt = await fetch(new URL('../data/words-rank-en.txt', location.href)).then(r => (r.ok ? r.text() : ''), () => '');
        for (const line of txt.split('\n')) { if (!line || line[0] === '#') continue; const parts = line.trim().split(/\s+/); for (const w of parts.slice(1)) d.english.add(w.toLowerCase()); }
      } catch {}
      data = d; loading = null;
      return d;
    })();
    return loading;
  }

  // ------------------------------------------------------------------ Latin → Urdu
  function hasPrefix(sorted, p) {
    let lo = 0, hi = sorted.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (sorted[mid] < p) lo = mid + 1; else hi = mid; }
    return lo < sorted.length && sorted[lo].startsWith(p);
  }
  /** the ways to write the letters `k` at position i of the word w */
  function options(d, w, i, k) {
    let o = (d.map[k] || []).slice();
    const end = i + k.length === w.length;
    if (i === 0 && /^[aeiou]/.test(k)) o = o.map(x => (/^[اآع]/.test(x) ? x : 'ا' + x));
    if (i === 0 && (k === 'e' || k === 'ei') && !end) o.unshift('ای');
    else if (i > 0 && !end && SHORT.has(k)) o.push(''); // short vowels inside a word are not written
    if (k === 'n' && end && LONG_END.test(w.slice(0, i))) o.unshift('ں');
    return [...new Set(o)];
  }
  function keysAt(d, w, i) {
    const out = [];
    for (let L = Math.min(d.maxKey || 3, w.length - i); L >= 1; L--) { const k = w.slice(i, i + L); if (d.map[k]) out.push(k); }
    return out;
  }
  /** the plain letter-by-letter spelling (no word list) */
  function spell(d, w) {
    let out = '', i = 0;
    while (i < w.length) {
      const k = keysAt(d, w, i)[0];
      if (!k) { out += w[i]; i++; continue; }
      const end = i + k.length === w.length;
      let ch;
      if (i === 0) ch = options(d, w, i, k)[0];
      else if (end && k === 'a') ch = 'ا';
      else if (end && (k === 'i' || k === 'ee' || k === 'ii')) ch = 'ی';
      else if (end && (k === 'e' || k === 'ai' || k === 'ay')) ch = 'ے';
      else if (end && k === 'u') ch = 'و';
      else if (!end && SHORT.has(k)) ch = k === 'e' ? 'ی' : '';
      else ch = options(d, w, i, k)[0] || '';
      out += ch; i += k.length;
    }
    return out;
  }
  /** Urdu spellings of a Latin word, best first ([] when the word should stay as typed) */
  function candidates(word, d = data) {
    if (!d || !word) return [];
    const w = word.toLowerCase();
    const out = [];
    for (const x of d.roman.get(w) || []) out.push(x);
    if (d.pack) {
      // every spelling the letter map allows, kept while it starts a word of the list
      let beam = new Map([[0, new Set([''])]]);
      const found = new Set();
      for (let i = 0; i < w.length; i++) {
        const here = beam.get(i); if (!here) continue;
        for (const k of keysAt(d, w, i)) {
          const j = i + k.length;
          const next = beam.get(j) || new Set();
          for (const pre of here) {
            for (const o of options(d, w, i, k)) {
              const s = pre + o;
              if (next.size > 400) break;
              if (!s || !hasPrefix(d.sorted, s)) continue;
              if (j === w.length) { if (d.count.has(s)) found.add(s); } else next.add(s);
            }
          }
          if (next.size) beam.set(j, next);
        }
        beam.delete(i);
      }
      for (const s of [...found].sort((x, y) => (d.count.get(y) || 0) - (d.count.get(x) || 0))) if (!out.includes(s)) out.push(s);
    }
    if (!out.length && d.english.has(w)) return []; // an English word with no Roman Urdu spelling
    const sp = spell(d, w);
    if (sp && !out.includes(sp)) out.push(sp);
    return out;
  }
  // ---- Roman typing I (language roadmap Part 5): your own choices come first next time
  const learned = () => { const v = app.settings.get('romanUrdu.learned', null); return v && typeof v === 'object' ? v : {}; };
  function learn(word, choice) {
    const all = { ...learned() }; const w = word.toLowerCase();
    if (all[w] === choice) return;
    all[w] = choice;
    const keys = Object.keys(all); if (keys.length > 2000) delete all[keys[0]];
    app.settings.set('romanUrdu.learned', all);
  }
  // ---- Roman typing II (language roadmap Part 6): your own words and phrases, and common phrases
  // "My Roman Urdu words" (Alt+Q) is a list you write yourself, one entry per line: "kitab = کتاب", or a phrase
  // "khuda hafiz = خدا حافظ". Your words come before everything else; a phrase replaces its words as the last one ends.
  const PHRASES0 = { 'insha allah': 'ان شاء اللہ', 'in sha allah': 'ان شاء اللہ', inshallah: 'ان شاء اللہ', 'masha allah': 'ماشاءاللہ', mashallah: 'ماشاءاللہ',
    'assalam o alaikum': 'السلام علیکم', 'assalamu alaikum': 'السلام علیکم', 'assalam alaikum': 'السلام علیکم', 'asalam o alaikum': 'السلام علیکم', 'salam alaikum': 'السلام علیکم',
    'walaikum assalam': 'وعلیکم السلام', 'wa alaikum assalam': 'وعلیکم السلام', 'jazak allah': 'جزاک اللہ', jazakallah: 'جزاک اللہ', 'subhan allah': 'سبحان اللہ', subhanallah: 'سبحان اللہ',
    alhamdulillah: 'الحمدللہ', 'alhamdu lillah': 'الحمدللہ', bismillah: 'بسم اللہ', 'khuda hafiz': 'خدا حافظ', 'allah hafiz': 'اللہ حافظ', 'pakistan zindabad': 'پاکستان زندہ باد',
    'astaghfirullah': 'استغفراللہ', 'mashallah ji': 'ماشاءاللہ جی' };
  const mine = () => { const v = app.settings.get('romanUrdu.mine', null); return v && typeof v === 'object' ? v : {}; };
  const norm = s => String(s).toLowerCase().replace(/\s+/g, ' ').trim();
  /** an entry for one Roman word or phrase: yours first, then the built-in phrases */
  const entry = key => mine()[norm(key)] || PHRASES0[norm(key)] || '';
  /** the choices for a word, best first: your own word, your earlier pick, then the word list (most common first) */
  function ranked(word) {
    const w = word.toLowerCase(), L = learned()[w], M = entry(w);
    let list = candidates(word);
    if (L) list = [L, ...list.filter(x => x !== L)];
    if (M) list = [M, ...list.filter(x => x !== M)];
    return list;
  }
  // the words changed just before, to find a phrase that ends with the word being finished
  let hist = []; // [{ roman, urdu, sep }], oldest first
  function phraseFor(c, word) {
    for (let k = Math.min(3, hist.length); k >= 1; k--) {
      const parts = hist.slice(-k);
      if (parts.some(h => h.sep !== ' ')) continue;
      const urdu = entry(parts.map(h => h.roman).concat(word).join(' ')); if (!urdu) continue;
      const tail = parts.map(h => h.urdu + h.sep).join('') + word;
      if (c.text.endsWith(tail)) return { urdu, len: tail.length };
    }
    return null;
  }
  /** keeps the capital at the start of a sentence from stopping the change; capitals inside (iPhone, NASA) do */
  const convertible = w => /^[A-Za-z']+$/.test(w) && !/[A-Z]/.test(w.slice(1)) && w.replace(/'/g, '').length > 0;

  // ------------------------------------------------------------------ typing
  const editorHost = () => document.getElementById('editorHost');
  const isField = t => !!t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && /^(text|search|)$/i.test(t.type || '')));
  function targetOk(t) {
    if (!t || !t.closest || t.readOnly || t.disabled) return false;
    if (t.closest('[data-mk-keys="own"], .palette, .mk-osk, .mk-cc, .mk-dev, code, pre, .katex, .mk-math, .mk-eq')) return false;
    const host = editorHost();
    if (host && host.contains(t)) return isField(t) || t.isContentEditable;
    return !!t.closest('[data-mk-kbd]') && (isField(t) || t.isContentEditable);
  }
  /** the text before the cursor in the same text node or text box: { text, apply(from, to, insert) } */
  function caret(t) {
    if (isField(t)) {
      const s = t.selectionStart, e = t.selectionEnd;
      if (s == null || s !== e) return null;
      const before = t.value.slice(0, s);
      return { text: before, field: true,
        replace(n, ins) { t.setSelectionRange(s - n, s); app.keyboards.insertText(ins, t); } };
    }
    const sel = getSelection(); if (!sel || !sel.rangeCount || !sel.isCollapsed) return null;
    const node = sel.anchorNode, off = sel.anchorOffset;
    if (!node || node.nodeType !== 3) return null;
    const el = node.parentElement; if (el && el.closest('code, pre, a, .katex, .mk-math')) return null;
    return { text: node.data.slice(0, off), field: false,
      replace(n, ins) { const r = document.createRange(); r.setStart(node, off - n); r.setEnd(node, off); sel.removeAllRanges(); sel.addRange(r); app.keyboards.insertText(ins, t); } };
  }
  /** Simple mode's text box holds Markdown: no change inside ``` code, `code` or $math$ */
  function inMarkupCode(before) {
    if ((before.match(/^\s*(```|~~~)/gm) || []).length % 2) return true;
    const line = before.slice(before.lastIndexOf('\n') + 1);
    if ((line.match(/`/g) || []).length % 2) return true;
    try { if (app.codeComplete?.inMath?.(before)) return true; } catch {}
    return false;
  }
  function onKeyDown(e) {
    if (!on || e.defaultPrevented || e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return;
    if (app.keyboards?.current?.() !== 'en') return;
    const t = e.target;
    if (!targetOk(t)) { last = null; return; }
    if (e.key === 'Backspace' && last && last.target === t) {
      const c = caret(t); const tail = last.urdu + (last.trig || '');
      if (c && c.text.replace(/ /g, ' ').endsWith(tail)) {
        e.preventDefault(); e.stopImmediatePropagation();
        c.replace(tail.length, last.roman); keep = last.roman.toLowerCase(); last = null; return;
      }
    }
    if (box.shown && box.target === t) {
      const n = /^[1-9]$/.test(e.key) ? +e.key : 0;
      if (n && n <= box.items.length) { e.preventDefault(); e.stopImmediatePropagation(); pick(n - 1); return; }
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); keep = box.word.toLowerCase(); hideBox(); return; }
    }
    const trig = e.key === ' ' || e.key === 'Enter' ? (e.key === ' ' ? ' ' : '\n') : (e.key in PUNCT || e.key === '!' || e.key === ':') ? e.key : null;
    if (!trig) { if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Delete') last = null; if (e.key.length > 1 && e.key !== 'Shift') hist = []; return; }
    const c = caret(t); if (!c) return;
    if (c.field && t.tagName === 'TEXTAREA' && inMarkupCode(c.text)) return;
    const m = /(^|[^A-Za-z0-9_@/.\\-])([A-Za-z']+)$/.exec(c.text);    const prevUrdu = AR.test(c.text.slice(-1));
    if (!m) {
      // punctuation right after Urdu text takes the Urdu form
      if (prevUrdu && PUNCT[trig]) { e.preventDefault(); e.stopImmediatePropagation(); app.keyboards.insertText(PUNCT[trig], t); }
      return;
    }
    const word = m[2];
    if (keep && word.toLowerCase() === keep) { keep = null; return; }
    keep = null;
    if (!convertible(word)) return;
    if (!data) { load(); return; } // the first word waits for the list (a moment, once)
    hideBox();
    const ph = phraseFor(c, word);
    const urdu = ph ? ph.urdu : ranked(word)[0];
    if (!urdu || urdu.toLowerCase() === word.toLowerCase()) return;
    c.replace(ph ? ph.len : word.length, urdu);
    let typed = trig === '\n' ? '' : trig;
    if (PUNCT[trig]) { e.preventDefault(); e.stopImmediatePropagation(); app.keyboards.insertText(PUNCT[trig], t); typed = PUNCT[trig]; }
    last = { target: t, urdu, roman: word, trig: typed, alts: ranked(word).slice(1, 6) };
    hist = ph ? [] : hist.concat({ roman: word.toLowerCase(), urdu, sep: typed }).slice(-3);
    if (!data.pack && !offered) {
      offered = true;
      app.ui.toast?.(app.t('Install the Urdu language pack for better Roman Urdu spelling: it knows which Urdu word you mean.'), {
        kind: 'info', timeout: 9000, actions: [{ label: app.t('Get the Urdu pack'), run: () => app.commands.run('keyboard.options') }] });
    }
  }
  document.addEventListener('keydown', onKeyDown, true);

  // The choice box: while a Latin word is being typed, its Urdu spellings show under the cursor, numbered. Space takes
  // the first, a number takes that one (the last number keeps the Latin letters), Esc keeps the Latin word, a click
  // works too. A choice other than the first is remembered for that Roman spelling.
  const box = { el: null, shown: false, target: null, word: '', items: [] };
  function hideBox() { if (box.el) box.el.hidden = true; box.shown = false; box.target = null; }
  function boxEl() {
    if (box.el) return box.el;
    const el = document.createElement('div'); el.className = 'mk-ru-box'; el.hidden = true; el.setAttribute('role', 'listbox');
    el.setAttribute('aria-label', app.t('Urdu spellings'));
    el.addEventListener('mousedown', e => { e.preventDefault(); const b = e.target.closest('[data-i]'); if (b) pick(+b.dataset.i); });
    document.body.append(el); box.el = el;
    return el;
  }
  function pick(i) {
    const t = box.target, choice = box.items[i]; if (!t || choice == null) return;
    const c = caret(t); if (!c || !c.text.endsWith(box.word)) { hideBox(); return; }
    const word = box.word, latin = i === box.items.length - 1;
    hideBox();
    c.replace(word.length, (latin ? word : choice) + ' ');
    if (i > 0) learn(word, latin ? word.toLowerCase() : choice);
    if (latin) { last = null; return; }
    last = { target: t, urdu: choice, roman: word, trig: ' ', alts: [] };
  }
  function showBox(t) {
    if (!on || !data || app.keyboards?.current?.() !== 'en' || !targetOk(t)) return hideBox();
    const c = caret(t); if (!c) return hideBox();
    if (c.field && t.tagName === 'TEXTAREA' && inMarkupCode(c.text)) return hideBox();
    const m = /(^|[^A-Za-z0-9_@/.\\-])([A-Za-z']+)$/.exec(c.text);
    if (!m || !convertible(m[2]) || (keep && m[2].toLowerCase() === keep)) return hideBox();
    const list = ranked(m[2]).filter(x => x.toLowerCase() !== m[2].toLowerCase()).slice(0, 5);
    if (!list.length) return hideBox();
    box.items = [...list, m[2]]; box.word = m[2]; box.target = t;
    const el = boxEl();
    el.innerHTML = box.items.map((x, i) => '<span class="mk-ru-c' + (i ? '' : ' first') + '" data-i="' + i + '" role="option"><kbd>' + (i + 1) + '</kbd><b' + (i === box.items.length - 1 ? ' dir="ltr"' : ' dir="rtl" lang="ur"') + '>' + x.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]) + '</b></span>').join('');
    let x = 0, y = 0;
    try {
      if (c.field && app.codeComplete?.caretXY) { const p = app.codeComplete.caretXY(t); x = p.x; y = p.y + 4; }
      else { const r = getSelection().getRangeAt(0).getBoundingClientRect(); x = r.left; y = r.bottom + 4; }
    } catch { const r = t.getBoundingClientRect(); x = r.left + 8; y = r.top + 24; }
    el.hidden = false; box.shown = true;
    el.style.left = Math.max(4, Math.min(x, innerWidth - el.offsetWidth - 4)) + 'px';
    el.style.top = (y + el.offsetHeight > innerHeight - 4 ? y - el.offsetHeight - 28 : y) + 'px';
  }
  document.addEventListener('input', e => { if (on) { if (!data) load(); else showBox(e.target); } }, true);
  document.addEventListener('focusout', () => setTimeout(() => { if (!box.target || document.activeElement !== box.target) hideBox(); }, 0), true);
  document.addEventListener('mousedown', e => { hist = []; if (box.shown && !e.target.closest('.mk-ru-box')) hideBox(); }, true);
  const css = document.createElement('style');
  css.textContent = '.mk-ru-box{position:fixed;z-index:10060;display:flex;flex-wrap:wrap;gap:4px;padding:5px;max-width:min(560px,92vw);background:var(--surface,#fff);color:var(--text,#111);border:.5px solid var(--line,#ccc);border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.14)}.mk-ru-box[hidden]{display:none}.mk-ru-c{display:inline-flex;align-items:center;gap:6px;padding:3px 9px;border-radius:7px;cursor:pointer}.mk-ru-c:hover{background:var(--hover,#f2f2f2)}.mk-ru-c.first{background:var(--accent-soft,#e8f0ff)}.mk-ru-c kbd{font:600 10px/1 var(--font,system-ui);color:var(--text-3,#888)}.mk-ru-c b{font-weight:500;font-size:15px}.mk-ru-c b[lang=ur]{font-family:"Noto Nastaliq Urdu",serif;font-size:16px;line-height:1.9}';
  document.head.append(css);
  app.events?.on?.('settings:changed', ({ key } = {}) => { if (key === 'keyboard.romanUrdu' && (app.settings.get('keyboard.romanUrdu', false) === true) !== on) set(!on); });

  // ------------------------------------------------------------------ switching
  function set(v) {
    on = !!v;
    if (app.settings.get('keyboard.romanUrdu', false) !== on) app.settings.set('keyboard.romanUrdu', on);
    if (on) { if (app.keyboards?.current?.() !== 'en') app.keyboards.set('en', { quiet: true }); load(); }
    last = null; keep = null;
    app.ui.toast?.(on ? app.t('Roman Urdu: type Urdu in Latin letters ("kitab"); each word becomes Urdu (کتاب) when it ends. Backspace right after a word keeps it in Latin letters.')
      : app.t('Roman Urdu is off: Latin letters stay as typed.'), { kind: 'info', timeout: on ? 5000 : 1800 });
    try { app.keyboards?.repaint?.(); app.shell?.refreshRibbon?.(); } catch {}
    return on;
  }
  app.commands.register('keyboard.romanUrdu', {
    category: 'Keyboard', group: 'Keyboard', label: app.tm('Roman Urdu as you type'), icon: 'mk-kbd-roman',
    description: app.tm('Type Urdu in Latin letters (main ghar ja raha hun) and each word becomes Urdu script (میں گھر جا رہا ہوں) when it ends. Backspace right after a word keeps the Latin spelling.'),
    isActive: () => on, run: (a = {}) => set(typeof a.value === 'boolean' ? a.value : !on),
  });
  async function editMine() {
    const cur = Object.entries(mine()).map(([r, u]) => r + ' = ' + u).join('\n');
    const esc = x => String(x).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
    const body = `<p>${esc(app.t('One word or phrase per line, the Roman spelling first: kitab = کتاب. Your words come before every other choice while you type.'))}</p>` +
      `<textarea class="mk-ru-mine" rows="10" spellcheck="false" dir="auto" style="width:100%;font:14px/1.6 var(--font)" placeholder="kitab = کتاب&#10;khuda hafiz = خدا حافظ">${esc(cur)}</textarea>`;
    const text = await app.ui.dialog({ title: app.t('My Roman Urdu words'), body, buttons: [{ label: app.t('Cancel'), value: null }, { label: app.t('Save'), value: el => el.querySelector('.mk-ru-mine')?.value ?? '', primary: true }], cancelValue: null,
      onOpen: el => { const ta = el.querySelector('.mk-ru-mine'); setTimeout(() => ta && ta.focus(), 30); } });
    if (text == null) return null;
    const out = {};
    for (const line of String(text).split(/\r?\n/)) { const m = /^\s*([A-Za-z' ]+?)\s*[=:→]\s*(\S.*?)\s*$/.exec(line); if (m) out[norm(m[1])] = m[2]; }
    app.settings.set('romanUrdu.mine', out);
    app.ui.toast?.(app.tn('{count} Roman Urdu words saved', Object.keys(out).length), { kind: 'info', timeout: 2000 });
    return out;
  }
  app.commands.register('keyboard.romanUrduWords', {
    category: 'Keyboard', group: 'Keyboard', label: app.tm('My Roman Urdu words…'), icon: 'mk-kbd-roman',
    description: app.tm('Your own Roman Urdu spellings and phrases, such as kitab = کتاب. They come first while you type.'),
    run: () => editMine(),
  });
  app.tooltips?.register?.('keyboard.romanUrdu', { title: app.tm('Roman Urdu'), description: app.tm('Type Urdu in Latin letters; each word becomes Urdu script when it ends.') });
  (function icon() {
    const defs = document.querySelector('svg defs'); if (!defs || document.getElementById('mk-kbd-roman')) return;
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'symbol');
    s.setAttribute('id', 'mk-kbd-roman'); s.setAttribute('viewBox', '0 0 24 24');
    s.innerHTML = '<path d="M3 17l3.5-9 3.5 9M4.3 14h4.4"/><path d="M12 12h4M14.5 9.5l2.5 2.5-2.5 2.5"/><path d="M21 8.5c0 3-1 5.5-3 7.5"/><circle cx="20.2" cy="6" r=".6"/>';
    defs.appendChild(s);
  })();

  app.romanUrdu = { on: () => on, set, load, candidates: w => candidates(w), ranked, learn, mine, phrase: entry, box: () => ({ shown: box.shown, items: box.items.slice() }), spell: w => (data ? spell(data, w.toLowerCase()) : ''), last: () => last && { urdu: last.urdu, roman: last.roman, alts: last.alts.slice() } };

  // ------------------------------------------------------------------ smoke tests
  app.tests.register('roman urdu: the choice box shows spellings, a number picks one and the pick is learned (roadmap Part 5)', async () => {
    const d0 = await load();
    const m0 = app.mode, prev = app.docs.active(), was = on, k0 = app.keyboards.current(), data0 = data, learned0 = app.settings.get('romanUrdu.learned', null);
    const words = [['ملک', 'mulk', 900], ['ملک', 'malik', 300], ['مالک', 'malik', 500]];
    data = { ...d0, pack: true, roman: new Map([['mulk', ['ملک']], ['malik', ['مالک', 'ملک']]]), count: new Map([['ملک', 900], ['مالک', 500]]), sorted: ['مالک', 'ملک'] };
    const d = app.docs.create({ text: '\n', title: 'Roman choices test' });
    try {
      app.settings.set('romanUrdu.learned', {});
      app.setMode('simple'); await sleep(700);
      const ta = document.querySelector('.mk-src-ta'); A(ta, 'Simple mode text box');
      on = true; app.keyboards.set('en', { quiet: true });
      ta.focus(); ta.value = ''; ta.setSelectionRange(0, 0);
      app.keyboards.insertText('malik', ta);
      await sleep(50);
      A(box.shown && box.items[0] === 'مالک' && box.items.includes('ملک') && box.items[box.items.length - 1] === 'malik', 'the box lists the spellings and the Latin word: ' + JSON.stringify(box.items));
      try { await app.mk.invoke('smoke-shot', 'roman-choices'); } catch {}
      const two = box.items.indexOf('ملک') + 1;
      const ev = new KeyboardEvent('keydown', { key: String(two), bubbles: true, cancelable: true }); ta.dispatchEvent(ev);
      A(ev.defaultPrevented && ta.value === 'ملک ', 'a number picks that spelling: ' + JSON.stringify(ta.value));
      A(learned().malik === 'ملک' && ranked('malik')[0] === 'ملک', 'the pick is learned and comes first next time');
      // Space now gives the learned spelling
      app.keyboards.insertText('malik', ta); ta.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, cancelable: true }));
      A(ta.value === 'ملک ملک', 'Space uses the learned spelling: ' + JSON.stringify(ta.value));
      // Esc keeps the Latin word
      app.keyboards.insertText(' mulk', ta); await sleep(30);
      A(box.shown, 'the box shows again');
      ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      A(!box.shown, 'Esc closes the box');
      ta.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, cancelable: true }));
      A(ta.value.endsWith('mulk'), 'and the word stays in Latin letters: ' + JSON.stringify(ta.value));
    } finally {
      hideBox(); on = was; data = data0; app.settings.set('romanUrdu.learned', learned0 || {}); app.keyboards.set(k0, { quiet: true });
      await app.docs.close(d.id, { force: true }); if (prev && app.docs.get(prev.id)) app.docs.activate(prev.id); app.setMode(m0); await sleep(150);
    }
  });
  app.tests.register('roman urdu: phrases and my own words, in Simple and Word mode (roadmap Part 6)', async () => {
    const d0 = await load();
    const m0 = app.mode, prev = app.docs.active(), was = on, k0 = app.keyboards.current(), data0 = data, mine0 = app.settings.get('romanUrdu.mine', null);
    const words = [['خدا', 'khuda', 900], ['حافظ', 'hafiz', 800], ['کتاب', 'kitab', 900]];
    data = { ...d0, pack: true, roman: new Map(words.map(([w, r]) => [r, [w]])), count: new Map(words.map(([w, , c]) => [w, c])), sorted: words.map(x => x[0]).sort() };
    const d = app.docs.create({ text: 'Start\n', title: 'Roman phrases test' });
    try {
      app.settings.set('romanUrdu.mine', { kitab: 'کتابچہ', 'meri kitab': 'میری کتاب' });
      A(ranked('kitab')[0] === 'کتابچہ', 'my own word comes first: ' + ranked('kitab').join(' '));
      A(entry('Insha  Allah') === 'ان شاء اللہ', 'a built-in phrase');
      on = true; app.keyboards.set('en', { quiet: true });
      // Simple mode
      app.setMode('simple'); await sleep(700);
      const ta = document.querySelector('.mk-src-ta'); A(ta, 'Simple mode text box');
      ta.focus(); ta.value = ''; ta.setSelectionRange(0, 0); hist = [];
      const key = (el, k) => { const ev = new KeyboardEvent('keydown', { key: k, code: k === ' ' ? 'Space' : '', bubbles: true, cancelable: true }); el.dispatchEvent(ev); return ev; };
      const type = (el, w) => { app.keyboards.insertText(w, el); key(el, ' '); app.keyboards.insertText(' ', el); };
      type(ta, 'khuda'); A(ta.value === 'خدا ', 'khuda → ' + JSON.stringify(ta.value));
      type(ta, 'hafiz'); A(ta.value === 'خدا حافظ ', 'a phrase: ' + JSON.stringify(ta.value));
      type(ta, 'kitab'); A(ta.value.endsWith('کتابچہ '), 'my word: ' + JSON.stringify(ta.value));
      // Word mode: the same in the page
      app.setMode('word'); await sleep(900);
      const ed = document.querySelector('#editorHost [contenteditable="true"]'); A(ed, 'Word mode page');
      const p = ed.querySelector('p') || ed; ed.focus();
      const tn = document.createTextNode(' '); p.append(tn);
      const r = document.createRange(); r.setStart(tn, 1); r.collapse(true); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); hist = [];
      type(document.activeElement && ed.contains(document.activeElement) ? document.activeElement : ed, 'insha');
      type(document.activeElement && ed.contains(document.activeElement) ? document.activeElement : ed, 'allah');
      await sleep(200);
      A(ed.textContent.includes('ان شاء اللہ'), 'a phrase in Word mode: ' + JSON.stringify(ed.textContent.slice(-40)));
    } finally {
      on = was; data = data0; hist = []; app.settings.set('romanUrdu.mine', mine0 || {}); app.keyboards.set(k0, { quiet: true });
      await app.docs.close(d.id, { force: true }); if (prev && app.docs.get(prev.id)) app.docs.activate(prev.id); app.setMode(m0); await sleep(150);
    }
  });
  app.tests.register('roman urdu: words become Urdu script, Backspace keeps the Latin spelling', async () => {
    const d0 = await load();
    // the letter map alone (no word list)
    const bare = { ...d0, pack: false, roman: new Map(), count: new Map(), sorted: [] };
    A(spell(bare, 'dil') === 'دل', 'short vowels left out: ' + spell(bare, 'dil'));
    A(spell(bare, 'ek') === 'ایک' && spell(bare, 'aam') === 'آم', 'word-initial vowels: ' + spell(bare, 'ek') + ' ' + spell(bare, 'aam'));
    A(candidates('computer', bare).length === 0 && candidates('iPhone', bare).length !== -1, 'English words stay');
    A(!convertible('iPhone') && !convertible('NASA') && convertible('Main'), 'capitals inside a word keep it as typed');
    if (d0.pack) {
      const c = w => candidates(w, d0)[0];
      A(c('ke') === 'کے' && c('hai') === 'ہے' && c('aur') === 'اور', 'word list spellings: ' + [c('ke'), c('hai'), c('aur')].join(' '));
      A(c('kitab') === 'کتاب', 'kitab from the letter map and the list: ' + c('kitab'));
      A(c('khana') === 'کھانا' || c('khana') === 'خانہ', 'khana: ' + c('khana'));
    }
    // typing in Simple mode's text box (a test key does not type by itself, so the space is added by hand)
    const m0 = app.mode, prev = app.docs.active(), was = on, k0 = app.keyboards.current(), data0 = data;
    // a small word list of its own, so the test does not depend on the Urdu pack being installed
    const words = [['کتاب', 'kitab', 900], ['اچھا', 'acha', 800], ['ہے', 'hai', 5000]];
    data = { ...d0, pack: true, roman: new Map(words.map(([w, r]) => [r, [w]])), count: new Map(words.map(([w, , c]) => [w, c])), sorted: words.map(x => x[0]).sort() };
    A(candidates('kitab')[0] === 'کتاب' && candidates('kitaab')[0] === 'کتاب', 'kitab and kitaab: ' + candidates('kitaab').join(' '));
    const d = app.docs.create({ text: '\n', title: 'Roman Urdu test' });
    try {
      app.setMode('simple'); await sleep(700);
      const ta = document.querySelector('.mk-src-ta'); A(ta, 'Simple mode text box');
      on = true; app.keyboards.set('en', { quiet: true });
      ta.focus(); ta.value = 'kitab'; ta.setSelectionRange(5, 5);
      const key = (k, o = {}) => { const ev = new KeyboardEvent('keydown', { key: k, code: k === ' ' ? 'Space' : '', bubbles: true, cancelable: true, ...o }); ta.dispatchEvent(ev); return ev; };
      key(' '); app.keyboards.insertText(' ', ta);
      A(ta.value === 'کتاب ', 'kitab + Space → ' + JSON.stringify(ta.value));
      const ev = key('Backspace');
      A(ev.defaultPrevented && ta.value === 'kitab', 'Backspace brings the Latin word back: ' + JSON.stringify(ta.value));
      key(' '); app.keyboards.insertText(' ', ta);
      A(ta.value === 'kitab ', 'the word brought back stays Latin: ' + JSON.stringify(ta.value));
      app.keyboards.insertText('acha', ta); key('.');
      A(/^kitab [^A-Za-z]+۔$/.test(ta.value), 'a full stop after Urdu is ۔ : ' + JSON.stringify(ta.value));
      app.keyboards.insertText(' `code', ta); key(' ');
      A(ta.value.endsWith('`code'), 'inline code stays: ' + JSON.stringify(ta.value));
    } finally {
      on = was; data = data0; app.keyboards.set(k0, { quiet: true });
      await app.docs.close(d.id, { force: true }); if (prev && app.docs.get(prev.id)) app.docs.activate(prev.id); app.setMode(m0); await sleep(150);
    }
  });
})();
