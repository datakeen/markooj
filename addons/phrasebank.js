// @name Wording Well
// @description Phrases for every part of a paper: browse, search, suggestions for where you are, other ways to say it
// @version 1.0
// @author Markooj
// @icon mk-phrase
// @color #30b0c7
//
// Internal id stays "phrasebank" (commands, settings, saved phrases); the name people see is Wording Well.
// A view of the Writing Assistant pane (Review → Wording Well). The phrases (data/phrasebank.json) are written for Markooj
// and grouped the way research writing needs them: by the part of the paper (introduction, methods, results …) and by
// purpose (being cautious, comparing, explaining causes …). Every phrase has its own example from water engineering.
//   For this spot  phrases for the section the cursor is in (its heading) and for the words of the current sentence
//   Browse         every group and purpose, with a search box that understands intent ("gap", "limitation", "increase")
//   Other ways     other wordings for the current sentence, and a ladder from cautious to strong for verbs like
//                  "suggests … demonstrates", so a claim matches its evidence
//   My phrases     sentences you saved from your own writing (select, then Save phrase)
// Insert puts the phrase where the cursor is and selects its first [placeholder], ready to type over.

// the Writing Assistant pane is made after the add-ins load: everything asks for it when it is needed
const Wp = () => app.writing && app.writing.pane;
let viewAdded = false;
function addView() { const P = Wp(); if (viewAdded || !P || !P.addView) return !!viewAdded; P.addView('phrases', { title: () => app.t('Wording Well'), render: body => render(body) }); viewAdded = true; return true; }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let data = null, loading = null, tab = 'here', query = '', openFn = null;
const MINE = 'phrasebank.mine';

function load() {
  if (data) return Promise.resolve(data);
  if (loading) return loading;
  loading = fetch(new URL('../data/phrasebank.json', location.href)).then(r => (r.ok ? r.json() : null)).catch(() => null).then(d => {
    data = d || { groups: [], functions: [], rephrase: [], strength: [] };
    data.byId = new Map(data.functions.map(f => [f.id, f]));
    loading = null; return data;
  });
  return loading;
}
const mine = () => { const v = app.settings.get(MINE, []); return Array.isArray(v) ? v : []; };

// ---- where the cursor is: the editable, its paragraph text, the sentence, and the heading above ----
function context() {
  const ae = document.activeElement, host = document.getElementById('editorHost');
  const out = { kind: null, sentence: '', heading: '', block: null, ta: null };
  if (ae && ae.tagName === 'TEXTAREA' && host && host.contains(ae)) {
    const v = ae.value, p = ae.selectionStart;
    out.kind = 'ta'; out.ta = ae;
    const a = v.lastIndexOf('\n\n', p - 1) + 1, b = v.indexOf('\n\n', p) < 0 ? v.length : v.indexOf('\n\n', p);
    out.sentence = sentenceAt(v.slice(a, b), p - a);
    const hs = [...v.slice(0, p).matchAll(/^#{1,3}\s+(.+?)\s*(\{[^}]*\})?\s*$/gm)]; out.heading = hs.length ? hs[hs.length - 1][1] : '';
    return out;
  }
  const s = getSelection(); const n = s && s.anchorNode; const el = n && (n.nodeType === 1 ? n : n.parentElement);
  const page = el && el.closest('.mk-page'); if (!page) return out;
  out.kind = 'page';
  const block = el.closest('p,li,td,th,blockquote,h1,h2,h3,h4,h5,h6') || page; out.block = block;
  const pre = document.createRange(); pre.selectNodeContents(block); try { pre.setEnd(s.anchorNode, s.anchorOffset); } catch {}
  out.sentence = sentenceAt(block.textContent, pre.toString().length);
  let top = block; while (top.parentElement && top.parentElement !== page) top = top.parentElement;
  for (let x = top; x; x = x.previousElementSibling) if (/^H[1-3]$/.test(x.tagName)) { out.heading = x.textContent; break; }
  return out;
}
function sentenceAt(text, i) {
  const t = String(text || ''); let a = i, b = i;
  while (a > 0 && !/[.!?۔]\s/.test(t.slice(a - 2, a))) a--;
  while (b < t.length && !/[.!?۔]/.test(t[b])) b++;
  return t.slice(a, Math.min(t.length, b + 1)).trim();
}
const SECTION_OF = [[/abstract|summary of the paper/i, 'abstract'], [/introduc|background|motivation/i, 'intro'], [/literature|related work|previous (work|studies)|state of the art|review/i, 'literature'],
  [/method|material|study (area|site)|experiment|data (and|collection)|model (setup|description)|approach|procedure/i, 'methods'], [/result|finding|observation/i, 'results'],
  [/discussion|interpretation|implication/i, 'discussion'], [/conclu|summary|outlook|future work|recommendation/i, 'conclusion'], [/acknowledg/i, 'acknowledgments']];
const sectionOf = h => (SECTION_OF.find(([re]) => re.test(h || '')) || [])[1] || null;

// ---- inserting: at the cursor, then the first [placeholder] is selected ----
function insertPhrase(text) {
  const ae = document.activeElement, host = document.getElementById('editorHost');
  const inEditor = ae && host && host.contains(ae) && (ae.tagName === 'TEXTAREA' || ae.isContentEditable);
  if (!inEditor) { app.ui.toast(app.t('Click in your text where the phrase should go, then choose it again.'), { kind: 'info' }); return false; }
  const t = text.replace(/\s*…\s*$/, ' ');
  document.execCommand('insertText', false, t);
  const k = t.indexOf('['), e = k >= 0 ? t.indexOf(']', k) : -1;
  if (k < 0 || e < 0) return true;
  if (ae.tagName === 'TEXTAREA') { const end = ae.selectionStart, start = end - t.length; ae.setSelectionRange(start + k, start + e + 1); return true; }
  const s = getSelection(); const n = s.anchorNode, off = s.anchorOffset;
  if (n && n.nodeType === 3 && off >= t.length && n.data.slice(off - t.length, off) === t) { const r = document.createRange(); r.setStart(n, off - t.length + k); r.setEnd(n, off - t.length + e + 1); s.removeAllRanges(); s.addRange(r); }
  return true;
}
// replace `from` in the current paragraph with `to` (Other ways)
function replaceInContext(ctx, from, to) {
  if (ctx.kind === 'ta') {
    const v = ctx.ta.value, p = ctx.ta.selectionStart;
    const a = v.lastIndexOf('\n\n', p - 1) + 1, b = v.indexOf('\n\n', p) < 0 ? v.length : v.indexOf('\n\n', p);
    const i = v.slice(a, b).toLowerCase().indexOf(from.toLowerCase()); if (i < 0) return false;
    ctx.ta.focus(); ctx.ta.setSelectionRange(a + i, a + i + from.length); document.execCommand('insertText', false, matchCase(v.substr(a + i, from.length), to)); return true;
  }
  if (!ctx.block) return false;
  const tw = document.createTreeWalker(ctx.block, NodeFilter.SHOW_TEXT); const nodes = []; let n, all = '';
  while ((n = tw.nextNode())) { nodes.push([n, all.length]); all += n.data; }
  const i = all.toLowerCase().indexOf(from.toLowerCase()); if (i < 0) return false;
  const at = x => { for (let k = nodes.length - 1; k >= 0; k--) if (nodes[k][1] <= x) return [nodes[k][0], x - nodes[k][1]]; return [ctx.block, 0]; };
  const r = document.createRange(); r.setStart(...at(i)); r.setEnd(...at(i + from.length));
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  document.execCommand('insertText', false, matchCase(all.substr(i, from.length), to)); return true;
}
const matchCase = (orig, rep) => (/^[A-Z]/.test(orig) ? rep.charAt(0).toUpperCase() + rep.slice(1) : rep);

// ---- search: words of the query against names, keys, tips and phrases; a word that names a purpose counts most ----
function search(q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean); if (!words.length) return [];
  const out = [];
  for (const f of data.functions) {
    const head = (f.name + ' ' + (f.keys || []).join(' ') + ' ' + (f.tip || '')).toLowerCase();
    const fScore = words.reduce((a, w) => a + (head.includes(w) ? 3 : 0), 0);
    for (const p of f.phrases) {
      const body = (p.t + ' ' + (p.ex || '')).toLowerCase();
      const sc = fScore + words.reduce((a, w) => a + (body.includes(w) ? 2 : 0), 0);
      if (sc >= words.length * 2) out.push({ f, p, sc });
    }
  }
  for (const m of mine()) { const body = (m.t + ' ' + (m.fn || '')).toLowerCase(); if (words.every(w => body.includes(w))) out.push({ f: { id: 'mine', name: app.t('My phrases') }, p: { t: m.t }, sc: 99 }); }
  return out.sort((a, b) => b.sc - a.sc).slice(0, 60);
}

// ---- drawing ----
const phraseHtml = t => esc(t).replace(/\[([^\]]+)\]/g, '<span class="mkpb-slot">[$1]</span>');
function rowHtml(p, fname) {
  return `<div class="mkpb-row" role="button" tabindex="0" data-t="${esc(p.t)}"><div class="mkpb-t">${phraseHtml(p.t)}</div>${p.ex ? `<div class="mkpb-ex">${esc(p.ex)}</div>` : ''}${fname ? `<div class="mkpb-fn">${esc(fname)}</div>` : ''}</div>`;
}
function fnHtml(f, limit) {
  const list = limit ? f.phrases.slice(0, limit) : f.phrases;
  return `<details class="mkpb-f" data-id="${esc(f.id)}"${openFn === f.id || limit ? ' open' : ''}><summary><b>${esc(f.name)}</b><small>${f.phrases.length}</small></summary>${f.tip ? `<p class="mkpb-tip">${esc(f.tip)}</p>` : ''}${list.map(p => rowHtml(p)).join('')}${limit && f.phrases.length > limit ? `<button type="button" class="mkpb-more" data-id="${esc(f.id)}">${esc(app.t('All {count} phrases', { count: f.phrases.length }))}</button>` : ''}</details>`;
}
function render(body) {
  if (!data) { body.innerHTML = `<p class="mkpb-note">${esc(app.t('Opening Wording Well…'))}</p>`; load().then(() => render(body)); return; }
  const ctx = context();
  const tabs = [['here', app.t('For this spot')], ['browse', app.t('Browse@@phrasebank')], ['ways', app.t('Other ways')], ['mine', app.t('My phrases')]];
  body.innerHTML = `<div class="mkpb">
    <label class="mkpb-search"><input type="search" placeholder="${esc(app.t('Search: gap, limitation, increase, however…'))}" aria-label="${esc(app.t('Search phrases'))}" value="${esc(query)}"></label>
    <div class="mkpb-tabs" role="tablist">${tabs.map(([id, l]) => `<button type="button" role="tab" data-tab="${id}" class="${tab === id && !query ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>
    <div class="mkpb-list"></div>
    <p class="mkpb-foot">${esc(app.t('Phrases are templates: replace the parts in [brackets]. They are written for Markooj and free to use in your work.'))}</p></div>`;
  const list = body.querySelector('.mkpb-list');
  if (query) {
    const hits = search(query);
    list.innerHTML = hits.length ? hits.map(h => rowHtml(h.p, h.f.name)).join('') : `<p class="mkpb-note">${esc(app.t('No phrase matches “{q}”. Try a purpose such as gap, aim, limitation, compare or cause.', { q: query }))}</p>`;
  } else if (tab === 'here') {
    const sec = sectionOf(ctx.heading);
    const secFns = sec ? data.functions.filter(f => f.group === sec) : [];
    const words = ctx.sentence.toLowerCase();
    const cued = data.functions.filter(f => (f.cues || []).some(c => c && words.includes(c.toLowerCase()))).filter(f => !secFns.includes(f)).slice(0, 4);
    const groupName = sec && (data.groups.find(g => g.id === sec) || {}).name;
    list.innerHTML = notesHtml(ctx) + (sec ? `<p class="mkpb-where">${esc(app.t('You are in “{heading}”: phrases for {section}.', { heading: ctx.heading.trim(), section: (groupName || sec).toLowerCase() }))}</p>${secFns.map(f => fnHtml(f, 3)).join('')}` : `<p class="mkpb-where">${esc(app.t('Put the cursor under a heading such as Introduction, Methods, Results or Discussion to see phrases for that part of the paper.'))}</p>`)
      + (cued.length ? `<p class="mkpb-where">${esc(app.t('For your sentence:'))}</p>${cued.map(f => fnHtml(f, 3)).join('')}` : '')
      + (!sec && !cued.length ? data.groups.filter(g => g.kind === 'section').map(g => `<button type="button" class="mkpb-group" data-group="${esc(g.id)}">${esc(g.name)}</button>`).join('') : '');
  } else if (tab === 'browse') {
    list.innerHTML = data.groups.map(g => `<h4 class="mkpb-gh">${esc(g.name)}</h4>${data.functions.filter(f => f.group === g.id).map(f => fnHtml(f, 0)).join('')}`).join('');
  } else if (tab === 'ways') {
    list.innerHTML = waysHtml(ctx);
  } else {
    const m = mine();
    list.innerHTML = `<button type="button" class="mkpb-save">${esc(app.t('Save the selected text as a phrase'))}</button>` + (m.length ? m.map((x, i) => `<div class="mkpb-row" role="button" tabindex="0" data-t="${esc(x.t)}"><div class="mkpb-t">${phraseHtml(x.t)}</div><button type="button" class="mkpb-del" data-i="${i}" aria-label="${esc(app.t('Remove'))}">×</button></div>`).join('') : `<p class="mkpb-note">${esc(app.t('Select a sentence you like in your own writing, then Save. Replace the details with [brackets] to make it a template.'))}</p>`);
  }
  // events
  const inp = body.querySelector('.mkpb-search input');
  inp.addEventListener('input', () => { query = inp.value.trim(); const pos = inp.selectionStart; render(body); const i2 = body.querySelector('.mkpb-search input'); i2.focus(); i2.setSelectionRange(pos, pos); });
  body.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; query = ''; render(body); }));
  body.querySelectorAll('.mkpb-row, .mkpb-tabs button, .mkpb-group, .mkpb-more, .mkpb-way, .mkpb-step, .mkpb-save, .mkpb-del').forEach(b => b.addEventListener('mousedown', e => { if (!e.target.closest('input')) e.preventDefault(); }));
  body.querySelectorAll('.mkpb-row').forEach(r => {
    const go = e => { if (e.target.closest('.mkpb-del')) return; insertPhrase(r.dataset.t); };
    r.addEventListener('click', go); r.addEventListener('keydown', e => { if (e.key === 'Enter') go(e); });
  });
  body.querySelectorAll('.mkpb-group').forEach(b => b.addEventListener('click', () => { tab = 'browse'; openFn = (data.functions.find(f => f.group === b.dataset.group) || {}).id; render(body); }));
  body.querySelectorAll('.mkpb-more').forEach(b => b.addEventListener('click', () => { tab = 'browse'; openFn = b.dataset.id; render(body); body.querySelector(`.mkpb-f[data-id="${CSS.escape(b.dataset.id)}"]`)?.scrollIntoView({ block: 'start' }); }));
  body.querySelectorAll('.mkpb-way, .mkpb-step').forEach(b => b.addEventListener('click', () => { if (replaceInContext(context(), b.dataset.from, b.dataset.to)) setTimeout(() => render(body), 60); }));
  body.querySelector('.mkpb-save')?.addEventListener('click', () => { savePhrase(); render(body); });
  body.querySelectorAll('.mkpb-wafix').forEach(b => { b.addEventListener('mousedown', e => e.preventDefault()); b.addEventListener('click', async () => {
    const doc = app.docs.active(); const f = doc && (app.writing.state(doc).findings || []).find(x => x.id === b.dataset.id); if (!f) return;
    const fixes = app.writing.fixesFor?.(f) || f.replacements || [];
    if (await app.writing.accept(f, fixes[+b.dataset.i], doc)) setTimeout(() => render(body), 400);
  }); });
  body.querySelectorAll('.mkpb-del').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const m = mine(); m.splice(+b.dataset.i, 1); app.settings.set(MINE, m); render(body); }));
}
function waysFor(s) {
  const low = String(s || '').toLowerCase();
  const fams = data.rephrase.map(f => ({ f, hit: f.variants.slice().sort((a, b) => b.length - a.length).find(v => new RegExp('(^|[^a-z])' + v.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z])').test(low)) })).filter(x => x.hit);
  // a ladder word may stand in the sentence without its -s (the results show / the result shows): match both, and swap in the same form
  // the first word ending in -s loses it: "shows" → "show", "increases" → "increase", "is likely to" stays
  const bare = w => w.replace(/^(\w+?)(s)(?=\s|$)/, (m, b) => (/(ss|us|is)$/.test(m) ? m : b));
  const has = w => new RegExp('(^|[^a-z])' + w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z])').test(low);
  const ladders = data.strength.map(l => { const byLen = l.ladder.slice().sort((a, b) => b.length - a.length); let hit = byLen.find(has), plain = false; if (!hit && /verb/.test(l.id)) { hit = byLen.find(w => bare(w) !== w && has(bare(w))); plain = !!hit; } return { l, hit, plain }; }).filter(x => x.hit);
  return { fams, ladders, bare };
}
function waysHtml(ctx) {
  const s = ctx.sentence; if (!s) return `<p class="mkpb-note">${esc(app.t('Click in a sentence of your text: other ways to say it show here.'))}</p>`;
  let html = `<blockquote class="mkpb-cur">${esc(s)}</blockquote>` + notesHtml(ctx);
  const { fams, ladders, bare } = waysFor(s);
  for (const { f, hit } of fams) html += `<h4 class="mkpb-gh">${esc(f.label)}</h4>` + f.variants.filter(v => v.toLowerCase() !== hit.toLowerCase()).map(v => `<button type="button" class="mkpb-way" data-from="${esc(hit)}" data-to="${esc(v)}"><s>${esc(hit)}</s> → ${esc(v)}</button>`).join('');
  for (const { l, hit, plain } of ladders) {
    const i = l.ladder.findIndex(w => w.toLowerCase() === hit.toLowerCase()); const form = w => (plain ? bare(w) : w); const from = form(hit);
    html += `<h4 class="mkpb-gh">${esc(l.label)}</h4><div class="mkpb-ladder"><span class="mkpb-end">${esc(app.t('stronger'))}</span>` + l.ladder.map((w, k) => k === i ? `<b class="mkpb-now">${esc(form(w))}</b>` : `<button type="button" class="mkpb-step" data-from="${esc(from)}" data-to="${esc(form(w))}">${esc(form(w))}</button>`).join('') + `<span class="mkpb-end">${esc(app.t('more cautious'))}</span></div>`;
  }
  if (!fams.length && !ladders.length) html += `<p class="mkpb-note">${esc(app.t('No other wording is known for this sentence yet. Search above for its purpose, such as aim, result or limitation.'))}</p>`;
  return html;
}
// ---- working with the Writing Assistant: its notes on the sentence the cursor is in ----
const norm = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
function sentenceNotes(ctx) {
  const W = app.writing, doc = app.docs.active(); if (!W || !doc || !ctx.sentence) return [];
  const want = norm(ctx.sentence); if (!want) return [];
  const list = W.state(doc).findings || [];
  return list.filter(f => { const own = norm(sentenceAt(doc.text, f.start)); return own && (own === want || (own.length > 12 && want.includes(own)) || (want.length > 12 && own.includes(want))); }).slice(0, 5);
}
function notesHtml(ctx) {
  const notes = sentenceNotes(ctx); if (!notes.length) return '';
  return `<p class="mkpb-where">${esc(app.t('The Writing Assistant notes in this sentence:'))}</p>` + notes.map(f => {
    const fixes = (app.writing.fixesFor?.(f) || f.replacements || []).slice(0, 3);
    return `<div class="mkpb-wa" data-id="${esc(f.id)}"><div class="mkpb-wa-h"><span class="mkpb-dot" style="background:${app.writing.CAT_COLOR?.[f.cat] || 'var(--accent)'}"></span><b>${esc(f.title || '')}</b></div><div class="mkpb-wa-m">${esc(f.message || '')}</div>${fixes.length ? `<div class="mkpb-wa-fx">${fixes.map((r, i) => `<button type="button" class="mkpb-wafix" data-id="${esc(f.id)}" data-i="${i}"><s>${esc(f.text.slice(0, 30))}</s> → ${esc(r === '' ? app.t('remove') : r)}${f.notes && f.notes[i] ? `<small>${esc(f.notes[i])}</small>` : ''}</button>`).join('')}</div>` : ''}</div>`;
  }).join('');
}
// put the caret at a finding, so "For this spot" and "Other ways" read its sentence
function caretTo(f) {
  const W = app.writing;
  const p = W.painted?.().find(x => x.f.id === f.id);
  if (p) { const r = p.range.cloneRange(); r.collapse(true); const ed = r.startContainer.parentElement?.closest('[contenteditable="true"],[contenteditable=""]'); ed?.focus({ preventScroll: true }); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return; }
  const ta = document.querySelector('#editorHost textarea.mk-src-ta');
  if (ta) { ta.focus({ preventScroll: true }); ta.setSelectionRange(f.start, f.start); return; }
  try { app.editors.active()?.setSelection?.(f.start, f.start); } catch {}
}
// sentence-level suggestions where other wordings help
const WAYS_RULES = /^(overclaim|hedgePair|hedging|informal|wordy|passive|longSentence|nominalization|intensifier|opinion|stronger|overused|starts|contraction)$|^harper:(Hedging|FillerWords|BoringWords)$/;
function cardAction(f, doc) {
  if (!data || !doc || !WAYS_RULES.test(f.rule)) return null;
  const s = sentenceAt(doc.text, f.start); const w = waysFor(s);
  if (!w.fams.length && !w.ladders.length && !/^(overclaim|hedgePair|hedging)$/.test(f.rule)) return null;
  return { label: app.t('Other ways'), tip: app.t('Other ways to say this'), tipD: app.t('Open Wording Well on this sentence: other wordings, and a cautious-to-strong ladder for its verbs.'),
    run: () => { caretTo(f); tab = 'ways'; query = ''; setTimeout(() => { addView(); Wp().open('phrases'); }, 30); } };
}
function savePhrase() {
  const ae = document.activeElement; let t = '';
  const host = document.getElementById('editorHost');
  if (ae && ae.tagName === 'TEXTAREA' && host?.contains(ae)) t = ae.value.slice(ae.selectionStart, ae.selectionEnd); else t = String(getSelection());
  t = t.replace(/\s+/g, ' ').trim();
  if (!t) { app.ui.toast(app.t('Select a sentence or phrase in your text first, then save it.'), { kind: 'info' }); return false; }
  const m = mine(); if (!m.some(x => x.t === t)) { m.unshift({ t, at: Date.now() }); app.settings.set(MINE, m.slice(0, 300)); }
  app.ui.toast(app.t('Saved in My phrases.'), { kind: 'ok' });
  return true;
}

// ---- registration ----
(function icon() {
  const defs = document.querySelector('svg defs'); if (!defs || document.getElementById('mk-phrase')) return;
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'symbol'); s.setAttribute('id', 'mk-phrase'); s.setAttribute('viewBox', '0 0 24 24');
  s.innerHTML = '<path d="M4 5h16v10H9l-4 4v-4H4z"/><path d="M8 9h8M8 12h5"/>'; defs.appendChild(s);
})();
const st = document.createElement('style'); st.dataset.mkAddin = 'phrasebank';
st.textContent = `.mkpb{display:flex;flex-direction:column;gap:8px;flex:1;min-height:0}.mkpb>*{flex-shrink:0}.mkpb-search input{width:100%;padding:7px 10px;border-radius:8px;border:.5px solid var(--line);background:var(--surface);color:var(--text);font:13px var(--font)}
.mkpb-tabs{display:flex;flex-wrap:wrap;gap:4px}.mkpb-tabs button{border:.5px solid var(--line);background:none;color:var(--text);border-radius:14px;padding:3px 10px;font:12px var(--font);cursor:pointer}.mkpb-tabs button.on{background:var(--accent);color:#fff;border-color:var(--accent)}
.mkpb>.mkpb-list{display:flex;flex-direction:column;gap:4px;flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding-inline-end:2px}.mkpb-row{position:relative;padding:7px 9px;border-radius:8px;cursor:pointer;border:.5px solid transparent}.mkpb-row:hover,.mkpb-row:focus{background:var(--hover);border-color:var(--line);outline:none}
.mkpb-t{font-size:13px;line-height:1.45}.mkpb-slot{color:var(--accent);font-weight:600}.mkpb-ex{font-size:11.5px;color:var(--text-2);margin-top:2px;font-style:italic}.mkpb-fn{font-size:10.5px;color:var(--text-3);margin-top:2px}
.mkpb-f summary{cursor:pointer;display:flex;justify-content:space-between;gap:6px;padding:5px 2px;font-size:13px}.mkpb-f summary small{color:var(--text-3)}.mkpb-tip{font-size:11.5px;color:var(--text-2);margin:0 2px 4px}
.mkpb-gh{margin:10px 0 2px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--text-2)}.mkpb-where{font-size:12px;color:var(--text-2);margin:4px 0}.mkpb-note{font-size:12.5px;color:var(--text-2)}.mkpb-foot{font-size:11px;color:var(--text-3);margin-top:6px}
.mkpb-group,.mkpb-more,.mkpb-save{border:.5px solid var(--line);background:var(--surface);color:var(--text);border-radius:8px;padding:6px 10px;margin:2px 0;font:12.5px var(--font);cursor:pointer;text-align:start}.mkpb-group:hover,.mkpb-more:hover,.mkpb-save:hover{border-color:var(--accent)}
.mkpb-way{display:block;width:100%;text-align:start;border:0;background:none;color:var(--text);padding:5px 8px;border-radius:6px;font:12.5px var(--font);cursor:pointer}.mkpb-way:hover{background:var(--hover)}.mkpb-way s{color:var(--text-3)}
.mkpb-cur{margin:0;padding:6px 10px;border-left:3px solid var(--accent);font-size:12.5px;color:var(--text-2)}.mkpb-ladder{display:flex;flex-wrap:wrap;align-items:center;gap:4px}.mkpb-step{border:.5px solid var(--line);background:none;border-radius:12px;padding:2px 9px;font:12px var(--font);color:var(--text);cursor:pointer}.mkpb-step:hover{border-color:var(--accent)}
.mkpb-wa{border:.5px solid var(--line);border-radius:8px;padding:6px 8px;margin:2px 0}.mkpb-wa-h{display:flex;align-items:center;gap:6px;font-size:12px}.mkpb-dot{width:7px;height:7px;border-radius:50%;flex:none}.mkpb-wa-m{font-size:12px;color:var(--text-2);margin:3px 0}
.mkpb-wa-fx{display:flex;flex-direction:column;gap:3px}.mkpb-wafix{text-align:start;border:0;background:var(--accent-soft);color:var(--text);border-radius:6px;padding:3px 8px;font:12px var(--font);cursor:pointer}.mkpb-wafix:hover{background:var(--accent);color:#fff}.mkpb-wafix s{opacity:.6}.mkpb-wafix small{display:block;font-size:11px;opacity:.8}
.mkpb-now{background:var(--accent-soft);color:var(--accent);border-radius:12px;padding:2px 9px;font-size:12px}.mkpb-end{font-size:10.5px;color:var(--text-3)}.mkpb-del{position:absolute;top:4px;right:6px;border:0;background:none;color:var(--text-3);font-size:15px;cursor:pointer}`;
document.head.append(st);

addView(); app.events?.on?.('ready', addView);
// the Writing Assistant's cards offer "Other ways"; its new results refresh the notes shown here
{
  let removeAction = null;
  const hook = () => { if (removeAction || !app.writing?.addCardAction) return; removeAction = app.writing.addCardAction(cardAction); load(); };
  hook(); app.events?.on?.('ready', hook);
  let t2 = 0; app.events?.on?.('writing:changed', () => { if (Wp()?.view !== 'phrases' || query || (tab !== 'here' && tab !== 'ways')) return; clearTimeout(t2); t2 = setTimeout(() => render(Wp().el.querySelector('.mkw-p-body')), 300); });
}
{
  let refresh = 0;
  document.addEventListener('selectionchange', () => { if (!Wp() || Wp().view !== 'phrases' || tab === 'browse' || tab === 'mine' || query) return; clearTimeout(refresh); refresh = setTimeout(() => { const host = document.getElementById('editorHost'); const ae = document.activeElement; if (host && ae && host.contains(ae)) render(Wp().el.querySelector('.mkw-p-body')); }, 600); });
}
app.commands.register('phrasebank.open', { label: app.tm('Wording Well'), icon: 'mk-phrase', category: 'Review',
  description: app.tm('Phrases for every part of a paper: suggestions for where you are, browse and search by purpose, and other ways to say your sentence.'),
  isActive: () => Wp()?.view === 'phrases', run: (a = {}) => { if (Wp()?.view === 'phrases' && !a.tab) { Wp().close(); return; } if (a.tab) tab = a.tab; load().then(() => { addView(); Wp().open('phrases'); }); } });
app.commands.register('phrasebank.save', { label: app.tm('Save as my phrase'), icon: 'mk-phrase', category: 'Review',
  description: app.tm('Keep the selected sentence or phrase in My phrases of Wording Well.'), run: () => savePhrase() });
app.commands.register('phrasebank.otherWays', { label: app.tm('Other ways to say this'), icon: 'mk-phrase', category: 'Review',
  description: app.tm('Show other wordings for the sentence the cursor is in, and a cautious-to-strong ladder for its verbs.'), run: () => { tab = 'ways'; query = ''; load().then(() => { addView(); Wp().open('phrases'); }); } });
app.ribbon.addGroup('review', { id: 'rev-phrases', label: app.tm('Wording Well'), order: 26, items: [
  { type: 'big', command: 'phrasebank.open', label: app.tm('Wording Well'), icon: 'mk-phrase' },
  { type: 'col', items: [{ type: 'small', command: 'phrasebank.otherWays', label: app.tm('Other ways'), icon: 'mk-phrase', showLabel: true }, { type: 'small', command: 'phrasebank.save', label: app.tm('Save phrase'), icon: 'mk-phrase', showLabel: true }] },
] });

// ---- self-test (smoke mode) ----
app.tests.register('add-in phrasebank: browse, search, suggestions for the section, insert with a placeholder, other ways', async () => {
  const A = app.assert, sleep = ms => new Promise(r => setTimeout(r, ms));
  const d0 = await load();
  A(d0.functions.length >= 30 && d0.functions.every(f => f.phrases.length && d0.groups.some(g => g.id === f.group)), 'the phrasebank is loaded: ' + d0.functions.length + ' purposes');
  A(search('gap').length >= 3 && search('limitation').length >= 3, 'search by purpose');
  A(sectionOf('2. Materials and methods') === 'methods' && sectionOf('Discussion') === 'discussion' && sectionOf('Acknowledgments') === 'acknowledgments', 'headings name the section');
  const m0 = app.mode, prev = app.docs.active();
  const d = app.docs.create({ text: '# Introduction\n\nThe results show a strong link.\n', title: 'Phrasebank test' });
  try {
    app.setMode('simple'); await sleep(700);
    const ta = document.querySelector('.mk-src-ta'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
    await app.commands.run('phrasebank.open'); await sleep(300);
    const body = Wp().el.querySelector('.mkw-p-body');
    A(Wp().view === 'phrases' && /Introduc/i.test(body.textContent), 'For this spot follows the heading');
    try { await app.mk.invoke('smoke-shot', 'phrasebank'); } catch {}
    ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
    A(insertPhrase('This study examines [topic] in [setting].'), 'inserted');
    A(ta.value.slice(ta.selectionStart, ta.selectionEnd) === '[topic]', 'the first placeholder is selected: ' + JSON.stringify(ta.value.slice(ta.selectionStart, ta.selectionEnd)));
    const i = ta.value.indexOf('show a strong'); ta.setSelectionRange(i, i);
    const c = context(); A(/results show/.test(c.sentence), 'the current sentence: ' + c.sentence);
    const html = waysHtml(c); A(/mkpb-step|mkpb-way/.test(html), 'other ways or a strength ladder for “show”');
    // working together: the Writing Assistant's notes on this sentence show here, and its cards offer "Other ways"
    ta.focus(); ta.setRangeText('\n\nWe discussed about the results show here.', ta.value.length, ta.value.length, 'end'); ta.dispatchEvent(new Event('input', { bubbles: true })); await sleep(400);
    await app.writing.check(d); await sleep(200);
    const k = ta.value.indexOf('discussed about'); ta.setSelectionRange(k, k);
    const c2 = context(); const nh = notesHtml(c2);
    A(/mkpb-wa/.test(nh) && /discussed/.test(nh), 'the Writing Assistant notes on the sentence: ' + nh.slice(0, 160));
    tab = 'here'; render(Wp().el.querySelector('.mkw-p-body')); await sleep(150); try { await app.mk.invoke('smoke-shot', 'phrasebank-notes'); } catch {}
    const act = cardAction({ rule: 'overclaim', start: ta.value.indexOf('results show') }, d);
    A(act && act.label && typeof act.run === 'function', 'a suggestion card offers Other ways');
  } finally { Wp().close(); await app.docs.close(d.id, { force: true }); if (prev && app.docs.get(prev.id)) app.docs.activate(prev.id); app.setMode(m0); await sleep(150); }
});
