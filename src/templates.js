// Markooj — the templates gallery (owner: shell; PLAN-v6 item 90).
//
// File → New shows the templates in groups (research papers, blog posts, LinkedIn posts, letters and reports, and your
// own), each with a thumbnail drawn from its own headings, a one-line description and a search box above them all.
// A template is a Markdown file shipped in templates/<group>/<id>.md, with flat front-matter keys that only the gallery
// reads (template-name, template-group, template-description) and that are taken out of the new document. A template
// with a bibliography (<id>.bib) asks where to save the new document, then writes it and references.bib side by side,
// so its citations work at once. File → Save as template… keeps the active document in <userData>/templates (Help →
// Markooj folders lists it); those appear under "My templates", where right-click removes one.
(function () {
  'use strict';
  const app = window.app;
  if (!app) return;
  const A = app.assert || ((c, m) => { if (!c) throw new Error(m); });
  const esc = app.esc || (s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]));
  const T = (k, v) => esc(app.t(k, v));

  const GROUPS = [
    { id: 'mine', label: app.tm('My templates'), color: '#8e5bd8' },
    { id: 'paper', label: app.tm('Research papers'), color: '#0a66ff' },
    { id: 'blog', label: app.tm('Blog posts'), color: '#e8590c' },
    { id: 'linkedin', label: app.tm('LinkedIn posts'), color: '#0a66c2' },
    { id: 'other', label: app.tm('Letters, reports and teaching'), color: '#2f9e44' },
    { id: 'quick', label: app.tm('Quick start'), color: '#30b0c7' },
  ];
  const TPL_KEY = /^template-(name|group|description)\s*:\s*(.*)$/i;

  /** the gallery's own keys from the front matter, and the document text without them */
  function parse(text) {
    const src = String(text || '').replace(/^﻿/, '');
    const m = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(\r?\n|$)/.exec(src);
    const meta = {};
    if (!m) return { meta, text: src };
    const keep = [];
    for (const line of m[1].split(/\r?\n/)) { const k = TPL_KEY.exec(line); if (k) meta[k[1].toLowerCase()] = k[2].trim().replace(/^["']|["']$/g, ''); else keep.push(line); }
    const t = /^title\s*:\s*(.*)$/m.exec(m[1]);
    meta.title = t ? t[1].trim().replace(/^["']|["']$/g, '') : '';
    return { meta, text: (keep.some(l => l.trim()) ? '---\n' + keep.join('\n') + '\n---\n' : '') + src.slice(m[0].length) };
  }
  // the first headings, without attributes such as {#sec:intro}, {-} or {.unnumbered}
  const headingsOf = text => [...String(text).matchAll(/^#{1,2}\s+(.+?)\s*(\{[^}]*\})?\s*$/gm)].map(x => x[1]).slice(0, 4);

  let cache = null;
  async function list(force) {
    if (cache && !force) return cache;
    let rows = [];
    try { rows = await mk.invoke('templates-list'); } catch (e) { console.warn(e); }
    cache = rows.map(r => {
      const p = parse(r.text);
      const name = p.meta.name || p.meta.title || r.id.split('/').pop().replace(/[-_]/g, ' ');
      return { id: r.id, group: r.user ? 'mine' : (p.meta.group || r.group || 'other'), user: !!r.user, file: r.file, name, desc: p.meta.description || '', text: p.text, bib: r.bib || '', heads: headingsOf(p.text) };
    }).sort((a, b) => GROUPS.findIndex(g => g.id === a.group) - GROUPS.findIndex(g => g.id === b.group) || (a.user ? a.name.localeCompare(b.name) : 0));
    return cache;
  }

  function thumb(t, color) {
    const bars = n => Array.from({ length: n }, (_, i) => `<div class="tln" style="width:${[96, 88, 92, 70, 84, 60][i % 6]}%"></div>`).join('');
    const heads = (t.heads.length ? t.heads : ['', '']).slice(0, 3);
    return `<div class="thumb"><div class="th1">${esc(t.name)}</div>${bars(2)}${heads.map((hh, i) => `<div class="th2">${esc(hh)}</div>${bars(2 + (i % 2))}`).join('')}<span class="tic" style="background:${color}"></span></div>`;
  }

  /** a new document from a template; with a bibliography, the user picks where it goes first */
  async function create(t) {
    const title = t.name;
    if (!t.bib) { app.docs.create({ title, text: t.text }); app.backstage?.close?.(); return true; }
    const name = title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'paper';
    let file = null;
    try { file = await mk.invoke('save-dialog', { defaultPath: name + '.md', title: app.t('Save the new document'), filters: [{ name: 'Markdown', extensions: ['md'] }] }); }
    catch (e) { app.ui.fail?.(e, { lead: app.t('Try File → New again.') }); return false; }
    if (!file) return false;
    const dir = file.replace(/[\\/][^\\/]*$/, ''), sep = file.includes('\\') ? '\\' : '/';
    let text = t.text;
    if (/^bibliography\s*:/m.test(text)) text = text.replace(/^bibliography\s*:.*$/m, 'bibliography: references.bib');
    else text = text.startsWith('---\n') ? text.replace(/^---\n/, '---\nbibliography: references.bib\n') : '---\nbibliography: references.bib\n---\n\n' + text;
    try {
      const bibPath = dir + sep + 'references.bib';
      let exists = false; try { exists = !!(await mk.invoke('read-text', bibPath)); } catch {}
      if (exists) {
        const v = await app.ui.dialog({ title: app.t('This folder already has references.bib'), body: `<p>${app.th('Keep it and add the template’s references to its end, or keep it as it is.')}</p>`,
          buttons: [{ label: app.t('Keep as it is'), value: 'keep' }, { label: app.t('Add the references'), value: 'add', primary: true }], cancelValue: 'keep' });
        if (v === 'add') { const old = await mk.invoke('read-text', bibPath); await mk.invoke('write-text', bibPath, String(old).replace(/\s*$/, '\n\n') + t.bib); }
      } else await mk.invoke('write-text', bibPath, t.bib);
      await mk.invoke('write-text', file, text);
      await app.docs.open(file);
      app.backstage?.close?.();
      return true;
    } catch (e) { app.ui.fail?.(e, { lead: app.t('Choose another folder, then try again.') }); return false; }
  }

  async function saveAsTemplate(doc = app.docs.active()) {
    if (!doc || doc.kind !== 'markdown') { app.ui.toast(app.t('Open a Markdown document, then save it as a template.'), { kind: 'info' }); return null; }
    const name = String(await app.ui.prompt(app.t('Save as template'), app.t('Template name'), doc.title || '') || '').trim();
    if (!name) return null;
    const desc = String(await app.ui.prompt(app.t('Save as template'), app.t('One line about it (you can leave it empty)'), '') || '').trim().replace(/\n/g, ' ');
    let text = String(doc.text);
    const fm = `template-name: ${name.replace(/\n/g, ' ')}\ntemplate-group: mine\n` + (desc ? `template-description: ${desc}\n` : '');
    text = /^---\r?\n/.test(text) ? text.replace(/^---\r?\n/, '---\n' + fm) : '---\n' + fm + '---\n\n' + text;
    // the document's bibliography goes with it
    let bib = '';
    const b = /^bibliography\s*:\s*(.+)$/m.exec(String(doc.text).slice(0, 4000));
    if (b && doc.path) {
      const p = b[1].trim().replace(/^["']|["']$/g, '');
      const abs = /^([A-Za-z]:[\\/]|\/)/.test(p) ? p : doc.path.replace(/[\\/][^\\/]*$/, '') + '/' + p;
      try { bib = String(await mk.invoke('read-text', abs)); text = text.replace(/^bibliography\s*:.*$/m, 'bibliography: references.bib'); } catch {}
    }
    try {
      const file = await mk.invoke('template-save', { name, text, bib });
      cache = null;
      app.ui.toast(app.t('“{name}” is in File → New → My templates.', { name }), { kind: 'ok', actions: [{ label: app.t('Show'), run: () => app.backstage.open('new') }] });
      return file;
    } catch (e) { app.ui.fail?.(e, { lead: app.t('Check that your Markooj folder can be written to, then try again.') }); return null; }
  }

  function renderNew(el, { quick = [], thumb: quickThumb, tl = s => app.t(s) } = {}) {
    el.innerHTML = `<h2>${app.th('New@@file page')}</h2><p class="sub">${app.th('Start with a blank page or a ready-made document with sample text. Everything stays plain Markdown.')}</p>
      <div class="mk-tg-bar"><input type="search" class="mk-tg-q" placeholder="${app.th('Search templates')}" aria-label="${app.th('Search templates')}"></div><div class="mk-tg-body"></div>`;
    const body = el.querySelector('.mk-tg-body'), q = el.querySelector('.mk-tg-q');
    const card = (html, title, desc, run, extra) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tpl';
      b.innerHTML = `${html}<b>${esc(title)}</b><span>${esc(desc)}</span>`;
      b.dataset.search = (title + ' ' + desc + ' ' + (extra || '')).toLowerCase();
      b.addEventListener('click', run);
      return b;
    };
    const section = (g, cards) => {
      if (!cards.length) return;
      const h = document.createElement('h3'); h.className = 'mk-tg-h'; h.textContent = app.t(g.label);
      const grid = document.createElement('div'); grid.className = 'tpl-grid'; grid.dataset.group = g.id;
      grid.append(...cards); body.append(h, grid);
    };
    const draw = rows => {
      body.textContent = '';
      const blank = card(quickThumb ? quickThumb(null) : '<div class="thumb blank"></div>', app.t('Blank document'), app.t('An empty page'), () => { app.docs.create({ title: app.t('Untitled') }); app.backstage.close(); });
      section({ id: 'blank', label: app.tm('Blank') }, [blank]);
      body.querySelector('.mk-tg-h').remove(); // the blank page needs no heading
      for (const g of GROUPS) {
        if (g.id === 'quick') {
          section(g, quick.map(t => card(quickThumb(t), tl(t.title), tl(t.desc), () => { app.docs.create({ title: tl(t.name), text: t.text() }); app.backstage.close(); })));
          continue;
        }
        section(g, rows.filter(t => t.group === g.id).map(t => {
          const c = card(thumb(t, g.color), t.name, t.desc, () => create(t), t.heads.join(' ') + ' ' + t.text.slice(0, 600));
          if (t.user) c.addEventListener('contextmenu', ev => { ev.preventDefault(); app.ui.contextMenu?.(ev, [{ label: app.t('Remove this template'), run: async () => { try { await mk.invoke('template-remove', t.file); cache = null; draw(await list(true)); } catch (e) { app.ui.fail?.(e); } } }]); });
          return c;
        }));
      }
      filter();
    };
    const filter = () => {
      const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
      for (const grid of body.querySelectorAll('.tpl-grid')) {
        let shown = 0;
        for (const c of grid.children) { const ok = !words.length || words.every(w => c.dataset.search.includes(w)); c.hidden = !ok; if (ok) shown++; }
        grid.hidden = !shown; if (grid.previousElementSibling?.classList.contains('mk-tg-h')) grid.previousElementSibling.hidden = !shown;
      }
    };
    q.addEventListener('input', filter);
    draw(cache || []);
    list().then(rows => { if (el.isConnected) draw(rows); });
  }

  const st = document.createElement('style');
  st.textContent = '.mk-tg-bar{margin:4px 0 14px;max-width:980px}.mk-tg-q{width:min(360px,100%);padding:8px 12px;border-radius:8px;border:.5px solid var(--line);background:var(--surface);color:var(--text);font:13px var(--font)}.mk-tg-h{font:650 14px var(--font);margin:22px 0 10px;color:var(--text)}.tpl[hidden],.tpl-grid[hidden],.mk-tg-h[hidden]{display:none}';
  document.head.append(st);

  app.commands.register('file.saveAsTemplate', { label: app.tm('Save as template…'), icon: 'doc', category: 'File',
    description: app.tm('Keep this document as a template. It appears in File → New → My templates, with its bibliography.'), run: () => saveAsTemplate() });

  app.templates = { list, parse, create, saveAsTemplate, renderNew, groups: () => GROUPS.map(g => ({ ...g })) };

  // ------------------------------------------------------------------ smoke tests
  app.tests.register('templates: the gallery lists shipped templates in groups, and a template makes a clean document', async () => {
    const p = parse('---\ntemplate-name: Test paper\ntemplate-group: paper\ntemplate-description: For tests\ntitle: A title\n---\n\n# Intro\n\nText.\n');
    A(p.meta.name === 'Test paper' && p.meta.group === 'paper' && p.meta.description === 'For tests', 'template keys read: ' + JSON.stringify(p.meta));
    A(p.text.startsWith('---\ntitle: A title\n---\n') && !/template-/.test(p.text), 'template keys taken out: ' + JSON.stringify(p.text.slice(0, 60)));
    A(parse('---\ntemplate-name: X\n---\nBody').text === 'Body', 'front matter with only template keys disappears');
    const rows = await list(true);
    const groups = new Set(rows.map(r => r.group));
    A(rows.length >= 20 && ['paper', 'blog', 'linkedin', 'other'].every(g => groups.has(g)), 'shipped templates in four groups: ' + rows.length + ' ' + [...groups].join(','));
    A(rows.every(r => r.name && r.desc && !/template-/.test(r.text)), 'every template has a name and a description');
    A(rows.filter(r => /^\s*bibliography\s*:/m.test(r.text)).every(r => r.bib), 'a template that names a bibliography ships its .bib');
    // the File → New page shows them, and the search narrows the list
    app.backstage.open('new'); await new Promise(r => setTimeout(r, 400));
    const page = document.querySelector('.mk-tg-body'); A(page, 'File → New gallery');
    for (let i = 0; i < 30 && page.querySelectorAll('.tpl').length < 20; i++) await new Promise(r => setTimeout(r, 100));
    A(page.querySelectorAll('.tpl').length >= rows.length, 'cards: ' + page.querySelectorAll('.tpl').length);
    try { await mk.invoke('smoke-shot', 'templates'); } catch {}
    const q = document.querySelector('.mk-tg-q'); q.value = 'linkedin'; q.dispatchEvent(new Event('input'));
    const vis = [...page.querySelectorAll('.tpl')].filter(c => !c.hidden);
    A(vis.length >= 5 && vis.length < rows.length, 'search narrows the cards: ' + vis.length);
    app.backstage.close();
    // a template without a bibliography opens as a new document at once
    const t = rows.find(r => !r.bib);
    const before = app.docs.list?.().length;
    await create(t);
    const d = app.docs.active();
    A(d && !/template-name/.test(d.text) && d.text.length > 200, 'new document from “' + t.name + '”');
    if (before != null) await app.docs.close(d.id, { force: true });
  });
})();
