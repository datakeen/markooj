/* i18n-aliases: t */
// Markooj — Writing Assistant UI: the side pane (Writing Assistant and Thesaurus), F7 Editor, goals,
// Review tab groups, status-bar score, File → Options → Writing, the document context menu with
// synonyms, double-click synonyms and word completion ("Suggest words as I type", off by default).
(function () {
  'use strict';
  const app = window.app, W = app && app.writing, R = window.MkWritingRules;
  if (!app || !W || !W.check || !R) return;
  const esc = app.esc, mk = window.mk || {};
  const S = W.settings;
  const cmd = (id, def) => app.commands.register(id, def);
  const tip = (id, title, description) => { try { app.tooltips?.register?.(id, { title, description }); } catch {} };
  const toast = (m, o) => app.ui.toast(m, o);
  const icon = n => `<svg class="i"><use href="#${n}"/></svg>`;

  // ---- icons of our own (ids start with mkw- so they never collide with the shell's)
  const ICONS = {
    'mkw-assist': '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/><path d="M19 15v4M17 17h4M21 3l.01.01"/>',
    'mkw-book': '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5z"/><path d="M4 19a2 2 0 0 1 2-2h13M9 7h6M9 11h4"/>',
    'mkw-goal': '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6" fill="currentColor"/>',
    'mkw-accept': '<path d="m3 12 4 4L17 6"/><path d="m11 16 2 2L21 8"/>',
    'mkw-abc': '<path d="m3 16 3-8 3 8M4 13.5h4M12 8v8h2.5a2 2 0 0 0 0-4H12M12 12h2a2 2 0 0 0 0-4h-2M21 9a3 3 0 1 0 0 6"/>',
    'mkw-complete': '<path d="M3 12h7M12 6v12"/><path d="M15 12h1.5M19 12h1.5"/>',
    'mkw-globe': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  };
  (function injectIcons() {
    const defs = document.querySelector('body > svg defs') || document.querySelector('svg defs');
    if (!defs) return;
    for (const [id, d] of Object.entries(ICONS)) {
      if (document.getElementById(id)) continue;
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'symbol');
      s.setAttribute('id', id); s.setAttribute('viewBox', '0 0 24 24'); s.innerHTML = d; defs.appendChild(s);
    }
  })();

  // =================================================================== side pane
  let pane = null, view = null, filter = 'all', selId = null, thesTarget = null, thesWord = '';
  let ignOpen = false;
  // more views from add-ins (Wording Well): id → { title(), render(body) }
  const views = new Map();
  function ensurePane() {
    if (pane && pane.isConnected) return pane;
    const mid = document.querySelector('.mid-inner') || document.getElementById('editorHost')?.parentElement;
    if (!mid) return null;
    pane = document.createElement('aside');
    pane.className = 'mkw-pane'; pane.id = 'mkwPane'; pane.setAttribute('aria-label', app.t('Writing Assistant')); pane.hidden = true;
    pane.innerHTML = `<div class="mkw-p-head"><b class="mkw-p-title"></b><button type="button" class="mkw-p-x" data-tip="${esc(app.t('Close'))}" data-tip-d="${esc(app.t('Close this pane. Esc goes back to the document.'))}" aria-label="${esc(app.t('Close'))}">${icon('x')}</button></div><div class="mkw-p-body"></div>`;
    pane.querySelector('.mkw-p-x').addEventListener('click', () => closePane());
    pane.addEventListener('keydown', e => { if (e.key === 'Escape' && !W.cardOpen()) { e.preventDefault(); e.stopPropagation(); try { app.editors.active()?.focus?.(); } catch {} } });
    mid.appendChild(pane);
    return pane;
  }
  function openPane(v) {
    if (!ensurePane()) return;
    view = v; pane.hidden = false; pane.dataset.view = v;
    document.body.classList.add('mkw-pane-open');
    paneTitle();
    if (views.has(v)) { try { views.get(v).render(pane.querySelector('.mkw-p-body')); } catch (e) { console.error('pane view', v, e); } }
    else if (v === 'assistant') renderAssistant(true); else renderThesaurus();
    app.events.emit('writing:pane', { view: v, open: true });
    app.events.emit('ribbon:changed');
  }
  function closePane() {
    if (!pane) return;
    pane.hidden = true; view = null; document.body.classList.remove('mkw-pane-open'); W.setActive(null);
    app.events.emit('writing:pane', { open: false }); app.events.emit('ribbon:changed');
    try { app.editors.active()?.focus?.(); } catch {}
  }
  function paneTitle() {
    if (!pane) return;
    const t = views.has(view) ? views.get(view).title() : view === 'thesaurus' ? app.t('Thesaurus') : app.t('Writing Assistant');
    pane.querySelector('.mkw-p-title').textContent = t; pane.setAttribute('aria-label', t);
    const x = pane.querySelector('.mkw-p-x'); if (x) { x.dataset.tip = app.t('Close'); x.dataset.tipD = app.t('Close this pane. Esc goes back to the document.'); x.setAttribute('aria-label', app.t('Close')); }
  }
  // a new interface language: the open pane and the status-bar score are drawn again
  app.events.on('i18n:changed', () => {
    try { if (pane && !pane.hidden) { paneTitle(); if (views.has(view)) views.get(view).render(pane.querySelector('.mkw-p-body')); else if (view === 'assistant') renderAssistant(); else if (view === 'thesaurus') renderThesaurus(); } paintStatus(); } catch (e) { console.warn('writing i18n', e); }
  });
  W.pane = { open: openPane, close: closePane, get view() { return pane && !pane.hidden ? view : null; }, get el() { return pane; },
    /** add-ins: a view of this pane, { title: () => text, render: body => … }; returns a function that removes it */
    addView(id, def) { views.set(String(id), def); return () => { views.delete(String(id)); if (view === id) closePane(); }; } };

  // ---- score ring
  function ring(score, size = 64, stroke = 6) {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, off = c * (1 - score / 100);
    const col = score >= 85 ? 'var(--mkw-green)' : score >= 65 ? 'var(--mkw-blue)' : score >= 45 ? 'var(--mkw-orange)' : 'var(--mkw-red)';
    return `<svg class="mkw-ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="${stroke}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})" style="transition:stroke-dashoffset .6s var(--ease,ease)"/><text x="50%" y="50%" dy=".35em" text-anchor="middle" class="mkw-ring-n">${score}</text></svg>`;
  }
  const verdict = s => (s >= 90 ? app.t('Excellent') : s >= 75 ? app.t('Good') : s >= 55 ? app.t('Getting there') : app.t('Needs work'));
  const GOAL_LABEL = { audience: { general: app.tm('General'), knowledgeable: app.tm('Knowledgeable'), expert: app.tm('Expert') }, formality: { informal: app.tm('Informal'), neutral: app.tm('Neutral'), formal: app.tm('Formal') }, domain: { general: app.tm('General'), academic: app.tm('Academic'), business: app.tm('Business') } };
  // category names (rules.js keeps them in English; the pane shows them in the interface language)
  const CAT_NAME = { correctness: app.tm('Correctness'), clarity: app.tm('Clarity'), engagement: app.tm('Engagement'), delivery: app.tm('Delivery') };
  const catName = k => app.t(CAT_NAME[k] || R.CAT_LABEL[k] || k);
  // parts of speech of the thesaurus (WordNet)
  const POS_NAME = { noun: app.tm('noun'), verb: app.tm('verb'), adjective: app.tm('adjective'), adverb: app.tm('adverb') };

  function renderAssistant(focusList) {
    if (!pane || pane.hidden || view !== 'assistant') return;
    const body = pane.querySelector('.mkw-p-body');
    const doc = app.docs.active();
    if (!doc || doc.kind !== 'markdown') { body.innerHTML = `<p class="mkw-empty">${app.th('Open a Markdown document to see writing suggestions.')}</p>`; return; }
    const st = W.state(doc); const g = S.goals();
    const list = st.findings || [];
    const c = st.counts || { correctness: 0, clarity: 0, engagement: 0, delivery: 0 };
    const shown = filter === 'all' ? list : list.filter(f => f.cat === filter);
    const lang = W.languageFor(doc);
    const langName = app.t(lang.name);
    const status = !S.on() && !S.spell() ? app.t('Checking is off.') : st.status === 'checking' ? app.t('Checking…') : W.engine.harper === 'loading' ? app.t('Starting the grammar checker…') : lang.unsupported ? app.t('Add the {language} language pack in File → Options → Language to check spelling and grammar. Until then Markooj does not check {language} text.', { language: langName }) : '';
    const safe = W.safeCount(doc);
    const scrollTop = body.querySelector('.mkw-list')?.scrollTop || 0;
    body.innerHTML = `
      <div class="mkw-score">${ring(st.text == null ? 100 : st.score)}<div><div class="mkw-s-v">${st.text == null ? app.th('Checking…') : esc(verdict(st.score))}</div><div class="mkw-s-n">${list.length ? app.th('{count} suggestions', { count: list.length }) : st.text == null ? '' : app.th('No suggestions')} · ${esc(langName)}</div><div class="mkw-s-st" aria-live="polite">${esc(status)}</div></div></div>
      <button type="button" class="mkw-goals" data-tip="${esc(app.t('Goals'))}" data-tip-d="${esc(app.t('Tell Markooj who you write for. Goals change which suggestions you see.'))}">${icon('mkw-goal')}<span>${app.th('Goals: {audience} · {formality} · {domain}', { audience: app.t(GOAL_LABEL.audience[g.audience]), formality: app.t(GOAL_LABEL.formality[g.formality]), domain: app.t(GOAL_LABEL.domain[g.domain]) })}</span></button>
      <div class="mkw-tabs" role="tablist" aria-label="${esc(app.t('Categories'))}">${['all', ...R.CATS].map(k => `<button type="button" role="tab" class="mkw-tab${filter === k ? ' on' : ''}" data-k="${k}" aria-selected="${filter === k}"${k !== 'all' ? ` data-tip="${esc(catName(k))}" data-tip-d="${esc(app.t(catDesc[k]))}"` : ''}>${k === 'all' ? '' : `<span class="mkw-dot" style="background:${W.CAT_COLOR[k]}"></span>`}<span>${k === 'all' ? app.th('All') : esc(catName(k))}</span><em>${k === 'all' ? list.length : c[k] || 0}</em></button>`).join('')}</div>
      ${safe ? `<button type="button" class="mkw-acceptall" data-tip="${esc(app.t('Accept all safe fixes'))}" data-tip-d="${esc(app.tn('Apply the {count} fixes that cannot change your meaning (repeated words, a/an, spelling style, wordy phrases). One Ctrl+Z takes them all back.', safe))}">${icon('mkw-accept')}<span>${app.th('Accept {count} safe fixes', { count: safe })}</span></button>` : ''}
      <div class="mkw-list" role="listbox" tabindex="0" aria-label="${esc(app.t('Suggestions'))}">${shown.length ? '' : `<div class="mkw-empty">${st.text == null ? app.th('Checking your document…') : filter === 'all' ? app.th('Nothing to fix. Nice writing!') : app.th('Nothing in this category.')}</div>`}</div>
      <div class="mkw-p-foot">${app.th('Underlines:')} <span style="color:var(--mkw-red)">■</span> ${app.th('correctness')} <span style="color:var(--mkw-blue)">■</span> ${app.th('clarity')} <span style="color:var(--mkw-green)">■</span> ${app.th('engagement')} <span style="color:var(--mkw-purple)">■</span> ${app.th('delivery')}. ${app.th('↑↓ move, Enter accepts, Delete dismisses.')}</div>`;
    const lb = body.querySelector('.mkw-list');
    const max = 300;
    // accepted and dismissed suggestions of this session stay in place, each with Undo
    const showDone = app.settings.get('writingShowDone', true) !== false;
    const done = W.done(doc).filter(e => filter === 'all' || e.f.cat === filter);
    const rows = shown.slice(0, max).map(f => ({ pos: f.start, f }));
    if (showDone) for (const e of done) rows.push({ pos: e.a != null ? e.a : e.pos, e });
    rows.sort((a, b) => a.pos - b.pos);
    if (rows.length) lb.querySelector('.mkw-empty')?.remove();
    if (done.length) lb.insertAdjacentHTML('beforebegin', `<div class="mkw-donebar"><span>${app.th('{count} done in this session', { count: done.length })}</span><button type="button" class="mkw-link" data-done-toggle>${showDone ? app.th('Hide them') : app.th('Show them')}</button></div>`);
    for (const { f, e } of rows) {
      if (e) {
        const dn = document.createElement('div'); dn.className = 'mkw-item mkw-done' + (e.kind === 'dismissed' ? ' x' : ''); dn.dataset.done = e.id;
        const lost = e.kind === 'accepted' && e.a == null;
        dn.innerHTML = `<div class="mkw-i-row"><span class="mkw-ok" aria-hidden="true">${e.kind === 'accepted' ? '✓' : '–'}</span><span class="mkw-i-title">${esc(e.f.title || '')}</span></div><span class="mkw-i-txt">${e.kind === 'accepted' ? `<span class="mkw-del">${esc(e.f.text.slice(0, 40))}</span> → <b>${esc(e.rep === '' ? app.t('remove') : e.rep.slice(0, 40))}</b>` : `<span class="mkw-plain">${esc(e.f.text.slice(0, 50))}</span>`}</span><div class="mkw-done-st"><span>${lost ? app.th('Accepted. The text was edited there since.') : e.kind === 'accepted' ? app.th('Accepted') : app.th('Dismissed')}</span>${lost ? '' : `<button type="button" class="mkw-link" data-undo="${e.id}">${app.th('Undo')}</button>`}</div>`;
        lb.appendChild(dn); continue;
      }
      const it = document.createElement('div');
      it.className = 'mkw-item' + (f.id === selId ? ' sel' : ''); it.setAttribute('role', 'option'); it.dataset.id = f.id; it.setAttribute('aria-selected', String(f.id === selId));
      const fixes = f.rule === 'spelling' ? [] : f.replacements || [];
      // struck through only when something replaces it (or it is a misspelling): a passive-voice hint has no fix, and a
      // struck "were checked" would read as "delete these words"
      const strike = fixes.length || f.rule === 'spelling';
      const snippet = f.wide ? `<span class="mkw-i-txt">${esc(f.text.slice(0, 70))}${f.text.length > 70 ? '…' : ''}</span>` : `<span class="mkw-i-txt"><span class="${strike ? 'mkw-del' : 'mkw-plain'}">${esc(f.text.slice(0, 40))}</span>${fixes.length ? ` → <b>${esc(fixes[0] === '' ? app.t('remove') : fixes[0])}</b>` : ''}</span>`;
      it.innerHTML = `<div class="mkw-i-row"><span class="mkw-dot" style="background:${W.CAT_COLOR[f.cat]}"></span><span class="mkw-i-title">${esc(f.title || '')}</span></div>${snippet}`;
      if (f.id === selId) { const box = document.createElement('div'); box.className = 'mkw-i-card'; W.renderCard(f, box, { doc, onDone: () => { selId = nextId(f.id); } }); it.appendChild(box); }
      lb.appendChild(it);
    }
    if (shown.length > max) lb.insertAdjacentHTML('beforeend', `<div class="mkw-empty">${app.th('{count} more. Fix some of these to see the rest.', { count: shown.length - max })}</div>`);
    // what was ignored can be seen and turned back on here
    const igW = [...W.ignoredWords], igR = W.ignoredRuleList();
    if (igW.length || igR.length) lb.insertAdjacentHTML('beforeend', `<details class="mkw-ign"${ignOpen ? ' open' : ''}><summary>${app.th('Ignored ({count})', { count: igW.length + igR.length })}</summary>${igW.map(w => `<div class="mkw-ign-r"><span>${esc(w)} <small>${app.th('word, this session')}</small></span><button type="button" class="mkw-link" data-unword="${esc(w)}">${app.th('Check again')}</button></div>`).join('')}${igR.map(r => `<div class="mkw-ign-r"><span>${esc(r.title)} <small>${app.th('rule')}</small></span><button type="button" class="mkw-link" data-unrule="${esc(r.id)}">${app.th('Turn on')}</button></div>`).join('')}</details>`);
    lb.querySelector('.mkw-ign')?.addEventListener('toggle', ev => { ignOpen = ev.target.open; });
    lb.scrollTop = scrollTop;
    body.querySelector('.mkw-goals').addEventListener('click', () => goalsDialog());
    body.querySelectorAll('.mkw-tab').forEach(b => b.addEventListener('click', () => { filter = b.dataset.k; renderAssistant(); }));
    body.querySelector('.mkw-acceptall')?.addEventListener('click', e => { app.ui.ripple?.(e.currentTarget); const n = W.acceptAllSafe(doc); toast(n ? app.tn('Accepted {count} fixes. Press Ctrl+Z to undo.', n) : app.t('No safe fixes left.')); });
    body.querySelector('[data-done-toggle]')?.addEventListener('click', () => app.settings.set('writingShowDone', !showDone));
    lb.addEventListener('click', e => {
      const u = e.target.closest('[data-undo]'); if (u) { if (!W.undoDone(+u.dataset.undo, doc)) toast(app.t('Nothing to undo here: the text was edited at those places since.'), { kind: 'info' }); return; }
      const uw = e.target.closest('[data-unword]'); if (uw) { W.unignoreWord(uw.dataset.unword); return; }
      const ur = e.target.closest('[data-unrule]'); if (ur) { W.unignoreRule(ur.dataset.unrule); return; }
      const it = e.target.closest('.mkw-item'); if (!it || it.classList.contains('mkw-done') || e.target.closest('.mkw-i-card')) return; select(it.dataset.id, true);
    });
    lb.addEventListener('keydown', onListKey);
    if (focusList) setTimeout(() => lb.focus({ preventScroll: true }), 30);
  }
  const catDesc = { correctness: app.tm('Spelling, grammar, punctuation and wrong prepositions.'), clarity: app.tm('Long sentences, wordy phrases, passive voice, undefined abbreviations and consistency.'), engagement: app.tm('Plain or overused words and repeated sentence starts.'), delivery: app.tm('Tone for your goals: contractions, informal words, hedging.') };
  function shownList() { const doc = app.docs.active(); const list = doc ? W.state(doc).findings : []; return filter === 'all' ? list : list.filter(f => f.cat === filter); }
  function nextId(id) { const l = shownList(); const i = l.findIndex(f => f.id === id); return (l[i + 1] || l[i - 1] || {}).id || null; }
  function select(id, toggle) {
    selId = toggle && selId === id ? null : id;
    renderAssistant();
    const it = pane?.querySelector(`.mkw-item[data-id="${id}"]`); it?.scrollIntoView({ block: 'nearest' });
    const doc = app.docs.active(); const f = doc && W.state(doc).findings.find(x => x.id === id);
    if (f && selId) reveal(f);
    else W.setActive(null);
  }
  /** Scroll the document to a finding and mark it. */
  function reveal(f) {
    const p = W.painted().find(x => x.f.id === f.id);
    if (p) {
      const el = p.range.startContainer.parentElement;
      const r = p.range.getBoundingClientRect();
      let sc = el; while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight && /(auto|scroll)/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
      if (sc && sc !== document.body) { const sr = sc.getBoundingClientRect(); if (r.top < sr.top + 40 || r.bottom > sr.bottom - 40) sc.scrollBy({ top: r.top - sr.top - sr.height / 3, behavior: 'smooth' }); }
      W.setActive(f.id);
    } else if (app.mode === 'simple') { try { app.editors.active()?.setSelection?.(f.start, f.end); } catch {} }
    else { try { const ed = app.editors.active(); const line = app.docs.active().text.slice(0, f.start).split('\n').length - 1; ed?.scrollToLine?.(line); } catch {} }
  }
  W.reveal = reveal;
  function onListKey(e) {
    const l = shownList(); if (!l.length) return;
    let i = l.findIndex(f => f.id === selId);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); i = e.key === 'ArrowDown' ? Math.min(l.length - 1, i + 1) : Math.max(0, i < 0 ? 0 : i - 1); select(l[i].id); pane.querySelector('.mkw-list')?.focus({ preventScroll: true }); }
    else if (e.key === 'Enter' && i >= 0) { e.preventDefault(); const f = l[i]; const fx = W.fixesFor(f); if (fx.length) { selId = nextId(f.id); W.accept(f, fx[0]); } }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && i >= 0) { e.preventDefault(); const f = l[i]; selId = nextId(f.id); W.dismiss(f); }
    else if (e.key === 'Home') { e.preventDefault(); select(l[0].id); }
    else if (e.key === 'End') { e.preventDefault(); select(l[l.length - 1].id); }
  }
  const rerender = app.debounce(() => { if (view === 'assistant') renderAssistant(); }, 120);
  ['writing:changed', 'writing:status', 'writing:engine', 'doc:active', 'settings:changed'].forEach(ev => app.events.on(ev, rerender));

  // ---- goals
  async function goalsDialog() {
    const g = S.goals();
    const body = document.createElement('div'); body.className = 'mkw-goalsdlg';
    const t = app.t;
    const row = (key, title, desc, opts) => `<div class="mkw-g-row"><div><b>${esc(title)}</b><small>${esc(desc)}</small></div><div class="mkw-seg" role="radiogroup" aria-label="${esc(title)}">${opts.map(([v, l, d]) => `<button type="button" role="radio" data-k="${key}" data-v="${v}" aria-checked="${g[key] === v}" class="${g[key] === v ? 'on' : ''}" data-tip="${esc(l)}" data-tip-d="${esc(d)}">${esc(l)}</button>`).join('')}</div></div>`;
    body.innerHTML = row('audience', t('Audience'), t('Who will read this?'), [['general', t('General'), t('Anyone. Markooj flags long sentences and abbreviations sooner.')], ['knowledgeable', t('Knowledgeable'), t('Readers who know the topic.')], ['expert', t('Expert'), t('Specialists. Longer sentences are fine.')]])
      + row('formality', t('Formality'), t('How formal should it sound?'), [['informal', t('Informal'), t('Contractions and casual words are fine.')], ['neutral', t('Neutral'), t('Everyday writing.')], ['formal', t('Formal'), t('No contractions or casual words; fewer hedges.')]])
      + row('domain', t('Domain'), t('What kind of writing is it?'), [['general', t('General'), t('Most writing.')], ['academic', t('Academic'), t('Papers and theses: passive voice is fine; contractions, “I think” and undefined abbreviations are flagged.')], ['business', t('Business'), t('Reports and email: clear, direct and formal.')]])
      + `<p class="mkw-g-note">${app.th('Goals apply to every document. They change which suggestions you see, never your text.')}</p>`;
    body.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; g[b.dataset.k] = b.dataset.v; body.querySelectorAll(`[data-k="${b.dataset.k}"]`).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', String(x === b)); }); app.ui.ripple?.(b); });
    const v = await app.ui.dialog({ title: app.t('Writing goals'), body, buttons: [{ label: app.t('Cancel'), value: 'cancel' }, { label: app.t('Reset'), value: 'reset' }, { label: app.t('OK'), value: 'ok', primary: true }] });
    if (v === 'ok') app.settings.set('writingGoals', g);
    else if (v === 'reset') app.settings.set('writingGoals', { ...R.DEFAULT_GOALS });
  }
  W.goalsDialog = goalsDialog;

  // =================================================================== thesaurus pane
  function selectedWordTarget() {
    const doc = app.docs.active(); if (!doc) return null;
    const ae = document.activeElement;
    if (app.mode === 'simple' || (ae && ae.tagName === 'TEXTAREA' && ae.classList.contains('mk-src-ta'))) {
      const ta = document.querySelector('#editorHost textarea.mk-src-ta'); if (!ta) return null;
      let s = ta.selectionStart, e = ta.selectionEnd; const v = ta.value;
      if (s === e) { while (s > 0 && /[\p{L}'’-]/u.test(v[s - 1])) s--; while (e < v.length && /[\p{L}'’-]/u.test(v[e])) e++; }
      const word = v.slice(s, e).replace(/^['’-]+|['’-]+$/g, '');
      return word ? { kind: 'simple', start: s + v.slice(s, e).indexOf(word), end: s + v.slice(s, e).indexOf(word) + word.length, word } : null;
    }
    const sel = getSelection(); if (!sel || !sel.rangeCount) return null;
    const host = document.getElementById('editorHost'); if (!host?.contains(sel.anchorNode)) return null;
    const r = sel.getRangeAt(0).cloneRange();
    if (r.collapsed) return wordRangeAt(r.startContainer, r.startOffset);
    const word = String(r).trim(); if (!word || /\s/.test(word) || word.length > 40) return word ? { kind: 'dom', range: r, word } : null;
    return { kind: 'dom', range: r, word };
  }
  function wordRangeAt(node, off) {
    if (!node || node.nodeType !== 3) return null;
    const t = node.data; let s = off, e = off;
    while (s > 0 && /[\p{L}\p{M}'’-]/u.test(t[s - 1])) s--; while (e < t.length && /[\p{L}\p{M}'’-]/u.test(t[e])) e++;
    while (s < e && /['’-]/.test(t[s])) s++; while (e > s && /['’-]/.test(t[e - 1])) e--;
    if (e <= s) return null;
    const r = document.createRange(); r.setStart(node, s); r.setEnd(node, e);
    return { kind: 'dom', range: r, word: t.slice(s, e) };
  }
  /** The word under the mouse (for the context menu): DOM range in Word/Inline, textarea offsets in Simple mode. */
  function wordTargetAt(x, y) {
    const pos = W.caretAt(x, y); if (!pos || !pos.node) return null;
    const host = document.getElementById('editorHost'); if (!host?.contains(pos.node)) return null;
    if (app.mode === 'simple') {
      const mirror = host.querySelector('.mk-src-mirror'); const ln = pos.node.parentElement?.closest('.ln'); if (!mirror || !ln) return null;
      const li = [...mirror.children].indexOf(ln); if (li < 0) return null;
      const w = wordRangeAt(pos.node, pos.offset); if (!w) return null;
      const pre = document.createRange(); pre.setStart(ln, 0); pre.setEnd(w.range.startContainer, w.range.startOffset);
      const text = app.docs.active().text; let off = 0; for (let i = 0, k = 0; i < li; i++) { k = text.indexOf('\n', off); if (k < 0) return null; off = k + 1; }
      const s = off + pre.toString().length;
      return { kind: 'simple', start: s, end: s + w.word.length, word: w.word, range: w.range };
    }
    return wordRangeAt(pos.node, pos.offset);
  }
  W.wordTargetAt = wordTargetAt;
  /** Replace a target word, keeping its capitalization, through the editor's own typing path (Undo works). */
  W.replaceTarget = async function replaceTarget(target, word) {
    const doc = app.docs.active(); if (!target || !doc || doc.readOnly) return false;
    const rep = R.matchCase(target.word, word);
    if (target.kind === 'simple') {
      const ta = document.querySelector('#editorHost textarea.mk-src-ta');
      if (ta && ta.value.slice(target.start, target.end) === target.word) { ta.focus(); ta.setSelectionRange(target.start, target.end); document.execCommand('insertText', false, rep); return true; }
      const at = doc.text.indexOf(target.word, Math.max(0, target.start - 200));
      if (at < 0) return false;
      doc.setText(doc.text.slice(0, at) + rep + doc.text.slice(at + target.word.length), 'writing'); return true;
    }
    const r = target.range; if (!r || String(r) !== target.word) return false;
    const node = r.startContainer.parentElement;
    const editable = node && (node.isContentEditable);
    if (editable) {
      const ce = node.closest('[contenteditable="true"],[contenteditable="plaintext-only"]'); ce?.focus({ preventScroll: true });
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      if (document.execCommand('insertText', false, rep)) return true;
    }
    // Inline mode (rendered paragraph): find the same word in the Markdown of that paragraph
    const at = W.sourceOffset(r, target.word);
    if (at == null) return false;
    doc.setText(doc.text.slice(0, at) + rep + doc.text.slice(at + target.word.length), 'writing');
    return true;
  };
  /** Source offset of a word shown at a DOM range on the rendered page (nth occurrence inside its block). */
  W.sourceOffset = function sourceOffset(range, word) {
    const doc = app.docs.active(); const el = range.startContainer.parentElement?.closest('[data-line]'); if (!doc || !el) return null;
    const text = doc.text; let fm = 0; try { const raw = mk.frontMatter?.parse?.(text)?.raw || ''; fm = raw ? (raw.match(/\n/g) || []).length + (raw.endsWith('\n') ? 0 : 1) : 0; } catch {}
    const line = +el.getAttribute('data-line') + fm;
    let seg = 0; for (let i = 0; i < line; i++) { const k = text.indexOf('\n', seg); if (k < 0) return null; seg = k + 1; }
    const pre = document.createRange(); pre.setStart(el, 0); pre.setEnd(range.startContainer, range.startOffset);
    const re = new RegExp('(?<![\\p{L}\\p{N}])' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}])', 'gu');
    const n = (pre.toString().match(re) || []).length;
    const p = R.prose(text); re.lastIndex = seg; let m, c = 0;
    while ((m = re.exec(p.text))) { if (c === n) return m.index; c++; }
    return null;
  };
  async function openThesaurus(word, target) {
    const t = target || selectedWordTarget();
    thesTarget = t; thesWord = word || t?.word || thesWord || '';
    openPane('thesaurus');
  }
  W.openThesaurus = openThesaurus;
  async function renderThesaurus() {
    if (!pane || pane.hidden || view !== 'thesaurus') return;
    const body = pane.querySelector('.mkw-p-body');
    const lookUp = esc(app.t('Look up a word'));
    // the target word sits in its own span (changed after a replacement); \u0001 marks its place in the sentence
    const foot = app.th('Click a word to put it in place of “{word}”. Double-click to look it up. Word meanings from WordNet (Princeton University).', { word: '\u0001' }).replace('\u0001', `<span class="mkw-th-target" translate="no">${esc(thesTarget?.word || '—')}</span>`);
    body.innerHTML = `<label class="mkw-th-search">${icon('search')}<input type="search" placeholder="${lookUp}" aria-label="${lookUp}" spellcheck="false" value="${esc(thesWord)}"></label><div class="mkw-th-res" aria-live="polite"><div class="mkw-empty">${app.th('Loading…')}</div></div><div class="mkw-p-foot">${foot}</div>`;
    const inp = body.querySelector('input'); const res = body.querySelector('.mkw-th-res');
    const draw = async () => {
      const w = inp.value.trim(); thesWord = w;
      if (!w) { res.innerHTML = `<div class="mkw-empty">${app.th('Type a word, or select one in your document and press Shift+F7.')}</div>`; return; }
      const r = await W.synonyms(w);
      if (!r) { res.innerHTML = `<div class="mkw-empty">${app.th('Press Enter to try again. The thesaurus didn’t load this time; spelling and grammar checks still work.')}</div>`; return; }
      if (!r.groups.length) { res.innerHTML = `<div class="mkw-empty">${app.th('No synonyms for “{word}”. Check the spelling, or try the base form of the word.', { word: w })}</div>`; return; }
      res.innerHTML = (r.lemma !== w.toLowerCase() ? `<div class="mkw-th-lemma">${app.th('Showing “{word}”', { word: r.lemma })}</div>` : '') + r.groups.map(g => `<section><h4>${esc(POS_NAME[g.pos] ? app.t(POS_NAME[g.pos]) : g.pos)}</h4>${g.meanings.map(m => `<div class="mkw-th-m">${m.gloss ? `<div class="mkw-th-g" lang="en" translate="no">${esc(m.gloss)}</div>` : ''}<div translate="no" class="mkw-chips">${m.words.map(x => `<button type="button" translate="no" class="mkw-chip" data-w="${esc(x)}">${esc(x)}</button>`).join('')}</div>${m.antonyms.length ? `<div class="mkw-th-a">${app.th('Antonyms:')} ${m.antonyms.map(x => `<button type="button" translate="no" class="mkw-chip anto" data-w="${esc(x)}">${esc(x)}</button>`).join(' ')}</div>` : ''}</div>`).join('')}</section>`).join('');
    };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); draw(); } });
    inp.addEventListener('input', app.debounce(draw, 250));
    res.addEventListener('click', async e => {
      const b = e.target.closest('.mkw-chip'); if (!b) return;
      if (e.detail > 1) return;
      app.ui.ripple?.(b);
      if (thesTarget && await W.replaceTarget(thesTarget, b.dataset.w)) { toast(app.t('Replaced with “{word}”.', { word: R.matchCase(thesTarget.word, b.dataset.w) })); thesTarget = null; body.querySelector('.mkw-th-target').textContent = '—'; }
      else { inp.value = b.dataset.w; draw(); }
    });
    res.addEventListener('dblclick', e => { const b = e.target.closest('.mkw-chip'); if (!b) return; inp.value = b.dataset.w; draw(); });
    await draw();
    if (!thesWord) inp.focus();
  }

  // =================================================================== F7: step through spelling and grammar like Word's Editor
  async function editorReview() {
    const doc = app.docs.active();
    if (!doc || doc.kind !== 'markdown') { toast(app.t('Open a Markdown document to check it.'), { kind: 'info' }); return; }
    try { app.editors.active()?.flush?.(); } catch {}
    toast(app.t('Checking spelling and grammar…'));
    await W.check(doc);
    const st = W.state(doc);
    const ids = st.findings.filter(f => !f.wide || f.cat !== 'engagement').map(f => f.id);
    if (!ids.length) { toast(app.t('Spelling and grammar check complete. Markooj found nothing to fix.'), { kind: 'info' }); return; }
    let changed = 0, k = 0;
    for (const id of ids) {
      k++;
      const f = st.all.find(x => x.id === id);
      if (!f || doc.text.slice(f.start, f.end) !== f.text || !st.findings.some(x => x.id === id)) continue;
      reveal(f);
      const fixes = W.fixesFor(f);
      const ex = W.explain(f);
      const ls = doc.text.lastIndexOf('\n', f.start - 1) + 1, le = (x => (x < 0 ? doc.text.length : x))(doc.text.indexOf('\n', f.end));
      const cs = Math.max(ls, f.start - 80), ce = Math.min(le, f.end + 80);
      const body = document.createElement('div'); body.className = 'mkw-f7';
      body.innerHTML = `<div class="mkw-f7-top"><span class="mkw-dot" style="background:${W.CAT_COLOR[f.cat]}"></span><b>${esc(f.title || '')}</b><span class="mkw-f7-n">${app.th('{index} of {total}', { index: k, total: ids.length })}</span></div>
        <p class="mkw-f7-ctx">${cs > ls ? '…' : ''}${esc(doc.text.slice(cs, f.start))}<mark class="mkw-f7-hit c-${f.cat}">${esc(f.text)}</mark>${esc(doc.text.slice(f.end, ce))}${ce < le ? '…' : ''}</p>
        <p class="mkw-f7-msg">${esc(f.message || '')}</p>
        ${f.wide ? '' : `<label class="mkw-f7-lab" for="mkw-f7-to">${app.th('Change to')}</label><input id="mkw-f7-to" class="txt" value="${esc(fixes[0] ?? f.text)}" spellcheck="false">
        ${fixes.length > 1 ? `<div translate="no" class="mkw-chips" role="listbox" aria-label="${esc(app.t('Suggestions'))}">${fixes.map(x => `<button type="button" translate="no" class="mkw-chip" data-s="${esc(x)}">${esc(x === '' ? app.t('(remove)') : x)}</button>`).join('')}</div>` : fixes.length ? '' : `<p class="mkw-c-none">${app.th('No suggestions.')}</p>`}`}
        <details class="mkw-f7-why"><summary>${app.th('Why?')}</summary><p>${esc(ex.text)}</p>${ex.wrong ? `<div class="mkw-ex wrong"><span>✕</span>${esc(ex.wrong)}</div>` : ''}${ex.right ? `<div class="mkw-ex right"><span>✓</span>${esc(ex.right)}</div>` : ''}</details>`;
      const input = body.querySelector('input');
      body.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => { input.value = b.dataset.s; input.focus(); }));
      const spelling = f.rule === 'spelling';
      const buttons = [{ label: app.t('Close'), value: 'close' }];
      if (spelling) buttons.push({ label: app.t('Add to Dictionary'), value: 'add' });
      buttons.push({ label: spelling ? app.t('Ignore All') : app.t('Ignore Rule'), value: 'ignoreAll' }, { label: app.t('Ignore'), value: 'ignore' });
      if (!f.wide) buttons.push({ label: app.t('Change'), value: 'change', primary: true });
      else buttons[buttons.length - 1].primary = true;
      const v = await app.ui.dialog({ title: app.t('Spelling and Grammar'), body, cancelValue: 'close', buttons });
      if (v === 'change') { const rep = input ? input.value : null; if (rep != null && rep !== f.text && await W.accept(f, rep, doc)) changed++; }
      else if (v === 'ignoreAll') { if (spelling) W.ignoreWord(f.text); else W.ignoreRule(f); }
      else if (v === 'add') W.addToDictionary(f.text);
      else if (v === 'ignore') W.dismiss(f, doc);
      else { W.setActive(null); return; }
    }
    W.setActive(null);
    toast(changed ? app.tn('Spelling and grammar check complete ({count} changes).', changed) : app.t('Spelling and grammar check complete.'), { kind: 'info' });
  }
  W.editorReview = editorReview;
  /** Alt+F7: go to the next issue after the caret and open its card. */
  function nextIssue(dir = 1) {
    const doc = app.docs.active(); if (!doc) return;
    const list = W.state(doc).findings.filter(f => !f.wide); if (!list.length) { toast(app.t('No issues found.')); return; }
    let at = 0; try { const s = app.editors.active()?.getSelection?.(); if (s && s.start != null) at = dir > 0 ? s.end : s.start; } catch {}
    const cur = W.state(doc).cursor;
    let f;
    if (cur != null && list.find(x => x.id === cur)) { const i = list.findIndex(x => x.id === cur); f = list[(i + dir + list.length) % list.length]; }
    else f = dir > 0 ? list.find(x => x.start >= at) || list[0] : [...list].reverse().find(x => x.end <= at) || list[list.length - 1];
    W.state(doc).cursor = f.id;
    reveal(f);
    setTimeout(() => W.showCard(f, { focus: true }), 250);
  }

  // =================================================================== commands
  const mdOnly = () => app.docs.active()?.kind === 'markdown';
  cmd('review.spelling', { label: app.tm('Spelling and Grammar'), icon: 'spell', shortcut: 'F7', description: app.tm('Go through spelling and grammar suggestions one by one: change, ignore, add to the dictionary, or see why.'), category: 'Review', run: () => editorReview() });
  cmd('review.spellingAsYouType', { label: app.tm('Check spelling as you type'), icon: 'spell', category: 'Review', description: app.tm('Show or hide red lines under words the dictionary does not know.'), isActive: () => S.spell(), run() { const on = !S.spell(); app.settings.set('spellcheck', on); toast(on ? app.t('Spelling is checked as you type.') : app.t('Spelling is no longer checked as you type. Press F7 to check the whole document.')); } });
  cmd('review.writingAssistant', { label: app.tm('Writing Assistant'), icon: 'mkw-assist', category: 'Review', description: app.tm('Open the pane with every suggestion by category, your writing score and goals.'), isActive: () => W.pane.view === 'assistant', run: () => (W.pane.view === 'assistant' ? closePane() : openPane('assistant')) });
  cmd('review.thesaurus', { label: app.tm('Thesaurus'), icon: 'mkw-book', shortcut: 'Shift+F7', category: 'Review', description: app.tm('See synonyms and antonyms of the selected word, grouped by meaning. Click one to use it.'), isActive: () => W.pane.view === 'thesaurus', run: () => (W.pane.view === 'thesaurus' && !selectedWordTarget() ? closePane() : openThesaurus()) });
  cmd('writing.toggle', { label: app.tm('Check writing as you type'), icon: 'mkw-assist', category: 'Review', description: app.tm('Show or hide the colored lines for grammar, clarity, engagement and delivery.'), isActive: () => S.on(), run() { const on = !S.on(); app.settings.set('writingAssistant', on); toast(on ? app.t('Writing is checked as you type.') : app.t('Writing suggestions are hidden. Spelling still follows its own switch.')); } });
  cmd('writing.goals', { label: app.tm('Goals'), icon: 'mkw-goal', category: 'Review', description: app.tm('Set audience, formality and domain (general, academic or business). Goals change which suggestions you see.'), run: () => goalsDialog() });
  cmd('writing.acceptAll', { label: app.tm('Accept all safe fixes'), icon: 'mkw-accept', category: 'Review', description: app.tm('Apply every fix that cannot change your meaning, in one step. Ctrl+Z takes them all back.'), isEnabled: () => mdOnly() && W.safeCount() > 0, run() { const n = W.acceptAllSafe(); toast(n ? app.tn('Accepted {count} fixes. Press Ctrl+Z to undo.', n) : app.t('No safe fixes left.')); } });
  cmd('writing.nextIssue', { label: app.tm('Next writing issue'), icon: 'mkw-assist', shortcut: 'Alt+F7', category: 'Review', description: app.tm('Go to the next underlined word and open its suggestion card.'), isEnabled: mdOnly, run: () => nextIssue(1) });
  cmd('writing.prevIssue', { label: app.tm('Previous writing issue'), icon: 'mkw-assist', shortcut: 'Alt+Shift+F7', category: 'Review', description: app.tm('Go to the previous underlined word and open its suggestion card.'), isEnabled: mdOnly, run: () => nextIssue(-1) });
  cmd('writing.setLanguage', {
    label: app.tm('Proofing language'), icon: 'mkw-globe', category: 'Review', description: app.tm('The language Markooj checks this document in. Saved as lang in the front matter.'),
    isEnabled: mdOnly,
    run(a) {
      const code = a && typeof a === 'object' ? a.value : a; const doc = app.docs.active(); if (!code || !doc) return;
      if (app.shell?.setFrontMatter) app.shell.setFrontMatter(doc, { lang: code });
      else if (mk.frontMatter) { const fm = mk.frontMatter.parse(doc.text); doc.setText(mk.frontMatter.write(doc.text, { ...(fm.meta || {}), lang: code }), 'meta'); }
      toast(app.t('Proofing language: {language}.', { language: app.t(W.languageFor({ meta: { lang: code } }).name) }));
    },
  });
  cmd('writing.dictionary', { label: app.tm('Edit my dictionary'), icon: 'mkw-abc', category: 'Review', description: app.tm('See and change the words you added to your dictionary.'), run: () => dictionaryDialog() });
  cmd('writing.synonyms', { label: app.tm('Synonyms'), icon: 'mkw-book', category: 'Review', description: app.tm('Show synonyms for the word at the cursor.'), isEnabled: mdOnly, run: () => { const t = selectedWordTarget(); if (t) synonymsPopup(t); else openThesaurus(); } });
  cmd('writing.domainWords', { label: app.tm('Accept technical terms and place names'), icon: 'mkw-abc', category: 'Review', description: app.tm('Spelling accepts hydraulics, hydropower and fluid mechanics terms, engineering software and units, and the names of US, world and Pakistani places.'), isActive: () => S.domainWords(), run() { const on = !S.domainWords(); app.settings.set('writingDomainWords', on); toast(on ? app.t('Technical terms and place names are accepted again.') : app.t('Technical terms and place names are checked like other words now. Turn them back on here or in File → Options → Writing.')); } });
  cmd('writing.autocomplete', { label: app.tm('Suggest words as I type'), icon: 'mkw-complete', category: 'Review', description: app.tm('Show the rest of a word in gray as you type. Tab or Right arrow accepts it; Esc hides it.'), isActive: () => S.autocomplete(), run() { app.settings.set('writingAutocomplete', !S.autocomplete()); } });
  const TIPS = {
    'review.spelling': [app.tm('Spelling and Grammar'), app.tm('Go through spelling and grammar suggestions one by one, like Word’s Editor: Change, Ignore, Ignore All, Add to Dictionary, and Why?')],
    'review.spellingAsYouType': [app.tm('Check spelling as you type'), app.tm('Show or hide red lines under words the dictionary does not know. Right-click a red word for suggestions.')],
    'review.writingAssistant': [app.tm('Writing Assistant'), app.tm('Open the pane with your writing score, goals and every suggestion by category. Underlines: red correctness, blue clarity, green engagement, purple delivery.')],
    'review.thesaurus': [app.tm('Thesaurus'), app.tm('See synonyms and antonyms of the selected word, grouped by meaning. Click one to put it in place.')],
    'writing.toggle': [app.tm('Check writing as you type'), app.tm('Show or hide the colored lines for grammar, clarity, engagement and delivery. Markooj never changes your text by itself.')],
    'writing.goals': [app.tm('Goals'), app.tm('Audience, formality and domain (general, academic or business). Goals change which suggestions you see.')],
    'writing.acceptAll': [app.tm('Accept all safe fixes'), app.tm('Apply every fix that cannot change your meaning in one step. One Ctrl+Z takes them all back.')],
    'writing.nextIssue': [app.tm('Next writing issue'), app.tm('Go to the next underlined word and open its card.')],
    'writing.prevIssue': [app.tm('Previous writing issue'), app.tm('Go to the previous underlined word and open its card.')],
    'writing.setLanguage': [app.tm('Proofing language'), app.tm('The language Markooj checks this document in: English (US), English (UK) or an installed language pack. Saved as lang in the front matter.')],
    'writing.dictionary': [app.tm('Edit my dictionary'), app.tm('See, add or remove the words you taught Markooj.')],
    'writing.synonyms': [app.tm('Synonyms'), app.tm('Show synonyms for the word at the cursor. Right-click or double-click a word does the same.')],
    'writing.domainWords': [app.tm('Accept technical terms and place names'), app.tm('Spelling accepts terms such as penstock, tailrace and hydrograph, software names such as Simulink, and places such as San Onofre, Lahore and Gilgit-Baltistan. On by default.')],
    'writing.autocomplete': [app.tm('Suggest words as I type'), app.tm('Show the rest of a word in gray while you type. Tab or Right arrow accepts it; Esc hides it. Off by default.')],
  };
  for (const [id, [t, d]] of Object.entries(TIPS)) tip(id, t, d);

  // =================================================================== Review tab groups
  const big = (command, label, ic) => ({ type: 'big', command, label, icon: ic });
  const small = (command, label, ic) => ({ type: 'small', command, label, icon: ic });
  try { app.ribbon.removeGroup?.('review', 'rev-proof'); } catch {}
  app.ribbon.addGroup('review', { id: 'rev-proof', label: app.tm('Proofing'), order: 10, items: [
    big('review.spelling', app.tm('Spelling & Grammar'), 'spell'), big('review.thesaurus', app.tm('Thesaurus'), 'mkw-book'),
    { type: 'col', items: [small('review.wordCount', app.tm('Word count'), 'count'), small('review.readability', app.tm('Readability'), 'sparkle')] },
    { type: 'col', items: [small('review.spellingAsYouType', app.tm('Check spelling as you type'), 'spell'), small('writing.dictionary', app.tm('My dictionary'), 'mkw-abc'), small('writing.domainWords', app.tm('Technical terms'), 'mkw-abc')] },
  ] });
  app.ribbon.addGroup('review', { id: 'rev-writing', label: app.tm('Writing'), order: 12, items: [
    big('review.writingAssistant', app.tm('Writing Assistant'), 'mkw-assist'),
    { type: 'col', items: [small('writing.goals', app.tm('Goals'), 'mkw-goal'), small('writing.acceptAll', app.tm('Accept safe fixes'), 'mkw-accept')] },
    { type: 'col', items: [small('writing.toggle', app.tm('Check writing as you type'), 'mkw-assist'), small('writing.autocomplete', app.tm('Suggest words'), 'mkw-complete')] },
    { type: 'col', items: [{ type: 'select', command: 'writing.setLanguage', label: app.tm('Language'), width: 128, options: () => W.languages().map(l => ({ value: l.code, label: app.t(l.name) })), value: () => W.languageFor(app.docs.active()).code }] },
  ] });

  // =================================================================== status bar: writing score
  let sbEl = null;
  app.status.addItem({ id: 'writing', side: 'left', order: 25, render(el) {
    sbEl = document.createElement('button'); sbEl.type = 'button'; sbEl.className = 'sb mkw-sb hide-narrow';
    sbEl.dataset.tip = app.t('Writing score'); sbEl.dataset.tipD = app.t('Your score from 0 to 100 and the number of suggestions. Click to open the Writing Assistant.');
    sbEl.addEventListener('click', () => app.commands.run('review.writingAssistant'));
    el.appendChild(sbEl); paintStatus(); requestAnimationFrame(paintStatus);
  } });
  function paintStatus() {
    if (!sbEl) return;
    const doc = app.docs.active();
    if (!doc || doc.kind !== 'markdown' || (!S.on() && !S.spell())) { sbEl.style.display = 'none'; return; }
    sbEl.style.display = '';
    const st = W.state(doc);
    sbEl.dataset.tip = app.t('Writing score'); sbEl.dataset.tipD = app.t('Your score from 0 to 100 and the number of suggestions. Click to open the Writing Assistant.');
    if (st.text == null) { sbEl.innerHTML = `${ring(100, 16, 3).replace(/<text[\s\S]*?<\/text>/, '')}<span>${app.th('Checking…')}</span>`; return; }
    const c = st.counts || {};
    sbEl.innerHTML = `${ring(st.score, 16, 3).replace(/<text[\s\S]*?<\/text>/, '')}<span>${st.score}</span>${R.CATS.filter(k => c[k]).map(k => `<i class="mkw-sb-c" style="background:${W.CAT_COLOR[k]}" title="${esc(app.t('{category}: {n}', { category: catName(k), n: c[k] }))}">${c[k]}</i>`).join('')}`;
    sbEl.setAttribute('aria-label', app.tn('Writing score {score}. {count} suggestions.', st.findings.length, { score: st.score }));
  }
  ['writing:changed', 'doc:active', 'settings:changed'].forEach(ev => app.events.on(ev, () => requestAnimationFrame(paintStatus)));

  // =================================================================== File → Options → Writing
  function optRow(label, small, control) { const r = document.createElement('div'); r.className = 'opt-row'; r.innerHTML = `<div class="ol"><b>${esc(label)}</b>${small ? `<small>${esc(small)}</small>` : ''}</div><div class="oc"></div>`; r.querySelector('.oc').append(control); return r; }
  function switchRow(key, def, label, small) {
    if (app.shell?.settingSwitch) return app.shell.settingSwitch(key, def, label, small);
    const r = document.createElement('label'); r.className = 'opt-row'; const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = def ? app.settings.get(key, true) !== false : app.settings.get(key, false) === true; cb.addEventListener('change', () => app.settings.set(key, cb.checked));
    r.innerHTML = `<div class="ol"><b>${esc(label)}</b>${small ? `<small>${esc(small)}</small>` : ''}</div>`; r.append(cb); return r;
  }
  /** Keep a select in step with a setting another control may change (removes itself once the select leaves the page). */
  function syncSelect(sel, key, current) {
    const fn = p => { if (!sel.isConnected && sel.dataset.mounted) { app.events.off('settings:changed', fn); return; } sel.dataset.mounted = '1'; if (p && p.key === key && sel.value !== String(current())) sel.value = String(current()); };
    app.events.on('settings:changed', fn); requestAnimationFrame(() => { if (sel.isConnected) sel.dataset.mounted = '1'; });
  }
  function selectEl(options, value, onChange, label) { const s = document.createElement('select'); s.className = 'txt mkw-sel'; s.setAttribute('aria-label', label); for (const [v, l] of options) { const o = document.createElement('option'); o.value = v; o.textContent = l; if (String(v) === String(value)) o.selected = true; s.append(o); } s.addEventListener('change', () => onChange(s.value)); return s; }
  app.options.addSection({ id: 'writing', label: app.tm('Writing'), order: 22, render(el) {
    const t = app.t;
    const pl = selectEl(W.languages().map(l => [l.code, t(l.name)]), S.lang(), v => app.settings.set('proofingLanguage', v), t('Proofing language'));
    syncSelect(pl, 'proofingLanguage', () => S.lang()); // the same setting is also in File → Options → Language
    el.append(optRow(t('Proofing language'), t('Used for documents without lang: in their front matter. Also in Options → Language.'), pl));
    el.append(switchRow('writingAssistant', true, t('Check writing as you type'), t('Colored lines for grammar, clarity, engagement and delivery. Markooj never changes text by itself.')));
    el.append(switchRow('spellcheck', true, t('Check spelling as you type'), t('Red lines under words the dictionary does not know.')));
    const n = document.createElement('input'); n.type = 'number'; n.min = '10'; n.max = '80'; n.step = '1'; n.className = 'txt mkw-num'; n.value = String(S.long()); n.setAttribute('aria-label', t('Long sentence length'));
    n.addEventListener('change', () => { const v = Math.max(10, Math.min(80, Math.round(+n.value || 30))); n.value = String(v); app.settings.set('writingLongSentence', v); });
    el.append(optRow(t('Long sentences'), t('Mark sentences longer than this many words.'), n));
    const g = S.goals();
    const setG = (k, v) => app.settings.set('writingGoals', { ...S.goals(), [k]: v });
    el.append(optRow(t('Audience'), t('Who will read your writing.'), selectEl([['general', t('General')], ['knowledgeable', t('Knowledgeable')], ['expert', t('Expert')]], g.audience, v => setG('audience', v), t('Audience'))));
    el.append(optRow(t('Formality'), t('Formal hides contractions and casual words.'), selectEl([['informal', t('Informal')], ['neutral', t('Neutral')], ['formal', t('Formal')]], g.formality, v => setG('formality', v), t('Formality'))));
    el.append(optRow(t('Domain'), t('Academic allows the passive voice and asks to spell out abbreviations.'), selectEl([['general', t('General')], ['academic', t('Academic')], ['business', t('Business')]], g.domain, v => setG('domain', v), t('Domain'))));
    const cats = document.createElement('div'); cats.className = 'mkw-cats';
    for (const k of R.CATS) {
      const b = document.createElement('label'); b.className = 'mkw-catchk';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = S.cats()[k] !== false;
      cb.addEventListener('change', () => app.settings.set('writingCategories', { ...S.cats(), [k]: cb.checked }));
      b.append(cb); b.insertAdjacentHTML('beforeend', `<span class="mkw-dot" style="background:${W.CAT_COLOR[k]}"></span>${esc(catName(k))}`);
      b.dataset.tip = catName(k); b.dataset.tipD = t(catDesc[k]);
      cats.append(b);
    }
    el.append(optRow(t('Show suggestions for'), '', cats));
    el.append(switchRow('writingAutocomplete', false, t('Suggest words as I type'), t('Shows the rest of a word in gray after three letters. Tab or Right arrow accepts; Esc hides it.')));
    el.append(switchRow('writingDomainWords', true, t('Accept technical terms and place names'), t('Hydraulics, hydropower and fluid mechanics terms, engineering software and units, US and world places, and Pakistan’s provinces, cities, rivers and dams are never marked as misspelled.')));
    el.append(switchRow('writingSynonymsOnDoubleClick', true, t('Show synonyms when I double-click a word'), t('A small list of other words appears under the word.')));
    const acts = document.createElement('div'); acts.className = 'mkw-opt-acts';
    const b1 = document.createElement('button'); b1.type = 'button'; b1.className = 'btn'; b1.textContent = t('My dictionary ({n})…', { n: S.dict().length }); b1.addEventListener('click', () => dictionaryDialog().then(() => { b1.textContent = t('My dictionary ({n})…', { n: S.dict().length }); }));
    const ign = (app.settings.get('writingIgnoredRules', []) || []).length;
    const b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'btn'; b2.textContent = t('Turn ignored rules back on ({n})', { n: ign }); b2.disabled = !ign; b2.addEventListener('click', () => { W.resetIgnoredRules(); b2.textContent = t('Turn ignored rules back on ({n})', { n: 0 }); b2.disabled = true; toast(t('All writing rules are on again.')); });
    acts.append(b1, b2);
    el.append(optRow(t('Dictionary and rules'), t('Words you added and rules you turned off.'), acts));
    const lic = W.thesaurusLicense();
    el.insertAdjacentHTML('beforeend', `<p class="mkw-opt-note">${app.th('Checking runs on this computer; your text never leaves it. Grammar: Harper (Apache-2.0). Spelling: Hunspell dictionaries from SCOWL (en-US, en-GB), with suggestions ranked by word frequencies from WordNet. Technical terms and place names: lists written for Markooj. Thesaurus: {source}.', { source: lic.source })}</p>`);
  } });
  async function dictionaryDialog() {
    const body = document.createElement('div'); body.className = 'mkw-dict';
    body.innerHTML = `<p class="mkw-g-note">${app.th('One word per line. These words are never marked as misspelled, in any document.')}</p><textarea class="txt" rows="12" spellcheck="false" aria-label="${esc(app.t('My dictionary'))}"></textarea>`;
    const ta = body.querySelector('textarea'); ta.value = S.dict().join('\n');
    const v = await app.ui.dialog({ title: app.t('My dictionary'), body, buttons: [{ label: app.t('Cancel'), value: 'cancel' }, { label: app.t('Save'), value: 'ok', primary: true }] });
    if (v === 'ok') W.dictionary.set(ta.value.split(/\r?\n/));
  }
  W.dictionaryDialog = dictionaryDialog;

  // =================================================================== context menu for the document (keeps Cut/Copy/Paste and spelling)
  // add-ins add items with W.addContextItems(({doc, selection}) => [items]); it returns a function that removes them
  const ctxExtras = new Set();
  W.addContextItems = fn => { ctxExtras.add(fn); return () => ctxExtras.delete(fn); };
  document.addEventListener('contextmenu', e => {
    const host = document.getElementById('editorHost');
    if (!host || !host.contains(e.target) || e.defaultPrevented) return;
    if (e.target.closest('a[href], img, .mk-math, .katex, pre.mermaid, video, audio, iframe, input')) return; // links and pictures keep the system menu
    const doc = app.docs.active(); if (!doc || doc.kind !== 'markdown' || app.mode === 'read') return;
    const items = [];
    const p = W.findingAt(e.clientX, e.clientY);
    if (p && !p.f.wide) {
      const f = p.f; const fixes = W.fixesFor(f).slice(0, 5);
      items.push({ header: f.title || app.t('Suggestion') });
      for (const r of fixes) items.push({ label: r === '' ? app.t('Remove “{text}”', { text: f.text.trim().slice(0, 30) }) : r, icon: 'check', run: () => W.accept(f, r) });
      if (!fixes.length) items.push({ note: f.rule === 'spelling' ? app.t('No spelling suggestions.') : f.message });
      if (f.rule === 'spelling') { items.push({ label: app.t('Add to dictionary'), icon: 'mkw-abc', run: () => W.addToDictionary(f.text) }, { label: app.t('Ignore all'), icon: 'x', run: () => W.ignoreWord(f.text) }); }
      else items.push({ label: app.t('Dismiss'), icon: 'x', run: () => W.dismiss(f) });
      items.push({ label: app.t('Why?…'), icon: 'mkw-assist', run: () => { W.showCard(f); setTimeout(() => document.querySelector('.mkw-card .mkw-why')?.click(), 30); } });
      items.push({ sep: 1 });
    }
    const t = wordTargetAt(e.clientX, e.clientY);
    const lang = W.languageFor(doc);
    if (t && lang.english && /^[\p{L}][\p{L}'’-]*$/u.test(t.word) && t.word.length > 1) {
      const syn = W.synonymsSync(t.word, { before: textBefore(t) });
      if (syn && syn.flat.length) {
        items.push({ header: app.t('Synonyms for “{word}”', { word: t.word }) });
        for (const w of syn.flat.filter(x => !x.includes(' ') || syn.flat.length < 5).slice(0, 6)) items.push({ label: R.matchCase(t.word, w), run: () => W.replaceTarget(t, w) });
      }
      items.push({ label: app.t('Thesaurus…'), icon: 'mkw-book', shortcut: 'Shift+F7', run: () => openThesaurus(t.word, t) });
      items.push({ sep: 1 });
    }
    // a selection: find and replace it (Word's Ctrl+H), and items from add-ins (US ⇄ UK English …)
    let selText = ''; try { selText = app.editors.active()?.getSelection?.()?.text || ''; } catch {}
    const extra = [];
    for (const fn of ctxExtras) { try { const xs = fn({ doc, selection: selText }); if (Array.isArray(xs)) extra.push(...xs); } catch (err) { console.warn(err); } }
    if (selText.trim() && selText.length < 200 && !/\n/.test(selText) && app.commands.get('edit.replace')) extra.unshift({ label: app.t('Find and replace “{text}”…', { text: selText.trim().slice(0, 24) + (selText.trim().length > 24 ? '…' : '') }), icon: 'search', shortcut: 'Ctrl+H', run: () => app.commands.run('edit.replace') });
    if (extra.length) items.push(...extra, { sep: 1 });
    items.push({ label: app.t('Cut'), icon: 'cut', shortcut: 'Ctrl+X', run: () => app.commands.run('edit.cut') });
    items.push({ label: app.t('Copy'), icon: 'copy', shortcut: 'Ctrl+C', run: () => app.commands.run('edit.copy') });
    items.push({ label: app.t('Paste'), icon: 'paste', shortcut: 'Ctrl+V', run: () => app.commands.run('edit.paste') });
    if (app.commands.get('edit.pastePlain')) items.push({ label: app.t('Paste as plain text'), icon: 'doc', shortcut: 'Ctrl+Shift+V', run: () => app.commands.run('edit.pastePlain') });
    items.push({ sep: 1 }, { label: app.t('Select all'), shortcut: 'Ctrl+A', run: () => { const ed = app.editors.active(); ed?.focus?.(); const ta = host.querySelector('textarea.mk-src-ta'); if (app.mode === 'simple' && ta) ta.select(); else document.execCommand('selectAll'); } });
    W.hideCard();
    app.ui.contextMenu(e, items);
  });

  // =================================================================== double-click → synonyms
  let synPop = null;
  function hideSyn() { if (synPop) { synPop.remove(); synPop = null; } }
  function targetRect(t) {
    if (t.range) return t.range.getBoundingClientRect();
    if (t.kind === 'simple') { const host = document.getElementById('editorHost'); const mirror = host?.querySelector('.mk-src-mirror'); const text = app.docs.active().text; const li = text.slice(0, t.start).split('\n').length - 1; const ln = mirror?.children[li]; if (ln) { const col = t.start - (text.lastIndexOf('\n', t.start - 1) + 1); const tw = document.createTreeWalker(ln, NodeFilter.SHOW_TEXT); let n, left = col; while ((n = tw.nextNode())) { if (left <= n.data.length) { const r = document.createRange(); r.setStart(n, left); r.setEnd(n, Math.min(n.data.length, left + t.word.length)); return r.getBoundingClientRect(); } left -= n.data.length; } } }
    return { left: innerWidth / 2, right: innerWidth / 2, top: innerHeight / 2, bottom: innerHeight / 2 };
  }
  // a few words of text before a target word (tells "the shows" from "the data shows")
  function textBefore(t) {
    try {
      if (t.kind === 'simple' && t.start != null) { const d = app.docs.active(); return d ? d.text.slice(Math.max(0, t.start - 40), t.start) : ''; }
      if (t.range) { const r = document.createRange(); const blk = t.range.startContainer.parentElement?.closest('p,li,td,th,h1,h2,h3,h4,h5,h6,blockquote,div') || t.range.startContainer.parentElement; if (!blk) return ''; r.setStart(blk, 0); r.setEnd(t.range.startContainer, t.range.startOffset); return r.toString().slice(-40); }
    } catch {}
    return '';
  }
  W.textBefore = textBefore;
  async function synonymsPopup(t) {
    hideSyn();
    const syn = await W.synonyms(t.word, { before: textBefore(t) }); if (!syn || !syn.flat.length) return;
    synPop = document.createElement('div'); synPop.className = 'mkw-syn'; synPop.setAttribute('role', 'dialog'); synPop.setAttribute('aria-label', app.t('Synonyms for {word}', { word: t.word }));
    const words = syn.flat.filter(x => !x.includes(' ')).slice(0, 8);
    synPop.innerHTML = `<div class="mkw-syn-h">${app.th('Synonyms for “{word}”', { word: t.word })}</div><div translate="no" class="mkw-chips">${words.map(w => `<button type="button" translate="no" class="mkw-chip" data-w="${esc(w)}">${esc(R.matchCase(t.word, w))}</button>`).join('')}</div><button type="button" class="mkw-syn-more" data-tip="${esc(app.t('Thesaurus'))}" data-tip-d="${esc(app.t('All meanings, synonyms and antonyms.'))}" data-key="Shift+F7">${app.th('Thesaurus…')}</button>`;
    synPop.addEventListener('mousedown', e => e.preventDefault());
    synPop.addEventListener('click', async e => { const b = e.target.closest('.mkw-chip'); if (b) { app.ui.ripple?.(b); hideSyn(); await W.replaceTarget(t, b.dataset.w); } else if (e.target.closest('.mkw-syn-more')) { hideSyn(); openThesaurus(t.word, t); } });
    document.body.appendChild(synPop);
    const r = targetRect(t); const w = synPop.offsetWidth, h = synPop.offsetHeight;
    let x = Math.max(8, Math.min(r.left, innerWidth - w - 8)), y = r.bottom + 8; if (y + h > innerHeight - 8) y = r.top - h - 8;
    synPop.style.left = x + 'px'; synPop.style.top = y + 'px';
    requestAnimationFrame(() => synPop?.classList.add('show'));
  }
  W.synonymsPopup = synonymsPopup;
  document.addEventListener('dblclick', e => {
    const host = document.getElementById('editorHost');
    if (!S.synonymsOnDoubleClick() || !host?.contains(e.target) || e.target.closest(SKIP_DBL)) return;
    const doc = app.docs.active(); if (!doc || !W.languageFor(doc).english || app.mode === 'read') return;
    setTimeout(() => {
      const t = selectedWordTarget();
      if (!t || !/^[\p{L}][\p{L}'’-]{2,}$/u.test(t.word)) return;
      if (W.findingAt(e.clientX, e.clientY)) return; // the suggestion card wins
      synonymsPopup(t);
    }, 0);
  });
  const SKIP_DBL = '.mk-math,.katex,code,pre,.mk-cite,.mk-xref,.mk-front,a[href],img,.mk-comment';
  document.addEventListener('mousedown', e => { if (synPop && !synPop.contains(e.target)) hideSyn(); }, true);
  document.addEventListener('keydown', e => { if (synPop && !e.defaultPrevented) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); } hideSyn(); } }, true);
  window.addEventListener('scroll', () => hideSyn(), true);

  // =================================================================== word completion (ghost text)
  const AC = W.autocomplete = { enabled: () => S.autocomplete() };
  let ghost = null, ghostFor = null, dictWords = null, dictLang = null, docWords = null, docWordsFor = null;
  // The most common English words (function words are not in the WordNet ranking, so without this list "wou" became "wound")
  const COMMON = ('would which their there about because could should other these those after before where while through between '
    + 'although always another around against already during either enough every example first following further however include '
    + 'including information instead itself might never number often order people perhaps place point possible present probably '
    + 'problem public question rather really research result results right since small something sometimes still student students '
    + 'study system thing things think thought three together toward towards under until usually using water whether within without '
    + 'world years young yesterday tomorrow today morning evening believe different important available especially everything '
    + 'anything nothing someone everyone understand government company country children family business several second little large '
    + 'great better best general group house local national school social political based became become being below below beyond '
    + 'certain change changes common continue course data development during early effect either environment experience field figure '
    + 'following form further given going having health history human idea increase interest issue known language later level likely '
    + 'making means method methods model needs office often other paper particular period position power process program provide '
    + 'quite reason report required same section shown simple single source special state states support table their them themselves '
    + 'then therefore though times total toward type types used value values various version whole whose within working '
    + 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday January February March April June July August September October November December').split(' ');
  const COMMON_RANK = new Map(); COMMON.forEach((w, i) => { if (!COMMON_RANK.has(w.toLowerCase())) COMMON_RANK.set(w.toLowerCase(), i); });
  function lexicon(lang) {
    if (dictWords && dictLang === lang.code) return dictWords;
    const rank = W.thesaurusRank();
    let words = [];
    try { words = mk.spell?.words?.(lang.code) || []; } catch {}
    const rankIx = new Map((rank || []).map((w, i) => [w, i]));
    const english = /^en/i.test(lang.code || '');
    // WordNet writes names in lower case ("pakistan"): take the dictionary's spelling when it has only a capitalized one
    const lowerOk = new Set(), capOf = new Map();
    for (const w of words) { const l = w.toLowerCase(); if (w === l) lowerOk.add(l); else if (!capOf.has(l)) capOf.set(l, w); }
    const fromRank = (english ? rank || [] : []).map(w => (!lowerOk.has(w) && capOf.has(w) ? capOf.get(w) : w));
    const list = [...new Set([...(english ? COMMON : []), ...fromRank, ...words])].filter(w => w.length >= 4 && !/[A-Z]{2}/.test(w));
    // sorted by the lower-case form, the same key the search uses (a case-sensitive sort put every capital first)
    const keyed = list.map(w => [w.toLowerCase(), w]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    dictWords = { list: keyed.map(x => x[1]), keys: keyed.map(x => x[0]), rankIx }; dictLang = lang.code;
    return dictWords;
  }
  // Words of the document's prose (no code, math, links or front matter), without misspellings
  function documentWords(doc) {
    if (docWords && docWordsFor === doc.text) return docWords;
    const m = new Map();
    let prose = doc.text;
    try { prose = R.prose(doc.text).text; } catch {}
    for (const w of prose.match(/[\p{L}][\p{L}'’-]{3,}/gu) || []) m.set(w, (m.get(w) || 0) + 1);
    try {
      const lang = W.languageFor(doc); const list = [...m.keys()];
      const bad = mk.spell?.check?.(lang.code, list);
      if (Array.isArray(bad)) for (const i of bad) { const w = list[i]; if (!W.dictionary?.has?.(w)) m.delete(w); }
    } catch {}
    docWords = m; docWordsFor = doc.text;
    return m;
  }
  // a capitalized word (a name, a weekday) is offered for a lower-case start only when it is a common word too
  const caseFits = (prefix, w) => !(/^\p{Ll}/u.test(prefix) && /^\p{Lu}/u.test(w));
  /** Best completion for a prefix (3+ letters): words already in the document first, then common dictionary words. */
  AC.complete = function complete(prefix, doc = app.docs.active()) {
    if (!prefix || prefix.length < 3 || !/^[\p{L}][\p{L}'’-]*$/u.test(prefix)) return null;
    const lang = W.languageFor(doc); const low = prefix.toLowerCase();
    let best = null, bestScore = -Infinity;
    if (doc) for (const [w, c] of documentWords(doc)) {
      if (w.length < prefix.length + 2 || w.toLowerCase().slice(0, prefix.length) !== low || w.toLowerCase() === low || !caseFits(prefix, w)) continue;
      const s = 1000 + c * 10 - w.length;
      if (s > bestScore) { best = w; bestScore = s; }
    }
    if (!best) {
      const lex = lexicon(lang); const L = lex.list, K = lex.keys;
      let lo = 0, hi = K.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (K[mid] < low) lo = mid + 1; else hi = mid; }
      for (let i = lo; i < K.length && i < lo + 5000 && K[i].startsWith(low); i++) {
        const w = L[i]; if (w.length < prefix.length + 2 || !caseFits(prefix, w)) continue;
        const k = K[i];
        const cr = COMMON_RANK.get(k), r = lex.rankIx.get(k);
        const s = (cr != null ? 900 - cr : r != null ? 500 - Math.min(400, r / 40) : 0) - w.length * 2;
        if (s > bestScore) { best = w; bestScore = s; }
      }
    }
    if (!best) return null;
    return prefix + best.slice(prefix.length);
  };
  // Simple mode: no completion inside front matter, code or math (a light line scan up to the caret)
  function inNonProse(v, at) {
    const before = v.slice(0, at);
    const lines = before.split('\n');
    let fence = null, math = false, fm = false;
    lines.forEach((l, i) => {
      if (i === 0 && /^---\s*$/.test(l)) { fm = true; return; }
      if (fm) { if (i < lines.length - 1 && /^(---|\.\.\.)\s*$/.test(l)) fm = false; return; }
      if (fence) { if (i < lines.length - 1 && new RegExp('^\\s{0,3}' + fence + '\\s*$').test(l)) fence = null; return; }
      const m = /^\s{0,3}(`{3,}|~{3,})/.exec(l); if (m && i < lines.length - 1) { fence = m[1].replace(/[`~]/g, c => '\\' + c); return; }
      if (/^\s*\$\$/.test(l) && i < lines.length - 1 && !/\$\$.*\$\$/.test(l)) math = !math;
    });
    if (fm || fence || math) return true;
    const cur = lines[lines.length - 1];
    if (((cur.match(/`/g) || []).length % 2) === 1) return true;
    if (((cur.replace(/\\\$/g, '').match(/\$/g) || []).length % 2) === 1) return true;
    return /https?:\/\/\S*$|\\[A-Za-z]*$/.test(cur);
  }
  AC.inNonProse = inNonProse;
  const RTL_LETTER = /[֐-ࣿיִ-﷿ﹰ-﻿]/;
  function hideGhost() { if (ghost) ghost.classList.remove('show'); ghostFor = null; }
  function ghostEl() { if (!ghost) { ghost = document.createElement('span'); ghost.className = 'mkw-ghost'; ghost.setAttribute('aria-hidden', 'true'); document.body.appendChild(ghost); } return ghost; }
  function caretInfo() {
    const ae = document.activeElement; const host = document.getElementById('editorHost');
    if (!ae || !host?.contains(ae)) return null;
    if (ae.tagName === 'TEXTAREA' && ae.classList.contains('mk-src-ta')) {
      if (ae.selectionStart !== ae.selectionEnd) return null;
      const v = ae.value, at = ae.selectionStart;
      if (/[\p{L}\p{N}]/u.test(v[at] || '')) return null;
      const m = /[\p{L}][\p{L}'’-]*$/u.exec(v.slice(Math.max(0, at - 40), at)); if (!m) return null;
      if (inNonProse(v, at)) return null;
      const t = { kind: 'simple', start: at, end: at, word: '' }; const rect = targetRect({ kind: 'simple', start: at - 1, word: ' ' });
      const ln = host.querySelector('.mk-src-mirror .ln');
      const rtl = RTL_LETTER.test(m[0]);
      return { prefix: m[0], rtl, rect: { left: rtl ? rect.left : rect.right, top: rect.top, bottom: rect.bottom }, font: ln ? getComputedStyle(ln) : getComputedStyle(ae), el: ae, t };
    }
    if (!ae.isContentEditable) return null;
    const sel = getSelection(); if (!sel.rangeCount || !sel.isCollapsed) return null;
    const n = sel.anchorNode, off = sel.anchorOffset; if (!n || n.nodeType !== 3) return null;
    if (n.parentElement.closest('code,pre,.mk-math,.katex,.mk-front')) return null;
    if (/[\p{L}\p{N}]/u.test(n.data[off] || '')) return null;
    const m = /[\p{L}][\p{L}'’-]*$/u.exec(n.data.slice(Math.max(0, off - 40), off)); if (!m) return null;
    const r = document.createRange(); r.setStart(n, off - 1); r.setEnd(n, off);
    const rc = r.getBoundingClientRect();
    // an Urdu, Arabic or Persian word is drawn right to left: its end (where the ghost goes) is on the left
    const rtl = RTL_LETTER.test(m[0]);
    // Inline mode edits the Markdown itself: no completion inside its code or math either
    if (ae.classList.contains('mk-il-edit')) { const pr = document.createRange(); pr.setStart(ae, 0); pr.setEnd(n, off); const tb = pr.toString(); if (inNonProse(tb, tb.length)) return null; }
    return { prefix: m[0], rtl, rect: { left: rtl ? rc.left : rc.right, top: rc.top, bottom: rc.bottom }, font: getComputedStyle(n.parentElement), el: ae };
  }
  function updateGhost(e) {
    if (!S.autocomplete()) { hideGhost(); return; }
    if (e && e.inputType && !/^insert(Text|CompositionText)$/.test(e.inputType)) { hideGhost(); return; }
    const doc = app.docs.active(); if (!doc || doc.kind !== 'markdown' || doc.readOnly) { hideGhost(); return; }
    const ci = caretInfo(); if (!ci || ci.prefix.length < 3) { hideGhost(); return; }
    const full = AC.complete(ci.prefix, doc); if (!full) { hideGhost(); return; }
    const rest = full.slice(ci.prefix.length); if (!rest) { hideGhost(); return; }
    const g = ghostEl();
    g.textContent = rest;
    for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing']) g.style[k] = ci.font[k];
    const zoom = parseFloat(getComputedStyle(ci.el.closest('.mk-sheet') || ci.el).zoom) || 1;
    if (zoom !== 1) g.style.fontSize = (parseFloat(ci.font.fontSize) * zoom) + 'px';
    g.style.direction = ci.rtl ? 'rtl' : 'ltr';
    g.style.left = ci.rect.left + 'px'; g.style.top = ci.rect.top + 'px'; g.style.height = (ci.rect.bottom - ci.rect.top) + 'px'; g.style.lineHeight = (ci.rect.bottom - ci.rect.top) + 'px';
    if (ci.rtl) g.style.left = (ci.rect.left - g.offsetWidth) + 'px';
    g.classList.add('show'); ghostFor = { rest, el: ci.el, rtl: !!ci.rtl };
  }
  let justAccepted = false; // the text a completion just inserted does not start the next suggestion ("important" → "importantly")
  document.addEventListener('input', e => {
    if (!S.autocomplete()) { if (ghostFor) hideGhost(); return; }
    if (justAccepted) { justAccepted = false; hideGhost(); return; }
    const host = document.getElementById('editorHost'); if (host?.contains(e.target)) setTimeout(() => updateGhost(e), 0);
  }, true);
  app.events.on('settings:changed', p => { if (p && p.key === 'writingAutocomplete' && !p.value) hideGhost(); });
  window.addEventListener('keydown', e => {
    if (!ghostFor) return;
    // Tab, or the arrow that points forward in the writing direction (Right, or Left in right-to-left text)
    if ((e.key === 'Tab' || e.key === (ghostFor.rtl ? 'ArrowLeft' : 'ArrowRight')) && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && document.activeElement === ghostFor.el) {
      e.preventDefault(); e.stopImmediatePropagation();
      const rest = ghostFor.rest; hideGhost();
      justAccepted = true;
      document.execCommand('insertText', false, rest);
      setTimeout(() => { justAccepted = false; }, 0);
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); hideGhost(); return; }
    if (!/^(Shift|Control|Alt|Meta)$/.test(e.key)) hideGhost();
  }, true);
  document.addEventListener('mousedown', hideGhost, true);
  window.addEventListener('scroll', hideGhost, true);
  window.addEventListener('blur', hideGhost);
  AC.hide = hideGhost; AC.visible = () => !!ghostFor;

  // the thesaurus loads quietly after start, so menus have synonyms at once
  app.events.on('ready', () => setTimeout(() => W.loadThesaurus(), 2500));
})();
