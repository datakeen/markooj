// Markooj — the Find and Replace dialog, like Word's: Find, Replace and Go To tabs (Ctrl+H, Ctrl+G, Home → Replace,
// Home → Go To, "More options" on the quick find bar). It drives the same search engine as the quick bar (src/research.js),
// so highlights, Word view and the Markdown source behave the same. "More >>" shows Word's search options: Search
// All / Down / Up, Match case, Find whole words only, Use wildcards, Sounds like, Find all word forms, Match prefix and
// suffix, Ignore punctuation and white space, the Urdu and Arabic options (diacritics, kashida, alef hamza), and the
// Special menu (^p, ^t, ^# …). Go To jumps to a page, line, heading, comment, footnote, table, figure, equation, link or
// citation by number, by +n / -n from where you are, or with Next and Previous.
(function () {
  'use strict';
  const app = window.app;
  if (!app || !app.research || !app.research.find || !app.research.find.engine) return;
  const F = app.research.find.engine, H = app.research.find.helpers;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const mdDoc = () => { const d = app.docs.active(); return d && d.kind === 'markdown' ? d : null; };
  const isWord = () => app.mode === 'word';

  const CSS = `
.mkfd{position:fixed;z-index:60;width:560px;max-width:calc(100vw - 24px);background:var(--chrome-solid,#fbfbfd);color:var(--text,#1d1d1f);border-radius:var(--r-lg,12px);box-shadow:var(--pop-shadow,0 12px 40px rgba(0,0,0,.18),0 0 0 .5px rgba(0,0,0,.1));font:13px/1.4 var(--font,system-ui);display:none;flex-direction:column}
.mkfd.show{display:flex}
.mkfd-head{display:flex;align-items:center;gap:8px;padding:10px 12px 6px 14px;cursor:move;user-select:none}
.mkfd-head b{flex:1;font-weight:600}
.mkfd-x{border:0;background:none;font-size:18px;line-height:1;width:26px;height:26px;border-radius:6px;color:inherit;cursor:pointer}
.mkfd-x:hover{background:var(--hover,rgba(0,0,0,.06))}
.mkfd-tabs{display:flex;gap:2px;padding:0 12px;border-bottom:1px solid var(--line,rgba(0,0,0,.1))}
.mkfd-tabs button{border:0;background:none;color:inherit;font:inherit;padding:6px 12px;border-bottom:2px solid transparent;cursor:pointer}
.mkfd-tabs button.on{border-bottom-color:var(--accent,#0a84ff);font-weight:600}
.mkfd-pane{display:none;flex-direction:column;gap:8px;padding:12px 14px 12px}
.mkfd-pane.on{display:flex}
.mkfd-row{display:grid;grid-template-columns:96px 1fr;align-items:center;gap:8px}
.mkfd-row input,.mkfd-g input,.mkfd select{font:inherit;color:inherit;background:var(--field,#fff);border:1px solid var(--line-strong,rgba(0,0,0,.2));border-radius:6px;padding:5px 8px;min-width:0}
.mkfd-row input:focus,.mkfd-g input:focus{outline:2px solid var(--accent,#0a84ff);outline-offset:-1px}
.mkfd-row input.bad{border-color:#d70015}
.mkfd:not(.rep) .mkfd-rrow,.mkfd:not(.rep) .mkfd-reponly{display:none}
.mkfd-status{min-height:18px;margin:0;color:var(--text-2,#6e6e73);font-size:12px}
.mkfd-status.bad{color:#b3261e}
.mkfd-btns{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.mkfd-btns .sp{flex:1}
.mkfd button.b{font:inherit;color:inherit;background:var(--btn,#fff);border:1px solid var(--line-strong,rgba(0,0,0,.18));border-radius:6px;padding:5px 12px;cursor:pointer;min-width:84px}
.mkfd button.b:hover{background:var(--hover,rgba(0,0,0,.05))}
.mkfd button.b.primary{background:var(--accent,#0a84ff);border-color:var(--accent,#0a84ff);color:#fff}
.mkfd button.b:disabled{opacity:.45;cursor:default}
.mkfd-more{display:none;flex-direction:column;gap:8px;border-top:1px solid var(--line,rgba(0,0,0,.1));padding-top:8px}
.mkfd.more .mkfd-more{display:flex}
.mkfd-more h5{margin:0;font-size:12px;font-weight:600;color:var(--text-2,#6e6e73)}
.mkfd-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:4px 12px}
.mkfd-grid label{display:flex;gap:6px;align-items:center;white-space:nowrap}
.mkfd-grid label.off{opacity:.45}
.mkfd-ar[hidden]{display:none}
.mkfd-menu{position:fixed;z-index:61;background:var(--chrome-solid,#fff);border-radius:8px;box-shadow:var(--pop-shadow,0 8px 30px rgba(0,0,0,.2));padding:4px;display:flex;flex-direction:column;min-width:220px}
.mkfd-menu button{border:0;background:none;font:inherit;color:inherit;text-align:start;padding:5px 10px;border-radius:5px;cursor:pointer;display:flex;justify-content:space-between;gap:12px}
.mkfd-menu button:hover,.mkfd-menu button:focus{background:var(--hover,rgba(0,0,0,.06))}
.mkfd-menu small{color:var(--text-2,#6e6e73);font-family:var(--mono,monospace)}
.mkfd-goto{display:grid;grid-template-columns:180px 1fr;gap:14px}
.mkfd-list{border:1px solid var(--line-strong,rgba(0,0,0,.2));border-radius:6px;height:150px;overflow:auto;padding:2px;background:var(--field,#fff)}
.mkfd-list div{padding:3px 8px;border-radius:4px;cursor:pointer;display:flex;justify-content:space-between}
.mkfd-list div small{color:var(--text-2,#6e6e73)}
.mkfd-list div.on{background:var(--accent,#0a84ff);color:#fff}
.mkfd-list div.on small{color:#fff}
.mkfd-g{display:flex;flex-direction:column;gap:6px}
.mkfd-g p{margin:0;color:var(--text-2,#6e6e73);font-size:12px}
.mkfd-flash{animation:mkfd-flash 1.2s ease}
@keyframes mkfd-flash{0%,40%{background:rgba(255,204,0,.45)}100%{background:transparent}}
`;
  function injectCss() { if (document.getElementById('mkfd-css')) return; const s = document.createElement('style'); s.id = 'mkfd-css'; s.textContent = CSS; document.head.appendChild(s); }

  // ---- options (kept between sessions, like Word)
  const OPTS = ['caseSensitive', 'wholeWord', 'wildcards', 'regex', 'soundsLike', 'wordForms', 'prefix', 'suffix', 'ignorePunct', 'ignoreSpace', 'matchDiacritics', 'kashida', 'alefHamza'];
  const loadOpts = () => { const v = app.settings.get('findDialogOptions', {}); return v && typeof v === 'object' ? v : {}; };
  let opts = { dir: 'all', ...loadOpts() };
  const saveOpts = () => app.settings.set('findDialogOptions', opts);
  const history = k => { const v = app.settings.get(k, []); return Array.isArray(v) ? v : []; };
  const remember = (k, s) => { if (!s) return; app.settings.set(k, [s, ...history(k).filter(x => x !== s)].slice(0, 12)); };

  const GOTO = [
    ['page', app.tm('Page'), app.tm('Enter page number:')], ['line', app.tm('Line'), app.tm('Enter line number:')], ['heading', app.tm('Heading'), app.tm('Enter heading number or words:')],
    ['comment', app.tm('Comment'), app.tm('Enter comment number:')], ['footnote', app.tm('Footnote'), app.tm('Enter footnote number:')], ['table', app.tm('Table'), app.tm('Enter table number:')],
    ['figure', app.tm('Figure'), app.tm('Enter figure number:')], ['equation', app.tm('Equation'), app.tm('Enter equation number:')], ['link', app.tm('Link'), app.tm('Enter link number:')], ['citation', app.tm('Citation'), app.tm('Enter citation number:')],
  ];
  const SPECIAL = [
    ['^p', app.tm('Paragraph mark'), 'both'], ['^t', app.tm('Tab character'), 'both'], ['^?', app.tm('Any character'), 'find'], ['^#', app.tm('Any digit'), 'find'], ['^$', app.tm('Any letter'), 'find'],
    ['^w', app.tm('White space'), 'find'], ['^+', app.tm('Em dash'), 'both'], ['^=', app.tm('En dash'), 'both'], ['^s', app.tm('Nonbreaking space'), 'both'], ['^^', app.tm('Caret character'), 'both'], ['^&', app.tm('Find what text'), 'rep'],
  ];

  const D = { el: null, tab: 'find', kind: 'heading', fresh: true, atEnd: false };

  function build() {
    if (D.el) return;
    injectCss();
    const el = D.el = document.createElement('div');
    el.className = 'mkfd'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'false');
    const cb = (k, label, title) => `<label data-o="${k}" title="${esc(app.t(title))}"><input type="checkbox" data-o="${k}"> ${esc(app.t(label))}</label>`;
    el.innerHTML = `
      <div class="mkfd-head"><b>${esc(app.t('Find and Replace'))}</b><button class="mkfd-x" data-a="close" aria-label="${esc(app.t('Close (Esc)'))}" title="${esc(app.t('Close (Esc)'))}">×</button></div>
      <div class="mkfd-tabs" role="tablist">
        <button role="tab" data-tab="find" title="${esc(app.t('Find (Alt+D)'))}">${esc(app.t('Find'))}</button>
        <button role="tab" data-tab="replace" title="${esc(app.t('Replace (Alt+P)'))}">${esc(app.t('Replace'))}</button>
        <button role="tab" data-tab="goto" title="${esc(app.t('Go To (Alt+G)'))}">${esc(app.t('Go To'))}</button>
      </div>
      <div class="mkfd-pane" data-pane="search">
        <label class="mkfd-row"><span>${esc(app.t('Find what:'))}</span><input class="q" spellcheck="false" list="mkfd-hq" title="${esc(app.t('Find what (Alt+N)'))}"></label>
        <label class="mkfd-row mkfd-rrow"><span>${esc(app.t('Replace with:'))}</span><input class="r" spellcheck="false" list="mkfd-hr" title="${esc(app.t('Replace with (Alt+I)'))}"></label>
        <datalist id="mkfd-hq"></datalist><datalist id="mkfd-hr"></datalist>
        <p class="mkfd-status s1" aria-live="polite"></p>
        <div class="mkfd-btns">
          <button class="b" data-a="more" title="${esc(app.t('More search options (Alt+M)'))}"></button><span class="sp"></span>
          <button class="b mkfd-reponly" data-a="one" title="${esc(app.t('Replace this match and find the next (Alt+R)'))}">${esc(app.t('Replace'))}</button>
          <button class="b mkfd-reponly" data-a="all" title="${esc(app.t('Replace every match in one step; one Undo takes it back (Alt+A)'))}">${esc(app.t('Replace All'))}</button>
          <button class="b primary" data-a="next" title="${esc(app.t('Find Next (Enter, F3); Shift+Enter finds the previous one'))}">${esc(app.t('Find Next'))}</button>
          <button class="b" data-a="close">${esc(app.t('Cancel'))}</button>
        </div>
        <div class="mkfd-more">
          <h5>${esc(app.t('Search options'))}</h5>
          <label>${esc(app.t('Search:'))} <select class="dir"><option value="all">${esc(app.t('All@@search'))}</option><option value="down">${esc(app.t('Down'))}</option><option value="up">${esc(app.t('Up'))}</option></select></label>
          <div class="mkfd-grid">
            ${cb('caseSensitive', app.tm('Match case'), app.tm('Match upper and lower case (Alt+H)'))}${cb('prefix', app.tm('Match prefix'), app.tm('Find words that start with this (Alt+X)'))}${cb('ignorePunct', app.tm('Ignore punctuation'), app.tm('“dont” also finds “don’t” (Alt+S)'))}
            ${cb('wholeWord', app.tm('Find whole words only'), app.tm('Whole words only (Alt+Y)'))}${cb('suffix', app.tm('Match suffix'), app.tm('Find words that end with this (Alt+T)'))}${cb('ignoreSpace', app.tm('Ignore white space'), app.tm('“waterlevel” also finds “water level” (Alt+E)'))}
            ${cb('wildcards', app.tm('Use wildcards'), app.tm('Word wildcards: ? one character, * any text, [abc], [!a], < and > the start and end of a word, @ repeats, {2,4}, ( ) and \\1 in Replace (Alt+U)'))}${cb('soundsLike', app.tm('Sounds like (English)'), app.tm('“Smith” also finds “Smyth” (Alt+K)'))}${cb('wordForms', app.tm('Find all word forms (English)'), app.tm('“analyze” also finds analyzes, analyzed, analyzing and replaces each with the same form of the new word (Alt+W)'))}
            ${cb('regex', app.tm('Use regular expressions'), app.tm('A JavaScript regular expression; $1 in Replace'))}
            <span class="mkfd-ar" hidden>${cb('matchDiacritics', app.tm('Match diacritics (aarab)'), app.tm('Off: کتاب also finds کِتاب'))}</span><span class="mkfd-ar" hidden>${cb('kashida', app.tm('Match kashida'), app.tm('Off: the stretching mark (ـ) is ignored'))}</span><span class="mkfd-ar" hidden>${cb('alefHamza', app.tm('Match alef hamza'), app.tm('Off: ا أ إ آ count as the same letter'))}</span>
          </div>
          <div class="mkfd-btns"><button class="b" data-a="special" title="${esc(app.t('Insert a code such as ^p (paragraph mark) or ^t (tab)'))}">${esc(app.t('Special'))} ▾</button><span class="sp"></span></div>
        </div>
      </div>
      <div class="mkfd-pane" data-pane="goto">
        <div class="mkfd-goto">
          <div><div>${esc(app.t('Go to what:'))}</div><div class="mkfd-list" role="listbox" tabindex="0"></div></div>
          <div class="mkfd-g"><label class="glabel" for="mkfd-g"></label><input id="mkfd-g" class="g" spellcheck="false"><p>${esc(app.t('Enter + and – to move from where you are. Example: +4 moves forward four items. Or leave it empty and use Next and Previous.'))}</p></div>
        </div>
        <p class="mkfd-status s2" aria-live="polite"></p>
        <div class="mkfd-btns"><span class="sp"></span>
          <button class="b" data-a="gprev">${esc(app.t('Previous'))}</button>
          <button class="b primary" data-a="gnext"></button>
          <button class="b" data-a="close">${esc(app.t('Close'))}</button>
        </div>
      </div>`;
    document.body.appendChild(el);
    D.q = el.querySelector('.q'); D.r = el.querySelector('.r'); D.g = el.querySelector('.g'); D.list = el.querySelector('.mkfd-list');
    // drag by the title bar
    const head = el.querySelector('.mkfd-head');
    head.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      const mv = ev => { el.style.left = Math.max(0, Math.min(innerWidth - 80, ev.clientX - dx)) + 'px'; el.style.top = Math.max(0, Math.min(innerHeight - 40, ev.clientY - dy)) + 'px'; el.style.right = 'auto'; };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    });
    el.addEventListener('click', e => {
      const t = e.target.closest('[data-tab]'); if (t) return setTab(t.dataset.tab);
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'close') close(true);
      else if (a === 'more') setMore(!el.classList.contains('more'));
      else if (a === 'next') findNext(1);
      else if (a === 'one') replaceOne();
      else if (a === 'all') replaceAll();
      else if (a === 'special') specialMenu(b);
      else if (a === 'gnext') goNext(1);
      else if (a === 'gprev') goNext(-1);
    });
    el.addEventListener('change', e => {
      const c = e.target.closest('input[type=checkbox][data-o]');
      if (c) { opts[c.dataset.o] = c.checked; normalizeOpts(c.dataset.o); saveOpts(); syncChecks(); changed(); return; }
      if (e.target.classList.contains('dir')) { opts.dir = e.target.value; saveOpts(); }
    });
    D.q.addEventListener('input', app.debounce(() => changed(), 160));
    D.r.addEventListener('input', () => { F.build(); F.r.value = D.r.value; });
    D.g.addEventListener('input', () => relabelGo());
    D.q.addEventListener('focus', () => { D.lastField = 'q'; }); D.r.addEventListener('focus', () => { D.lastField = 'r'; });
    D.list.addEventListener('click', e => { const it = e.target.closest('[data-k]'); if (it) { D.kind = it.dataset.k; renderList(); relabelGo(); D.g.focus(); } });
    D.list.addEventListener('keydown', e => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; e.preventDefault();
      const ks = kinds(); const i = ks.findIndex(k => k[0] === D.kind); D.kind = ks[Math.max(0, Math.min(ks.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))][0]; renderList(); relabelGo();
    });
    el.addEventListener('keydown', onKey);
    app.events.on('i18n:changed', () => { if (!D.el) return; const keep = { tab: D.tab, open: el.classList.contains('show'), q: D.q.value, r: D.r.value }; el.remove(); D.el = null; if (keep.open) { show(keep.tab); D.q.value = keep.q; D.r.value = keep.r; } });
  }
  function onKey(e) {
    const k = e.key.toLowerCase();
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (document.querySelector('.mkfd-menu')) return closeMenu(); return close(true); }
    if (e.key === 'F3') { e.preventDefault(); e.stopPropagation(); return findNext(e.shiftKey ? -1 : 1); }
    if (e.key === 'Enter' && !e.altKey) {
      if (e.target === D.g || e.target === D.list) { e.preventDefault(); e.stopPropagation(); return goNext(1); }
      if (e.target === D.r && !e.ctrlKey) { e.preventDefault(); e.stopPropagation(); return replaceOne(); }
      if (e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') { e.preventDefault(); e.stopPropagation(); return e.ctrlKey && D.tab === 'replace' ? replaceAll() : findNext(e.shiftKey ? -1 : 1); }
    }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && /^[fhg]$/.test(k)) { e.preventDefault(); e.stopPropagation(); return setTab(k === 'f' ? 'find' : k === 'h' ? 'replace' : 'goto'); }
    if (e.altKey && !e.ctrlKey && !e.metaKey) {
      const toggle = { h: 'caseSensitive', y: 'wholeWord', u: 'wildcards', k: 'soundsLike', w: 'wordForms', x: 'prefix', t: 'suffix', s: 'ignorePunct', e: 'ignoreSpace' };
      const act = { d: () => setTab('find'), p: () => setTab('replace'), g: () => setTab('goto'), m: () => setMore(!D.el.classList.contains('more')), n: () => { setTab(D.tab === 'goto' ? 'find' : D.tab); D.q.focus(); D.q.select(); }, i: () => { setTab('replace'); D.r.focus(); D.r.select(); }, r: () => replaceOne(), a: () => replaceAll(), f: () => findNext(1) };
      if (act[k]) { e.preventDefault(); e.stopPropagation(); return act[k](); }
      if (toggle[k] && D.tab !== 'goto') { e.preventDefault(); e.stopPropagation(); opts[toggle[k]] = !opts[toggle[k]]; normalizeOpts(toggle[k]); saveOpts(); syncChecks(); return changed(); }
    }
    if (e.ctrlKey || e.metaKey || /^F\d+$/.test(e.key)) return; // app shortcuts (Ctrl+S …) still work
    e.stopPropagation();
  }
  // options that cannot go together, as in Word
  function normalizeOpts(k) {
    if (!opts[k]) return;
    const pattern = ['wildcards', 'regex'], meaning = ['soundsLike', 'wordForms'], fine = ['prefix', 'suffix', 'ignorePunct', 'ignoreSpace'];
    if (pattern.includes(k)) { for (const x of [...pattern, ...meaning, ...fine]) if (x !== k) opts[x] = false; }
    if (meaning.includes(k)) { for (const x of [...pattern, ...meaning, ...fine, 'caseSensitive']) if (x !== k) opts[x] = false; }
    if (fine.includes(k) || k === 'caseSensitive') { for (const x of [...pattern, ...meaning]) opts[x] = false; }
    if ((k === 'prefix' || k === 'suffix') && opts.wholeWord) opts.wholeWord = false;
    if (k === 'wholeWord') { opts.prefix = opts.suffix = false; }
  }
  function syncChecks() {
    for (const c of D.el.querySelectorAll('input[type=checkbox][data-o]')) c.checked = !!opts[c.dataset.o];
    D.el.querySelector('.dir').value = opts.dir || 'all';
    const ar = /[؀-ۿ]/.test(D.q.value) || /^(ur|ar|fa|ps|sd)\b/.test(String(app.i18n?.language?.() || ''));
    D.el.querySelectorAll('.mkfd-ar').forEach(x => { x.hidden = !ar; });
  }
  function engineOpts() {
    return { caseSensitive: !!opts.caseSensitive, wholeWord: !!opts.wholeWord, regex: !!opts.regex, wildcards: !!opts.wildcards, soundsLike: !!opts.soundsLike, wordForms: !!opts.wordForms,
      prefix: !!opts.prefix, suffix: !!opts.suffix, ignorePunct: !!opts.ignorePunct, ignoreSpace: !!opts.ignoreSpace, ignoreAarab: !opts.matchDiacritics, kashida: !!opts.kashida, alefHamza: !!opts.alefHamza };
  }
  // the dialog is a face of the quick bar's engine: same matches, highlights and replace
  const face = {
    setCount(text, bad) { const s = D.el && D.el.querySelector('.s1'); if (s) { s.textContent = text; s.classList.toggle('bad', !!bad); } D.q && D.q.classList.toggle('bad', !!bad && /pattern/i.test(text)); },
    focus() { if (D.el && D.el.classList.contains('show') && D.tab !== 'goto') D.q.focus({ preventScroll: true }); },
    detach() { if (D.el) D.el.classList.remove('show'); },
  };
  function attach() {
    F.build();
    if (F.el.classList.contains('show')) F.close();
    F.face = face; F.backend = 'text'; F.open = true;
    F.q.value = D.q.value; F.r.value = D.r.value;
    F.opts = { ...F.opts, ...engineOpts() };
  }
  function changed() { D.fresh = true; D.atEnd = false; syncChecks(); if (!D.q.value) { F.clearHighlights(); face.setCount(''); return; } attach(); F.search(false); }

  function show(tab, more) {
    const doc = mdDoc();
    if (!doc) {
      const d = app.docs.active();
      if (d && (d.kind === 'pdf' || d.kind === 'djvu')) { if (tab === 'goto' && app.commands.get('viewer.goToPage')) return app.commands.run('viewer.goToPage'); return F.show(false); }
      app.ui.toast(app.t('Open or create a Markdown document first.'), { kind: 'warn', actions: [{ label: app.t('New document'), run: () => app.commands.run('file.new') }] }); return;
    }
    build();
    const el = D.el;
    // the selection (one line) is what to find, like Word
    let sel = ''; try { sel = app.editors.active()?.getSelection?.()?.text || ''; } catch {}
    if (sel && sel.length < 200 && !sel.includes('\n') && tab !== 'goto') D.q.value = sel;
    else if (!D.q.value && F.q?.value) D.q.value = F.q.value;
    D.el.querySelector('#mkfd-hq').innerHTML = history('findHistory').map(x => `<option value="${esc(x)}">`).join('');
    D.el.querySelector('#mkfd-hr').innerHTML = history('replaceHistory').map(x => `<option value="${esc(x)}">`).join('');
    if (!el.classList.contains('show')) {
      const host = document.querySelector('#editorHost') || document.querySelector('main');
      const r = host ? host.getBoundingClientRect() : { top: 120, right: innerWidth };
      el.style.left = 'auto'; el.style.right = Math.max(12, innerWidth - r.right + 24) + 'px'; el.style.top = Math.max(12, r.top + 16) + 'px';
    }
    el.classList.add('show');
    if (more != null) setMore(!!more); else setMore(el.classList.contains('more') || !!app.settings.get('findDialogMore', false));
    setTab(tab || 'find');
    syncChecks();
    if (tab !== 'goto' && D.q.value) changed();
  }
  function setMore(on) { D.el.classList.toggle('more', on); D.el.querySelector('[data-a="more"]').textContent = on ? '<< ' + app.t('Less') : app.t('More@@search options') + ' >>'; app.settings.set('findDialogMore', on); }
  function setTab(t) {
    D.tab = t;
    D.el.querySelectorAll('.mkfd-tabs button').forEach(b => { const on = b.dataset.tab === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    D.el.querySelector('[data-pane="search"]').classList.toggle('on', t !== 'goto');
    D.el.querySelector('[data-pane="goto"]').classList.toggle('on', t === 'goto');
    D.el.classList.toggle('rep', t === 'replace');
    D.el.setAttribute('aria-label', t === 'goto' ? app.t('Go To') : app.t('Find and Replace'));
    if (t === 'goto') { if (!kinds().some(k => k[0] === D.kind)) D.kind = isWord() ? 'page' : 'heading'; renderList(); relabelGo(); D.g.focus(); D.g.select(); }
    else { const f = t === 'replace' && D.q.value ? D.r : D.q; f.focus(); f.select(); }
  }
  function close(restore) {
    if (!D.el || !D.el.classList.contains('show')) return;
    D.el.classList.remove('show'); closeMenu();
    if (F.face === face) { F.face = null; F.open = false; F.clearHighlights(); }
    if (restore) { try { app.editors.active()?.focus?.(); } catch {} }
  }

  // ---- Find Next, Replace, Replace All
  async function findNext(dir) {
    if (!D.q.value) { face.setCount(app.t('Type what to find first.'), true); D.q.focus(); return false; }
    remember('findHistory', D.q.value);
    if (opts.dir === 'up') dir = -dir;
    attach();
    if (D.fresh) { D.fresh = false; await F.search(true); if (dir < 0 && F.count) { F.cur = (F.cur - 1 + F.count) % F.count; F.go(true); } return F.count > 0; }
    if (!F.count) { await F.search(true); return F.count > 0; }
    if (opts.dir !== 'all') {
      const edge = dir > 0 ? F.cur >= F.count - 1 : F.cur <= 0;
      if (edge && !D.atEnd) { D.atEnd = true; face.setCount(dir > 0 ? app.t('Markooj reached the end of the document. Find Next goes on from the beginning.') : app.t('Markooj reached the beginning of the document. Find Next goes on from the end.')); return false; }
      D.atEnd = false;
    }
    await F.step(dir);
    return true;
  }
  async function replaceOne() {
    if (D.tab !== 'replace') setTab('replace');
    if (!D.q.value) { face.setCount(app.t('Type what to find first.'), true); D.q.focus(); return; }
    remember('replaceHistory', D.r.value);
    attach();
    if (D.fresh || !F.count) { await findNext(1); return; } // the first click finds, the next replaces (as in Word)
    F.replaceOne();
    await sleep(isWord() ? 320 : 80);
    if (F.count) F.go(true); else face.setCount(app.t('All done. Nothing more to replace.'));
  }
  async function replaceAll() {
    if (D.tab !== 'replace') setTab('replace');
    if (!D.q.value) { face.setCount(app.t('Type what to find first.'), true); D.q.focus(); return 0; }
    remember('findHistory', D.q.value); remember('replaceHistory', D.r.value);
    attach();
    const n = F.replaceAll() || 0;
    D.fresh = true;
    face.setCount(n ? app.tn('All done. Markooj made {count} replacements.', n) : app.t('No results'), !n);
    return n;
  }
  // ---- Special ▾ (^p, ^t …)
  function closeMenu() { document.querySelectorAll('.mkfd-menu').forEach(m => m.remove()); }
  function specialMenu(btn) {
    closeMenu();
    const target = D.tab === 'replace' && D.lastField === 'r' ? D.r : D.q;
    const forRep = target === D.r;
    const m = document.createElement('div'); m.className = 'mkfd-menu'; m.setAttribute('role', 'menu');
    m.innerHTML = SPECIAL.filter(s => s[2] === 'both' || (forRep ? s[2] === 'rep' : s[2] === 'find')).map(([code, label]) => `<button role="menuitem" data-code="${esc(code)}">${esc(app.t(label))}<small>${esc(code)}</small></button>`).join('');
    document.body.appendChild(m);
    const r = btn.getBoundingClientRect(); m.style.left = r.left + 'px'; m.style.top = Math.min(innerHeight - m.offsetHeight - 8, r.bottom + 4) + 'px';
    m.addEventListener('click', e => { const b = e.target.closest('[data-code]'); if (!b) return; const c = b.dataset.code; const a = target.selectionStart ?? target.value.length, z = target.selectionEnd ?? a; target.value = target.value.slice(0, a) + c + target.value.slice(z); target.focus(); target.setSelectionRange(a + c.length, a + c.length); closeMenu(); if (target === D.q) changed(); else { F.build(); F.r.value = D.r.value; } });
    m.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); target.focus(); } });
    setTimeout(() => { m.querySelector('button')?.focus(); addEventListener('pointerdown', function off(ev) { if (!m.contains(ev.target)) { closeMenu(); removeEventListener('pointerdown', off, true); } }, true); });
  }

  // ---- Go To
  const kinds = () => GOTO.filter(([k]) => (k === 'page' ? isWord() : k === 'line' ? !isWord() : true));
  function renderList() {
    D.list.innerHTML = kinds().map(([k, label]) => { const n = targets(k).length; return `<div role="option" data-k="${k}" class="${k === D.kind ? 'on' : ''}" aria-selected="${k === D.kind}"><span>${esc(app.t(label))}</span><small>${n}</small></div>`; }).join('');
  }
  function relabelGo() {
    const k = GOTO.find(x => x[0] === D.kind) || GOTO[2];
    D.el.querySelector('.glabel').textContent = app.t(k[2]);
    D.el.querySelector('[data-a="gnext"]').textContent = D.g.value.trim() ? app.t('Go To') : app.t('Next');
    D.el.querySelector('[data-a="gprev"]').disabled = !!D.g.value.trim();
  }
  const WORD_SEL = { heading: 'h1,h2,h3,h4,h5,h6', comment: '.mk-comment', footnote: 'sup.footnote-ref', table: 'table', figure: 'img,pre.mermaid', equation: '.mk-math-block,.katex-display', link: 'a[href]', citation: '.mk-cite' };
  /** Places of one kind: offsets in the Markdown source, or elements on the Word page. */
  function targets(kind) {
    const doc = mdDoc(); if (!doc) return [];
    if (isWord()) {
      const surf = H.surface(); if (!surf) return [];
      if (kind === 'page') return Array.from({ length: app.wordPageCount?.() || 1 }, (_, i) => i + 1);
      const sel = WORD_SEL[kind]; if (!sel) return [];
      const all = [...surf.querySelectorAll(sel)];
      return all.filter(x => !all.some(y => y !== x && y.contains(x)));
    }
    const text = doc.text;
    if (kind === 'line') { const n = text.split('\n').length; return Array.from({ length: n }, (_, i) => i + 1); }
    const A = H.analyze(text);
    const inside = (rs, p) => rs.some(r => p >= r[0] && p < r[1]);
    const skip = [...A.front, ...A.fenced];
    if (kind === 'heading') { const out = []; for (const m of text.matchAll(/^#{1,6}[ \t]+\S.*$/gm)) if (!inside(skip, m.index)) out.push(m.index); return out; }
    if (kind === 'table') { const out = []; let pos = 0, prev = false; for (const ln of text.split('\n')) { const t = /^\s*\|/.test(ln) && !inside(skip, pos); if (t && !prev) out.push(pos); prev = t; pos += ln.length + 1; } return out; }
    const key = { comment: 'comments', footnote: 'fnRefs', figure: 'images', equation: 'displayMath', link: 'links', citation: 'cites' }[kind];
    return (A[key] || []).map(r => r[0]).sort((a, b) => a - b);
  }
  function headingText(kind, t) { if (kind !== 'heading') return ''; if (t instanceof Element) return t.textContent; const doc = mdDoc(); return doc ? doc.text.slice(t, doc.text.indexOf('\n', t) < 0 ? undefined : doc.text.indexOf('\n', t)).replace(/^#+\s*/, '') : ''; }
  function caretPos() {
    if (isWord()) { const s = getSelection(); const surf = H.surface(); return s && s.rangeCount && surf && surf.contains(s.anchorNode) ? s.getRangeAt(0) : null; }
    const doc = mdDoc(); const c = doc && H.caret(doc); return c ? c.start : 0;
  }
  // -1 before, 0 at, 1 after the caret
  function cmp(t, here) {
    if (!isWord()) return t < here ? -1 : t === here ? 0 : 1;
    if (!here) return 1;
    if (t.contains(here.startContainer)) return 0;
    const r = document.createRange(); r.setStartBefore(t); r.collapse(true);
    const c = r.compareBoundaryPoints(Range.START_TO_START, here);
    return c > 0 ? 1 : c === 0 ? 0 : -1;
  }
  function currentIndex(list, kind) {
    if (kind === 'page') return (app.wordCurrentPage?.() || 1) - 1;
    if (kind === 'line') { const doc = mdDoc(); return doc ? H.lineOf(doc.text, caretPos()) : 0; }
    const here = caretPos(); let cur = -1;
    list.forEach((t, i) => { if (cmp(t, here) <= 0) cur = i; });
    return cur;
  }
  function goNext(dir) {
    const kind = D.kind, list = targets(kind), label = app.t((GOTO.find(x => x[0] === kind) || [])[1] || '');
    const status = (t, bad) => { const s = D.el.querySelector('.s2'); s.textContent = t; s.classList.toggle('bad', !!bad); };
    if (!list.length) { status(app.t('This document has no {kind} yet.', { kind: label.toLowerCase() }), true); return false; }
    const v = D.g.value.trim(); let i;
    const cur = currentIndex(list, kind);
    if (!v) {
      if (kind === 'page' || kind === 'line') i = cur + dir;
      else { const here = caretPos(); if (dir > 0) i = list.findIndex(t => cmp(t, here) > 0); else { i = -1; list.forEach((t, k) => { if (cmp(t, here) < 0) i = k; }); } }
    } else if (/^[+-]\d+$/.test(v)) i = cur + +v;
    else if (/^\d+$/.test(v)) i = +v - 1;
    else if (kind === 'heading') { const w = v.toLowerCase(); i = list.findIndex(t => headingText(kind, t).toLowerCase().includes(w)); if (i < 0) { status(app.t('No heading has the words “{words}”.', { words: v }), true); return false; } }
    else { status(app.t('Type a number such as 3, or +2 to move forward two.'), true); return false; }
    if (i == null || i < 0 || i >= list.length) {
      status(!v ? (dir > 0 ? app.t('There is no {kind} after this point. Previous goes back.', { kind: label.toLowerCase() }) : app.t('There is no {kind} before this point. Next goes forward.', { kind: label.toLowerCase() }))
        : app.tn('This document has {count} items of this kind. Type a number from 1 to {count}.', list.length), true);
      return false;
    }
    go(kind, list[i]);
    status(app.t('{kind} {index} of {count}', { kind: label, index: i + 1, count: list.length }));
    return true;
  }
  function go(kind, t) {
    const doc = mdDoc(); if (!doc) return;
    if (isWord()) {
      let el = t;
      if (kind === 'page') {
        const ed = app.editors.active(); const page = ed && ed.page; if (!page) return;
        const ph = (app.layout?.pageSize?.(doc) || { h: 1123 }).h, y = (t - 1) * ph;
        el = [...page.children].find(c => c.offsetTop + c.offsetHeight > y && !c.classList.contains('mk-pmark')) || page.lastElementChild;
      }
      if (!el) return;
      el.scrollIntoView({ block: kind === 'page' ? 'start' : 'center', behavior: 'smooth' });
      try {
        const editable = el.closest('[contenteditable="true"]'); const r = document.createRange();
        if (el.isContentEditable && el.getAttribute('contenteditable') !== 'false') { r.selectNodeContents(el); r.collapse(true); } else { r.setStartBefore(el); r.collapse(true); }
        editable?.focus({ preventScroll: true }); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      } catch {}
      el.classList.remove('mkfd-flash'); void el.offsetWidth; el.classList.add('mkfd-flash'); setTimeout(() => el.classList.remove('mkfd-flash'), 1300);
    } else {
      let at = t;
      if (kind === 'line') { const lines = doc.text.split('\n'); at = 0; for (let k = 0; k < t - 1 && k < lines.length; k++) at += lines[k].length + 1; }
      H.selectSource(doc, at, at);
      try { app.editors.active()?.scrollToLine?.(H.lineOf(doc.text, at)); } catch {}
    }
    setTimeout(() => { if (D.el?.classList.contains('show') && D.tab === 'goto') D.g.focus({ preventScroll: true }); }, 30);
    app.events.emit('find:goto', { kind });
  }

  // ---- commands: Ctrl+H and Ctrl+G open the dialog (the quick bar stays on Ctrl+F)
  const C = (id, def) => app.commands.register(id, def);
  C('edit.findDialog', { label: app.tm('Advanced Find…'), icon: 'search', category: 'Edit', description: app.tm('The Find and Replace dialog with Word’s search options: wildcards, word forms, sounds like, match prefix or suffix, ignore punctuation.'),
    run: (a = {}) => show(a.tab || 'find', a.more != null ? a.more : true) });
  C('edit.replace', { label: app.tm('Replace'), icon: 'search', shortcut: 'Ctrl+H', category: 'Edit', description: app.tm('Find words and replace them with others.'), isEnabled: () => !!app.docs.active(), run: () => show('replace') });
  C('edit.goTo', { label: app.tm('Go To'), icon: 'toc', shortcut: 'Ctrl+G', category: 'Navigate', description: app.tm('Jump to a page, line, heading, comment, footnote, table, figure or equation, or to a page in a PDF or DjVu file.'),
    run: () => { const d = app.docs.active(); if (d && d.kind !== 'markdown' && app.commands.get('viewer.goToPage')) return app.commands.run('viewer.goToPage'); return show('goto'); } });
  try {
    app.tooltips?.register?.('edit.replace', { title: app.tm('Replace (Ctrl+H)'), description: app.tm('Find words and replace them with others. More >> shows Word’s search options.') });
    app.tooltips?.register?.('edit.goTo', { title: app.tm('Go To (Ctrl+G)'), description: app.tm('Jump to a page, line, heading, comment, footnote, table, figure or equation.') });
  } catch {}
  // the bar's Ctrl+F closes the dialog's hold on the engine (find.show detaches the face)
  app.findDialog = { show, close, get open() { return !!(D.el && D.el.classList.contains('show')); }, findNext, replaceOne, replaceAll, goNext, targets, setKind: k => { D.kind = k; if (D.el) { renderList(); relabelGo(); } }, get el() { return D.el; },
    setOptions(o) { opts = { ...opts, ...o }; if (D.el) syncChecks(); }, setText(q, r) { build(); D.q.value = q ?? D.q.value; if (r != null) D.r.value = r; changed(); } };

  // ---- smoke tests
  const A = app.assert;
  async function until(fn, ms = 6000) { const t = Date.now(); while (Date.now() - t < ms) { try { const v = fn(); if (v) return v; } catch {} await sleep(50); } return null; }
  async function withDoc(text, mode, fn) {
    const m0 = app.mode; const keep = { ...opts };
    app.setMode(mode);
    const d = app.docs.create({ text, title: 'find-dialog-test' });
    try { await until(() => app.editors.active()?.doc === d || (mode === 'simple' && document.querySelector('#editorHost textarea.mk-src-ta'))); await sleep(300); return await fn(d); }
    finally { close(); opts = keep; saveOpts(); await app.docs.close(d.id, { force: true }); app.setMode(m0); }
  }
  app.tests.register('find dialog: Word search options (wildcards, word forms, sounds like, prefix, suffix, ignore punctuation, ^ codes) and keeping capitals', async () => {
    F.build();
    const run = (q, o, text) => { F.soundText = text; F.q.value = q; F.opts = { caseSensitive: false, wholeWord: false, regex: false, ignoreAarab: true, ...o }; const re = F.regex(); return [...text.matchAll(re)].map(m => m[0]); };
    const keepFace = F.face; F.face = null;
    try {
      A(run('<(wat)er>', { wildcards: true }, 'water waterway freshwater water.').join() === 'water,water', 'wildcards < >: ' + run('<(wat)er>', { wildcards: true }, 'water waterway freshwater water.'));
      A(run('b?d', { wildcards: true }, 'bed bad bid bud bd').length === 4 && run('[!b]ed', { wildcards: true }, 'bed red fed').join() === 'red,fed', 'wildcards ? and [!]');
      A(run('10{2,}', { wildcards: true }, '10 100 1000').join() === '100,1000', 'wildcards {n,}');
      A(run('analyze', { wordForms: true }, 'We analyze, she analyzes, they analyzed, analyzing it; analyzer.').join() === 'analyze,analyzes,analyzed,analyzing', 'word forms: ' + run('analyze', { wordForms: true }, 'We analyze, she analyzes, they analyzed, analyzing it; analyzer.'));
      A(run('write', { wordForms: true }, 'wrote written writes writing').length === 4, 'irregular forms');
      A(run('smith', { soundsLike: true }, 'Smith met Smyth and Smythe, not Jones.').join() === 'Smith,Smyth,Smythe', 'sounds like: ' + run('smith', { soundsLike: true }, 'Smith met Smyth and Smythe, not Jones.'));
      A(run('flow', { prefix: true }, 'flow flows overflow').join() === 'flow,flow', 'prefix') ;
      A(run('flow', { suffix: true }, 'flow flows overflow').join() === 'flow,flow', 'suffix');
      A(run('dont', { ignorePunct: true }, "don't stop").join() === "don't", 'ignore punctuation');
      A(run('waterlevel', { ignoreSpace: true }, 'the water level rose').join() === 'water level', 'ignore white space');
      A(run('end.^pNext', {}, 'The end.\n\nNext part').length === 1 && run('^#^#', {}, 'a 12 b').join() === '12', '^p and ^#');
      A(run('کتاب', {}, 'کِتاب اور کتاب').length === 2, 'Urdu: diacritics ignored by default');
      F.q.value = 'this word'; F.r.value = 'that word'; F.opts = { caseSensitive: false };
      let re = F.regex();
      A(F.replacement({ text: 'This word' }, re) === 'That word' && F.replacement({ text: 'THIS WORD' }, re) === 'THAT WORD' && F.replacement({ text: 'this word' }, re) === 'that word', 'keeps capitals');
      F.q.value = 'analyze'; F.r.value = 'examine'; F.opts = { wordForms: true }; re = F.regex();
      A(['analyzes', 'analyzed', 'analyzing', 'Analyze'].map(t => F.replacement({ text: t }, re)).join() === 'examines,examined,examining,Examine', 'word forms replace: ' + ['analyzes', 'analyzed', 'analyzing', 'Analyze'].map(t => F.replacement({ text: t }, re)));
      F.q.value = '(<[A-Z][a-z]@>) (<[A-Z][a-z]@>)'; F.r.value = '\\2, \\1'; F.opts = { wildcards: true, caseSensitive: true }; re = F.regex();
      A(F.replacement({ text: 'John Smith' }, re) === 'Smith, John', 'wildcard groups \\1 \\2');
      F.q.value = 'x'; F.r.value = '[^&]^t'; F.opts = {}; re = F.regex();
      A(F.replacement({ text: 'x' }, re) === '[x]\t', '^& and ^t in Replace');
    } finally { F.soundText = null; F.face = keepFace; F.q.value = ''; F.r.value = ''; F.opts = { caseSensitive: false, wholeWord: false, regex: false, ignoreAarab: true }; }
  });
  app.tests.register('find dialog: Ctrl+H opens Find, Replace, Go To; Replace All in one step; Go To a heading, line, table and page', async () => {
    const text = '# Intro\n\nThis word is here. this word again.\n\n## Methods\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n## Results\n\nThe end.\n';
    await withDoc(text, 'simple', async d => {
      await app.commands.run('edit.replace'); await sleep(150);
      const el = D.el;
      A(el.classList.contains('show') && D.tab === 'replace' && el.querySelector('.mkfd-rrow').offsetParent, 'Replace tab is open');
      A([...el.querySelectorAll('.mkfd-tabs button')].map(b => b.textContent).join('|') === [app.t('Find'), app.t('Replace'), app.t('Go To')].join('|'), 'three tabs');
      setMore(true); await sleep(50);
      A(el.querySelector('.mkfd-more').offsetParent && el.querySelectorAll('.mkfd-grid input[type=checkbox]').length >= 10, 'More >> shows the search options');
      opts = { dir: 'all' }; syncChecks();
      D.q.value = 'this word'; D.r.value = 'that word'; changed(); await sleep(250);
      A(/2/.test(el.querySelector('.s1').textContent), 'counts the matches: ' + el.querySelector('.s1').textContent);
      try { await app.mk.invoke('smoke-shot', 'find-dialog'); } catch {}
      const n = await replaceAll(); await sleep(250);
      A(n === 2 && /That word is here\. that word again\./.test(d.text), 'Replace All keeps the capitals: ' + d.text.split('\n')[2]);
      setTab('goto'); await sleep(60);
      A(!kinds().some(k => k[0] === 'page') && kinds().some(k => k[0] === 'line'), 'source view: Line, not Page');
      D.kind = 'heading'; D.g.value = '3'; relabelGo();
      A(goNext(1), 'Go To heading 3');
      const ta = document.querySelector('#editorHost textarea.mk-src-ta');
      A(ta && d.text.slice(ta.selectionStart, ta.selectionStart + 10) === '## Results', 'the caret is on heading 3: ' + JSON.stringify(ta && d.text.slice(ta.selectionStart, ta.selectionStart + 10)));
      D.g.value = 'meth'; A(goNext(1) && d.text.slice(ta.selectionStart, ta.selectionStart + 10) === '## Methods', 'Go To a heading by its words');
      D.kind = 'table'; D.g.value = ''; ta.setSelectionRange(0, 0); A(goNext(1) && d.text[ta.selectionStart] === '|', 'Next table');
      D.kind = 'line'; D.g.value = '5'; A(goNext(1) && H.lineOf(d.text, ta.selectionStart) === 4, 'Go To line 5');
      D.kind = 'heading'; D.g.value = '9'; A(!goNext(1) && /3/.test(el.querySelector('.s2').textContent), 'a number past the end says how many there are');
    });
    await withDoc(text, 'word', async () => {
      await app.commands.run('edit.goTo'); await sleep(200);
      A(D.tab === 'goto' && kinds()[0][0] === 'page', 'Word view: Go To starts with Page');
      D.kind = 'heading'; D.g.value = '2'; relabelGo();
      A(goNext(1), 'Word view: Go To heading 2');
      const s = getSelection(); const h = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement).closest('h1,h2,h3');
      A(h && /Methods/.test(h.textContent), 'the caret is in “Methods”');
      D.kind = 'page'; D.g.value = '1'; A(goNext(1), 'Go To page 1');
      try { await app.mk.invoke('smoke-shot', 'find-dialog-goto'); } catch {}
      setTab('find'); D.q.value = 'word'; changed(); await sleep(250);
      A(await findNext(1) && F.count === 2, 'Word view: Find Next finds both: ' + F.count);
    });
  });
})();
