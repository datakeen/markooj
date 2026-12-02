// Markooj — Journal check (PLAN-v6 novelty N7): Review → Journal check compares the paper with a journal's usual
// author guidelines: abstract and text length, keywords, title, required sections, highlights, figures (count and
// pixels for the print width at the DPI asked), tables and citations without a reference. The presets are TYPICAL
// requirements of large publishers' journals, not any one journal's rules: every limit can be changed, and the window
// says to check the journal's own guide. The choice is saved in the document (front matter "journal:").
(function () {
  'use strict';
  const app = window.app, mk = app.mk;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // sections: alternatives separated by |, matched against headings (case and numbering ignored)
  const COMMON = ['Introduction', 'Method|Methods|Methodology|Materials and methods', 'Results|Results and discussion', 'Discussion|Results and discussion', 'Conclusion|Conclusions', 'References|Bibliography'];
  const PRESETS = {
    general: { name: 'Research article (general)', abstractMax: 250, wordsMax: 8000, keywordsMin: 4, keywordsMax: 6, titleMax: 150, figuresMax: 10, tablesMax: 6, dpi: 300, widthCm: 8.5, highlights: false, sections: [...COMMON, 'Data availability|Data availability statement', 'Conflict of interest|Conflicts of interest|Competing interests|Declaration of competing interest'] },
    elsevier: { name: 'Elsevier-style journal (typical)', abstractMax: 250, wordsMax: 8000, keywordsMin: 1, keywordsMax: 7, titleMax: 150, figuresMax: 12, tablesMax: 8, dpi: 300, widthCm: 9, highlights: true, sections: [...COMMON, 'Data availability', 'Declaration of competing interest|Competing interests', 'CRediT authorship contribution statement|Author contributions'] },
    springer: { name: 'Springer Nature-style journal (typical)', abstractMax: 250, wordsMax: 8000, keywordsMin: 4, keywordsMax: 6, titleMax: 150, figuresMax: 10, tablesMax: 8, dpi: 300, widthCm: 8.4, highlights: false, sections: [...COMMON, 'Declarations|Statements and declarations', 'Funding', 'Competing interests|Conflict of interest', 'Data availability|Availability of data and materials', 'Author contributions'] },
    ieee: { name: 'IEEE-style journal (typical)', abstractMax: 250, wordsMax: 9000, keywordsMin: 3, keywordsMax: 10, titleMax: 150, figuresMax: 15, tablesMax: 10, dpi: 300, widthCm: 8.8, highlights: false, sections: COMMON.filter(s => !/^Discussion/.test(s)) },
    asce: { name: 'ASCE-style journal (typical)', abstractMax: 175, wordsMax: 10000, keywordsMin: 3, keywordsMax: 8, titleMax: 150, figuresMax: 12, tablesMax: 10, dpi: 300, widthCm: 8.5, highlights: false, sections: [...COMMON, 'Data availability statement|Data availability', 'Practical applications'] },
    mdpi: { name: 'MDPI-style journal (typical)', abstractMax: 200, wordsMax: 12000, keywordsMin: 3, keywordsMax: 10, titleMax: 150, figuresMax: 15, tablesMax: 10, dpi: 300, widthCm: 8.5, highlights: false, sections: [...COMMON, 'Author contributions', 'Funding', 'Data availability statement', 'Conflicts of interest'] },
  };
  const norm = s => String(s || '').toLowerCase().replace(/^\s*(?:\d+(?:\.\d+)*\.?|[ivx]+\.)\s+/i, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  function metaOf(doc) { try { return mk.frontMatter.parse(doc.text || '').meta || {}; } catch { return {}; } }
  const words = t => (String(t || '').match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;
  /** {heading, level, body} sections of the Markdown (code fences skipped) */
  function sectionsOf(text) {
    const out = []; let cur = { heading: '', level: 0, body: [] }, fence = false;
    for (const line of String(text).split('\n')) {
      if (/^\s*(```|~~~)/.test(line)) fence = !fence;
      const m = !fence && /^(#{1,6})\s+(.*?)\s*(?:\{[^}]*\})?\s*$/.exec(line);
      if (m) { out.push(cur); cur = { heading: m[2], level: m[1].length, body: [] }; } else cur.body.push(line);
    }
    out.push(cur); return out.map(s => ({ ...s, body: s.body.join('\n') }));
  }

  /** The checks → [{id, ok: true|false|null (a note), label, detail, find?: heading}] */
  function check(doc, rules, page) {
    const text = doc.text || '', meta = metaOf(doc), secs = sectionsOf(text.replace(/^---\n[\s\S]*?\n---\n/, ''));
    const out = [];
    const add = (id, ok, label, detail, find) => out.push({ id, ok, label, detail, find });
    // title
    const title = String(meta.title || (secs.find(s => s.level === 1) || {}).heading || '').trim();
    add('title', title ? title.length <= rules.titleMax : false, app.t('Title'), title ? app.t('{count} characters (at most {max})', { count: title.length, max: rules.titleMax }) : app.t('No title: add one in File → Info'));
    // abstract
    const absSec = secs.find(s => /^abstract$/.test(norm(s.heading)));
    const abs = String(meta.abstract || (absSec ? absSec.body : '')).trim();
    add('abstract', abs ? words(abs) <= rules.abstractMax : false, app.t('Abstract'), abs ? app.t('{count} words (at most {max})', { count: words(abs), max: rules.abstractMax }) : app.t('No abstract: add one in File → Info or as a heading “Abstract”'), absSec ? absSec.heading : null);
    // keywords
    const kw = Array.isArray(meta.keywords) ? meta.keywords : String(meta.keywords || '').split(/[,;]/).map(s => s.trim()).filter(Boolean);
    add('keywords', kw.length >= rules.keywordsMin && kw.length <= rules.keywordsMax, app.t('Keywords'), app.t('{count} keywords ({min} to {max})', { count: kw.length, min: rules.keywordsMin, max: rules.keywordsMax }));
    // length of the main text: everything but the abstract, references and back matter
    const BACK = /^(references|bibliography|acknowledg|appendix|data availability|declaration|competing|conflict|funding|author contribution|credit)/;
    const body = secs.filter(s => !/^abstract$/.test(norm(s.heading)) && !BACK.test(norm(s.heading))).map(s => s.body).join('\n');
    const st = app.research?.stats ? app.research.stats(body) : { words: words(body) };
    add('words', st.words <= rules.wordsMax, app.t('Length of the main text'), app.t('{count} words (at most {max}), without the abstract, references and statements', { count: st.words, max: rules.wordsMax }));
    // required sections
    const heads = secs.map(s => norm(s.heading)).filter(Boolean);
    for (const req of rules.sections || []) {
      const alts = req.split('|').map(norm); const found = heads.find(h => alts.some(a => h === a || h.startsWith(a)));
      add('sec:' + req, !!found, app.t('Section: {name}', { name: req.split('|')[0] }), found ? app.t('Present') : app.t('Missing: add a heading “{name}”', { name: req.split('|')[0] }));
    }
    // highlights (3 to 5 bullets of at most 85 characters)
    if (rules.highlights) {
      const hs = secs.find(s => /^highlights?$/.test(norm(s.heading)));
      const items = hs ? hs.body.split('\n').filter(l => /^\s*[-*+]\s+/.test(l)).map(l => l.replace(/^\s*[-*+]\s+/, '').trim()) : [];
      const long = items.filter(i => i.length > 85).length;
      add('highlights', hs ? items.length >= 3 && items.length <= 5 && !long : false, app.t('Highlights'), hs ? app.t('{count} bullet points (3 to 5), {long} longer than 85 characters', { count: items.length, long }) : app.t('Missing: add a heading “Highlights” with 3 to 5 bullet points'), hs ? hs.heading : null);
    }
    // figures and tables
    const figs = (text.match(/!\[[^\]]*\]\([^)]*\)/g) || []).length + (text.match(/```mermaid/g) || []).length;
    add('figures', figs <= rules.figuresMax, app.t('Figures'), app.t('{count} figures (at most {max})', { count: figs, max: rules.figuresMax }));
    const tables = (text.match(/^\s*\|?\s*:?-{3,}:?\s*\|/gm) || []).length;
    add('tables', tables <= rules.tablesMax, app.t('Tables'), app.t('{count} tables (at most {max})', { count: tables, max: rules.tablesMax }));
    // picture resolution: pixels across the print width at the DPI asked
    const need = Math.round(rules.widthCm / 2.54 * rules.dpi);
    const imgs = page ? [...page.querySelectorAll('img')].filter(i => i.naturalWidth && !i.closest('[data-mk-ui]') && !/\.svg(?:[?#]|$)|^data:image\/svg/i.test(i.currentSrc || i.src)) : [];
    const small = imgs.filter(i => i.naturalWidth < need);
    if (imgs.length) add('dpi', !small.length, app.t('Picture resolution'), small.length ? app.t('{count} pictures are narrower than {px} pixels ({dpi} DPI at {cm} cm): {names}', { count: small.length, px: need, dpi: rules.dpi, cm: rules.widthCm, names: small.map(i => (i.getAttribute('alt') || i.src.split('/').pop()).slice(0, 30)).join(', ') }) : app.t('Every picture has at least {px} pixels across ({dpi} DPI at {cm} cm)', { px: need, dpi: rules.dpi, cm: rules.widthCm }));
    // citations whose reference is not in the library
    const entries = app.research?.entries?.(doc) || {}, keys = new Set();
    for (const m of text.matchAll(/\[(?:[^\]]*?)(-?@[\w:.#$%&\-+?<>~/]+)[^\]]*\]/g)) for (const k of m[0].match(/-?@[\w:.#$%&\-+?<>~/]+/g) || []) { const key = k.replace(/^-?@/, '').replace(/[.:]+$/, ''); if (!/^(eq|fig|tbl|sec):/.test(key)) keys.add(key); }
    if (keys.size) { const missing = [...keys].filter(k => !(k in entries)); add('cites', !missing.length, app.t('Citations'), missing.length ? app.t('{count} citations without a reference: {keys}', { count: missing.length, keys: missing.slice(0, 6).join(', ') }) : app.t('{count} citations, each with a reference', { count: keys.size })); }
    return out;
  }

  async function openCheck() {
    const doc = app.docs.active();
    if (!doc || doc.kind !== 'markdown') { app.ui.toast?.(app.t('Open a Markdown document to check it for a journal.'), { kind: 'info' }); return null; }
    const meta = metaOf(doc), saved = app.settings.get('journalCustom', null);
    let id = typeof meta.journal === 'string' && PRESETS[meta.journal] ? meta.journal : app.settings.get('journalPreset', 'general');
    let rules = { ...(PRESETS[id] || PRESETS.general), ...(id === app.settings.get('journalPreset') && saved ? saved : {}) };
    const page = document.querySelector('#editorHost .mk-page');
    const body = document.createElement('div'); body.className = 'mk-jc';
    const NUM = [['abstractMax', app.t('Abstract, words at most')], ['wordsMax', app.t('Main text, words at most')], ['keywordsMin', app.t('Keywords, at least')], ['keywordsMax', app.t('Keywords, at most')], ['figuresMax', app.t('Figures, at most')], ['tablesMax', app.t('Tables, at most')], ['dpi', app.t('Pictures, DPI')], ['widthCm', app.t('Column width, cm')]];
    body.innerHTML = `<div class="mk-jc-top"><label>${esc(app.t('Journal type'))} <select class="mk-mx-in mk-jc-pre">${Object.entries(PRESETS).map(([k, p]) => `<option value="${k}"${k === id ? ' selected' : ''}>${esc(app.t(p.name))}</option>`).join('')}</select></label></div>
      <p class="mk-jc-note">${esc(app.t('These are typical requirements, not the rules of one journal. Check the journal’s own guide for authors and change the numbers here to match it.'))}</p>
      <div class="mk-jc-grid">${NUM.map(([k, l]) => `<label>${esc(l)}<input class="mk-mx-in" data-k="${k}" inputmode="decimal"></label>`).join('')}</div>
      <ul class="mk-jc-list" aria-live="polite"></ul>`;
    const list = body.querySelector('.mk-jc-list'), pre = body.querySelector('.mk-jc-pre');
    const fill = () => { for (const [k] of NUM) body.querySelector(`[data-k="${k}"]`).value = rules[k]; };
    function draw() {
      const res = check(doc, rules, page), bad = res.filter(r => r.ok === false).length;
      list.innerHTML = `<li class="mk-jc-sum ${bad ? 'bad' : 'ok'}">${esc(bad ? app.t('{count} things to look at before you submit', { count: bad }) : app.t('Everything checked looks ready'))}</li>` + res.map(r => `<li class="${r.ok ? 'ok' : r.ok === false ? 'bad' : 'note'}"><span class="mk-jc-ic">${r.ok ? '✓' : r.ok === false ? '✗' : '•'}</span><b>${esc(r.label)}</b><span>${esc(r.detail)}</span>${r.find ? `<button type="button" class="mk-jc-go" data-h="${esc(r.find)}">${esc(app.t('Go there'))}</button>` : ''}</li>`).join('');
      return res;
    }
    pre.addEventListener('change', () => { id = pre.value; rules = { ...PRESETS[id] }; fill(); draw(); app.settings.set('journalPreset', id); app.settings.set('journalCustom', null); });
    body.querySelector('.mk-jc-grid').addEventListener('change', e => { const k = e.target.dataset.k; const v = parseFloat(String(e.target.value).replace(',', '.')); if (k && isFinite(v)) { rules[k] = v; app.settings.set('journalCustom', Object.fromEntries(NUM.map(([x]) => [x, rules[x]]))); draw(); } });
    list.addEventListener('click', e => { const b = e.target.closest('.mk-jc-go'); if (!b) return; const h = [...(page?.querySelectorAll('h1,h2,h3,h4,h5,h6') || [])].find(x => x.textContent.trim() === b.dataset.h); h?.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    fill(); const first = draw();
    const v = await app.ui.dialog({ title: app.t('Journal check'), icon: 'check', wide: true, body, buttons: [{ label: app.t('Close'), value: null }, { label: app.t('Remember for this document'), value: 'save', primary: true }] });
    if (v === 'save') { try { const m = metaOf(doc); m.journal = id; doc.setText(mk.frontMatter.write(doc.text, m), 'journal'); } catch {} }
    return first;
  }

  const st = document.createElement('style');
  st.textContent = '.mk-jc{display:flex;flex-direction:column;gap:10px;min-width:560px}.mk-jc-top label{display:flex;align-items:center;gap:8px;font-size:13px}.mk-jc-pre{min-width:280px;max-width:100%}.mk-jc-note{margin:0;font-size:12px;color:var(--text-2);line-height:1.45}.mk-jc-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.mk-jc-grid label{display:flex;flex-direction:column;gap:3px;font-size:11.5px;color:var(--text-2)}.mk-jc-grid .mk-mx-in{width:100%;box-sizing:border-box}.mk-jc-list{list-style:none;margin:0;padding:0;max-height:46vh;overflow:auto;border-top:.5px solid var(--line)}.mk-jc-list li{display:grid;grid-template-columns:20px 170px 1fr auto;gap:8px;align-items:baseline;padding:6px 2px;border-bottom:.5px solid var(--line);font-size:13px}.mk-jc-list li span{color:var(--text-2)}.mk-jc-list li.ok .mk-jc-ic{color:#1f8a3b}.mk-jc-list li.bad .mk-jc-ic{color:#c0392b}.mk-jc-list li.mk-jc-sum{display:block;font-weight:600;padding:8px 2px}.mk-jc-list li.mk-jc-sum.bad{color:#c0392b}.mk-jc-list li.mk-jc-sum.ok{color:#1f8a3b}.mk-jc-go{border:.5px solid var(--line);background:var(--surface);color:var(--text);border-radius:6px;padding:1px 8px;font:inherit;font-size:12px;cursor:pointer}@media (max-width:700px){.mk-jc{min-width:0}.mk-jc-grid{grid-template-columns:repeat(2,1fr)}.mk-jc-list li{grid-template-columns:20px 1fr}}';
  document.head.append(st);

  app.commands.register('review.journalCheck', { label: app.tm('Journal check'), icon: 'check', category: app.tm('Review'), description: app.tm('Compare the paper with a journal’s usual requirements: abstract and text length, keywords, required sections, highlights, figures, picture resolution and citations.'), run: () => openCheck() });
  try { app.ribbon.addGroup('review', { id: 'rev-journal', label: app.tm('Submit'), order: 28, items: [{ type: 'big', command: 'review.journalCheck', label: app.tm('Journal check'), icon: 'check' }] }); } catch {}
  app.journalCheck = { check, open: openCheck, PRESETS, sectionsOf };

  // ---------- tests ----------
  const A = app.assert || ((c, m) => { if (!c) throw new Error(m); });
  app.tests?.register?.('journal check: abstract, keywords, sections, highlights and citations against a preset', () => {
    const long = Array.from({ length: 260 }, (_, i) => 'word' + i).join(' ');
    const doc = { text: `---\ntitle: Flow at river confluences\nkeywords: [confluence, CHZ, sediment]\n---\n\n# Abstract\n\n${long}\n\n# Highlights\n\n- One short point\n- Another short point\n\n# Introduction\n\nText [@best1987] and [@missing2020].\n\n# Results\n\nMore.\n\n# Conclusions\n\nDone.\n\n# References\n` };
    const by = id => check(doc, PRESETS.elsevier, null).find(r => r.id === id);
    A(by('title').ok === true, 'title ok');
    A(by('abstract').ok === false && /260/.test(by('abstract').detail), 'abstract too long: ' + by('abstract').detail);
    A(by('keywords').ok === true, 'three keywords fit 1–7');
    A(by('highlights').ok === false && /2 bullet/.test(by('highlights').detail), 'two highlights are too few: ' + by('highlights').detail);
    A(by('sec:Introduction').ok === true && by('sec:Data availability').ok === false && by('sec:Method|Methods|Methodology|Materials and methods').ok === false, 'sections');
    A(by('cites') && by('cites').ok === false && /missing2020/.test(by('cites').detail) && /best1987/.test(by('cites').detail), 'citations without a library are listed: ' + (by('cites') || {}).detail);
    A(check(doc, PRESETS.springer, null).find(r => r.id === 'keywords').ok === false, 'Springer-style wants 4 to 6 keywords');
  });
})();
