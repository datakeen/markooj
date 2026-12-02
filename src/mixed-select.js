// Markooj — selecting in mixed Urdu and English text (owner: rtl; PLAN-v6 item 88 and novelty N2).
//
// Selecting across a change of direction is hard with the mouse: the browser grows a selection in the order the
// letters are stored, so the highlight jumps between the Urdu and the English parts. Markooj adds a selection that
// follows the units people think in:
//   F8 (Home → Select → Grow selection) grows the selection one unit at a time: the word, then the run of words in the
//   same script (the English phrase inside an Urdu sentence, or the Urdu words around it), then the sentence (ended by
//   . ! ? ۔ or ؟), then the paragraph. Shift+F8 goes back one step. This is Word's F8, made script-aware.
//   Double-click in a paragraph that mixes scripts selects one word of one script, without the space after it.
//   Arrow keys: File → Options → Language → "Arrow keys move" — on screen (visual, as the browser does) or in reading
//   order (logical: → moves forward in an English paragraph and backward in an Urdu one, as in Word's Logical
//   setting). Shift and Ctrl+Shift with the arrows grow the selection the same way.
// Works in Word and Inline mode (the page) and in Simple mode's text box.
(function () {
  'use strict';
  const app = window.app;
  if (!app) return;
  const A = app.assert || ((c, m) => { if (!c) throw new Error(m); });
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // ------------------------------------------------------------------ units of a text
  const AR = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿‌]/;
  const LAT = /[A-Za-z0-9À-ɏ'’̀-ͯ]/;
  const AR_PUNCT = /[،؛؟٪-٬۔۝۞]/; // ، ؛ ؟ ٪ ٫ ٬ ۔
  const scriptOf = ch => (AR_PUNCT.test(ch) ? null : AR.test(ch) ? 'ar' : LAT.test(ch) ? 'lat' : null);
  const isSentEnd = ch => /[.!?۔؟\n]/.test(ch);

  /** [start, end) of the word at index i (or the word just before i), one script only */
  function wordAt(text, i) {
    let k = i;
    if (k >= text.length || !scriptOf(text[k])) k = i - 1;
    if (k < 0 || !scriptOf(text[k])) return null;
    const sc = scriptOf(text[k]);
    let s = k, e = k + 1;
    while (s > 0 && scriptOf(text[s - 1]) === sc) s--;
    while (e < text.length && scriptOf(text[e]) === sc) e++;
    // a trailing apostrophe is not part of the word
    while (e > s + 1 && /['’]/.test(text[e - 1])) e--;
    return [s, e];
  }
  /** the run of words in one script around [s, e): spaces and light punctuation between them belong to the run */
  function runAt(text, s, e) {
    const w = wordAt(text, s); if (!w) return null;
    const sc = scriptOf(text[w[0]]);
    const glue = ch => /[\s\-–—,،:;؛()«»"“”/]/.test(ch) && ch !== '\n';
    let a = w[0], b = Math.max(w[1], e);
    for (;;) { // to the left
      let j = a; while (j > 0 && glue(text[j - 1])) j--;
      if (j > 0 && scriptOf(text[j - 1]) === sc) { a = wordAt(text, j - 1)[0]; continue; }
      break;
    }
    for (;;) { // to the right
      let j = b; while (j < text.length && glue(text[j])) j++;
      if (j < text.length && scriptOf(text[j]) === sc) { b = wordAt(text, j)[1]; continue; }
      break;
    }
    // a run that would hold a word of the other script is not a run
    for (let j = a; j < b; j++) { const c = scriptOf(text[j]); if (c && c !== sc) return null; }
    return [a, b];
  }
  function sentenceAt(text, s, e) {
    let a = s; while (a > 0 && !isSentEnd(text[a - 1])) a--;
    let b = Math.max(e, s); while (b < text.length && !isSentEnd(text[b])) b++;
    if (b < text.length && text[b] !== '\n') b++; // with its full stop
    while (a < b && /\s/.test(text[a])) a++;
    while (b > a && /\s/.test(text[b - 1])) b--;
    return [a, b];
  }
  function paragraphAt(text) { let a = 0, b = text.length; while (a < b && /\s/.test(text[a])) a++; while (b > a && /\s/.test(text[b - 1])) b--; return [a, b]; }

  /** the next bigger unit around [s, e) in text (one paragraph), or null */
  function grow(text, s, e) {
    const cands = [];
    const w = wordAt(text, s); if (w) cands.push(w);
    const r = runAt(text, s, e); if (r) cands.push(r);
    cands.push(sentenceAt(text, s, e), paragraphAt(text));
    for (const [a, b] of cands) if (a <= s && b >= e && (b - a) > (e - s)) return [a, b];
    return null;
  }

  // ------------------------------------------------------------------ where the selection is
  const editorHost = () => document.getElementById('editorHost');
  const BLOCK = 'p,li,h1,h2,h3,h4,h5,h6,td,th,blockquote,figcaption,dd,dt,.mk-il-edit';
  /** {text, start, end, set(a, b)} for the selection in the page or in Simple mode's text box (paragraph-wide) */
  function context() {
    const ae = document.activeElement;
    const host = editorHost();
    if (ae && ae.tagName === 'TEXTAREA' && host && host.contains(ae)) {
      const v = ae.value, s0 = ae.selectionStart, e0 = ae.selectionEnd;
      let a = v.lastIndexOf('\n\n', s0 - 1); a = a < 0 ? 0 : a + 2;
      let b = v.indexOf('\n\n', e0); b = b < 0 ? v.length : b;
      return { text: v.slice(a, b), start: s0 - a, end: e0 - a, set: (x, y) => { ae.setSelectionRange(a + x, a + y); } };
    }
    const sel = getSelection(); if (!sel || !sel.rangeCount) return null;
    const r = sel.getRangeAt(0);
    const el = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement;
    if (!el || !host || !host.contains(el) || !el.isContentEditable && !el.closest('[contenteditable="true"]')) return null;
    const block = el.closest(BLOCK) || el.closest('[contenteditable="true"]');
    if (!block || !block.contains(r.endContainer)) return null; // across paragraphs: leave it to the browser
    const nodes = []; const tw = document.createTreeWalker(block, NodeFilter.SHOW_TEXT); let n, text = '';
    while ((n = tw.nextNode())) { nodes.push([n, text.length]); text += n.data; }
    const offOf = (node, off) => {
      if (node.nodeType === 3) { const f = nodes.find(x => x[0] === node); return f ? f[1] + off : 0; }
      const pre = document.createRange(); pre.setStart(block, 0); pre.setEnd(node, off); return pre.toString().length;
    };
    const posOf = i => { for (let k = nodes.length - 1; k >= 0; k--) if (nodes[k][1] <= i) return [nodes[k][0], Math.min(i - nodes[k][1], nodes[k][0].data.length)]; return [block, 0]; };
    const start = offOf(r.startContainer, r.startOffset), end = offOf(r.endContainer, r.endOffset);
    return { text, start, end, block, set: (x, y) => { const rr = document.createRange(); rr.setStart(...posOf(x)); rr.setEnd(...posOf(y)); sel.removeAllRanges(); sel.addRange(rr); } };
  }

  const history = []; // the selections F8 grew from, for Shift+F8
  function growSelection() {
    const c = context(); if (!c) return false;
    const g = grow(c.text, c.start, c.end);
    if (!g) return false;
    history.push([c.start, c.end, c.text]); if (history.length > 20) history.shift();
    c.set(g[0], g[1]);
    return true;
  }
  function shrinkSelection() {
    const c = context(); if (!c) return false;
    const h = history.pop();
    if (!h || h[2] !== c.text) { history.length = 0; const w = wordAt(c.text, c.start); if (w && (w[0] !== c.start || w[1] !== c.end)) { c.set(w[0], w[1]); return true; } return false; }
    c.set(h[0], h[1]);
    return true;
  }

  // ------------------------------------------------------------------ double-click in mixed paragraphs
  document.addEventListener('dblclick', e => {
    const host = editorHost(); if (!host || !host.contains(e.target) || e.target.closest('.mk-math, .mk-cite, pre, code, textarea')) return;
    setTimeout(() => {
      const c = context(); if (!c || c.start === c.end) return;
      if (!(AR.test(c.text) && /[A-Za-z]/.test(c.text))) return; // only paragraphs that mix scripts
      const picked = c.text.slice(c.start, c.end);
      const inner = /\S/.exec(picked) ? c.start + picked.search(/\S/) : c.start;
      const w = wordAt(c.text, inner);
      if (w && (w[0] !== c.start || w[1] !== c.end)) c.set(w[0], w[1]);
    }, 0);
  }, true);

  // ------------------------------------------------------------------ keys
  const logical = () => app.settings.get('editing.cursorMovement', 'visual') === 'logical';
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.isComposing || e.altKey || e.metaKey) return;
    if (e.key === 'F8' && !e.ctrlKey) {
      const host = editorHost(); if (!host || !host.contains(document.activeElement)) return;
      e.preventDefault(); e.stopPropagation();
      if (e.shiftKey) shrinkSelection(); else growSelection();
      return;
    }
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || !logical()) return;
    const ae = document.activeElement, host = editorHost();
    if (!ae || !host || !host.contains(ae)) return;
    const dirEl = (() => { if (ae.tagName === 'TEXTAREA') return ae; const s = getSelection(); const n = s && s.focusNode; const el = n && (n.nodeType === 1 ? n : n.parentElement); return el && (el.closest(BLOCK) || el); })();
    if (!dirEl) return;
    const rtl = getComputedStyle(dirEl).direction === 'rtl';
    const forward = (e.key === 'ArrowRight') !== rtl;
    const unit = e.ctrlKey ? 'word' : 'character';
    if (ae.tagName === 'TEXTAREA') {
      const v = ae.value; let a = ae.selectionStart, b = ae.selectionEnd;
      const back = ae.selectionDirection === 'backward';
      let f = back ? a : b;
      const step = i => {
        if (unit === 'character') return Math.max(0, Math.min(v.length, i + (forward ? 1 : -1)));
        if (forward) { let j = i; while (j < v.length && /\s/.test(v[j])) j++; while (j < v.length && !/\s/.test(v[j])) j++; return j; }
        let j = i; while (j > 0 && /\s/.test(v[j - 1])) j--; while (j > 0 && !/\s/.test(v[j - 1])) j--; return j;
      };
      if (!e.shiftKey) { const p = a !== b ? (forward ? b : a) : step(f); ae.setSelectionRange(p, p); }
      else { const anchor = back ? b : a; f = step(f); ae.setSelectionRange(Math.min(anchor, f), Math.max(anchor, f), f < anchor ? 'backward' : 'forward'); }
      e.preventDefault(); return;
    }
    const sel = getSelection(); if (!sel || !sel.modify) return;
    sel.modify(e.shiftKey ? 'extend' : 'move', forward ? 'forward' : 'backward', unit);
    e.preventDefault();
  }, true);

  // ------------------------------------------------------------------ commands, option
  const C = (id, def) => app.commands.register(id, { category: 'Edit', group: 'Edit', ...def });
  C('edit.growSelection', { label: app.tm('Grow selection'), shortcut: 'F8', icon: 'select',
    description: app.tm('Select a bigger part each time: the word, the words in the same script (an English phrase inside Urdu text), the sentence, then the paragraph.'), run: () => growSelection() });
  C('edit.shrinkSelection', { label: app.tm('Shrink selection'), shortcut: 'Shift+F8', icon: 'select',
    description: app.tm('Go back one step after Grow selection.'), run: () => shrinkSelection() });

  function renderOption(box, row) {
    const sel = document.createElement('select'); sel.className = 'sel'; sel.setAttribute('aria-label', app.t('Arrow keys move'));
    sel.append(new Option(app.t('On screen (visual)'), 'visual'), new Option(app.t('In reading order (logical)'), 'logical'));
    sel.value = logical() ? 'logical' : 'visual';
    sel.addEventListener('change', () => { app.settings.set('editing.cursorMovement', sel.value); app.ui.check?.(sel); });
    box.append(row(app.t('Arrow keys move'), app.t('In mixed Urdu and English text: on screen, → always moves right; in reading order, → moves to the next letter of an English paragraph and the previous one of an Urdu paragraph, as in Word. F8 grows a selection word by word, phrase, sentence.'), sel));
  }

  app.mixedSelect = { wordAt, runAt, sentenceAt, grow, growSelection, shrinkSelection, renderOption };

  // ------------------------------------------------------------------ smoke tests
  app.tests.register('mixed selection: words, script runs, sentences, F8 and double-click in Urdu with English', async () => {
    const t = 'ہم نے Manning equation کو استعمال کیا۔ پھر flow دیکھا۔';
    const at = w => t.indexOf(w);
    const sub = r => r && t.slice(r[0], r[1]);
    A(sub(wordAt(t, at('Manning') + 2)) === 'Manning' && sub(wordAt(t, at('کو'))) === 'کو', 'one word, one script');
    A(String(wordAt('Markoojمیں', 2)) === '0,7', 'a word stops where the script changes');
    A(sub(runAt(t, at('Manning'), at('Manning') + 7)) === 'Manning equation', 'the English run: ' + sub(runAt(t, at('Manning'), at('Manning') + 7)));
    A(sub(runAt(t, at('کو'), at('کو') + 2)) === 'کو استعمال کیا', 'the Urdu run after it: ' + sub(runAt(t, at('کو'), at('کو') + 2)));
    A(sub(sentenceAt(t, at('Manning'), at('Manning'))) === 'ہم نے Manning equation کو استعمال کیا۔', 'sentence with the Urdu full stop');
    let r = [at('Manning') + 1, at('Manning') + 1]; const steps = [];
    for (let i = 0; i < 4 && (r = grow(t, ...r)); i++) steps.push(sub(r));
    A(steps[0] === 'Manning' && steps[1] === 'Manning equation' && steps[2].endsWith('کیا۔') && steps[3] === t, 'F8 steps: ' + JSON.stringify(steps));
    // in Simple mode's text box and on the Word page
    const m0 = app.mode, prev = app.docs.active();
    const d = app.docs.create({ text: '# Mixed\n\n' + t + '\n', title: 'Mixed selection test' });
    try {
      app.setMode('simple'); await sleep(600);
      const ta = document.querySelector('.mk-src-ta'); ta.focus();
      const i = ta.value.indexOf('equation') + 2; ta.setSelectionRange(i, i);
      growSelection(); A(ta.value.slice(ta.selectionStart, ta.selectionEnd) === 'equation', 'Simple: word');
      growSelection(); A(ta.value.slice(ta.selectionStart, ta.selectionEnd) === 'Manning equation', 'Simple: run');
      shrinkSelection(); A(ta.value.slice(ta.selectionStart, ta.selectionEnd) === 'equation', 'Simple: Shift+F8 goes back');
      app.setMode('word'); await sleep(700);
      const page = document.querySelector('#editorHost .mk-page[contenteditable="true"]'); A(page, 'Word page');
      const p = [...page.querySelectorAll('p')].find(x => x.textContent.includes('Manning')); A(p, 'the mixed paragraph');
      const tn = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let node, hit = null; while ((node = tn.nextNode())) if (node.data.includes('Manning')) { hit = node; break; }
      page.focus(); const rr = document.createRange(); const k = hit.data.indexOf('Manning') + 3; rr.setStart(hit, k); rr.setEnd(hit, k); getSelection().removeAllRanges(); getSelection().addRange(rr);
      growSelection(); A(getSelection().toString() === 'Manning', 'Word: word → ' + getSelection().toString());
      growSelection(); A(getSelection().toString() === 'Manning equation', 'Word: run → ' + getSelection().toString());
      growSelection(); A(getSelection().toString().endsWith('کیا۔'), 'Word: sentence → ' + getSelection().toString());
      // logical arrows in the Urdu paragraph: ArrowLeft moves forward in the text
      app.settings.set('editing.cursorMovement', 'logical');
      const r2 = document.createRange(); r2.setStart(hit, k); r2.setEnd(hit, k); getSelection().removeAllRanges(); getSelection().addRange(r2);
      const ev = new KeyboardEvent('keydown', { key: getComputedStyle(p).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight', shiftKey: true, bubbles: true, cancelable: true });
      page.dispatchEvent(ev);
      A(ev.defaultPrevented && getSelection().toString() === hit.data[k], 'logical Shift+arrow selects the next letter in reading order: ' + JSON.stringify(getSelection().toString()));
    } finally {
      app.settings.set('editing.cursorMovement', 'visual');
      await app.docs.close(d.id, { force: true }); if (prev && app.docs.get(prev.id)) app.docs.activate(prev.id); app.setMode(m0); await sleep(150);
    }
  });
})();
