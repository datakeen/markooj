// Markooj — project folder (PLAN-v6 item 94). A document can name a working folder for its project in its front
// matter ("project: ../River study"), relative to the document, so the link moves with the files. Then:
//   • pictures you paste or insert are saved in the project's pictures folder (its name is set on the same card,
//     "Pictures folder in a project", default "assets"), with relative links;
//   • Open, Save As and Export start in the project folder;
//   • File → Info → Project folder shows it, with Set…, Open, Collect pictures and Remove.
// Collect pictures (also without a project) copies pictures the document links to from elsewhere into the pictures
// folder and rewrites the links.
(function () {
  'use strict';
  const app = window.app, mk = app.mk;
  const toast = (m, o) => app.ui?.toast?.(m, o);

  const isAbs = p => /^([A-Za-z]:[\\/]|[\\/]{2}|\/)/.test(String(p || ''));
  const dirOf = p => String(p || '').replace(/[\\/][^\\/]*$/, '');
  const winLike = p => /^[A-Za-z]:|\\/.test(String(p || ''));
  function norm(p) {
    const s = String(p).replace(/\\/g, '/'); const lead = /^[A-Za-z]:\//.test(s) ? s.slice(0, 3) : s.startsWith('//') ? '//' : s.startsWith('/') ? '/' : '';
    const out = [];
    for (const seg of s.slice(lead.length).split('/')) { if (!seg || seg === '.') continue; if (seg === '..') { if (out.length && out[out.length - 1] !== '..') out.pop(); else if (!lead) out.push('..'); } else out.push(seg); }
    return lead + out.join('/');
  }
  const native = (p, like) => (winLike(like) ? String(p).replace(/\//g, '\\') : String(p));
  function resolve(base, rel) { return isAbs(rel) ? native(norm(rel), rel) : native(norm(String(base).replace(/\\/g, '/') + '/' + String(rel)), base); }
  function relative(fromDir, to) {
    const a = norm(fromDir).split('/'), b = norm(to).split('/');
    if (a[0].toLowerCase() !== b[0].toLowerCase()) return null; // another drive (C: and D:): keep it absolute
    let i = 0; const eq = (x, y) => (winLike(fromDir) ? x.toLowerCase() === y.toLowerCase() : x === y);
    while (i < a.length && i < b.length && eq(a[i], b[i])) i++;
    const up = a.slice(i).map(() => '..'), down = b.slice(i);
    return [...up, ...down].join('/') || '.';
  }
  function metaOf(doc) { try { return mk.frontMatter.parse(doc.text || '').meta || {}; } catch { return doc.meta || {}; } }
  /** The project folder of a document as an absolute path, or null. */
  function dirFor(doc) {
    if (!doc || doc.kind !== 'markdown') return null;
    const v = String(metaOf(doc).project || '').trim(); if (!v) return null;
    if (isAbs(v)) return native(norm(v), v);
    return doc.path ? resolve(dirOf(doc.path), v) : null;
  }
  const assetsName = () => String(app.settings.get('projectAssetsFolder', 'assets') || 'assets');
  function setMeta(doc, key, value) {
    const meta = { ...metaOf(doc) };
    if (value == null || value === '') delete meta[key]; else meta[key] = value;
    doc.setText(mk.frontMatter.write(doc.text || '', meta), 'project');
    try { app.editors.active()?.refresh?.(); } catch {}
  }
  async function setFolder(doc = app.docs.active()) {
    if (!doc || doc.kind !== 'markdown' || doc.readOnly) { toast(app.t('Switch to a Markdown document to give it a project folder.'), { kind: 'info' }); return false; }
    let f = null;
    try { f = await mk.invoke('pick-folder', { title: app.t('Choose the project folder'), defaultPath: dirFor(doc) || (doc.path ? dirOf(doc.path) : undefined) }); } catch (e) { app.ui.fail?.(e); return false; }
    if (!f) return false;
    const rel = doc.path ? relative(dirOf(doc.path), f) : null;
    setMeta(doc, 'project', rel != null ? rel : f.replace(/\\/g, '/'));
    toast(app.t('Pictures you add now go to {folder}.', { folder: resolve(f, assetsName()) }), { kind: 'ok', actions: [{ label: app.t('Collect pictures'), run: () => collect(doc) }] });
    app.events.emit('project:changed', { doc });
    return true;
  }
  function clearFolder(doc = app.docs.active()) { if (!doc || !dirFor(doc) && !metaOf(doc).project) return false; setMeta(doc, 'project', null); app.events.emit('project:changed', { doc }); return true; }
  async function openFolder(doc = app.docs.active()) { const d = dirFor(doc); if (!d) { toast(app.t('This document has no project folder yet. Set one in File → Info.'), { kind: 'info', actions: [{ label: app.t('Set project folder…'), run: () => setFolder(doc) }] }); return false; } await mk.invoke('open-folder', d); return true; }
  async function collect(doc = app.docs.active()) {
    if (!doc || doc.kind !== 'markdown') return null;
    if (!doc.path) { toast(app.t('Save the document first, then collect its pictures.'), { kind: 'info', actions: [{ label: app.t('Save As…'), run: () => app.commands.run('file.saveAs') }] }); return null; }
    let r;
    try { r = await mk.invoke('collect-assets', { text: doc.text, docPath: doc.path, projectDir: dirFor(doc), assetsName: assetsName() }); }
    catch (e) { app.ui.fail?.(e, { lead: app.t('Check that the project folder still exists, then try again.') }); return null; }
    if (r.text !== doc.text) doc.setText(r.text, 'project');
    const msg = r.copied ? app.tn('{count} pictures copied into {folder}.', r.copied, { folder: r.folder }) : app.t('Every picture is in {folder} already.', { folder: r.folder });
    toast(msg + (r.missing ? ' ' + app.tn('{count} pictures could not be found.', r.missing) : ''), { kind: r.missing ? 'warn' : 'ok', actions: r.missing ? [{ label: app.t('Find missing pictures'), run: () => app.commands.run('pictures.findMissing') }] : [] });
    return r;
  }
  /** Where Open, Save As and Export start for this document (its project folder), or null. */
  const startFolder = doc => dirFor(doc || app.docs.active());

  const C = (id, def) => app.commands.register(id, { category: app.tm('File'), ...def });
  C('file.setProjectFolder', { label: app.tm('Set project folder…'), icon: 'folder', description: app.tm('Choose a working folder for this document’s project. Pictures you add are saved there, and Open and Save As start there.'), run: () => setFolder() });
  C('file.openProjectFolder', { label: app.tm('Open project folder'), icon: 'open', description: app.tm('Open this document’s project folder in your file manager.'), run: () => openFolder(), isEnabled: () => !!dirFor(app.docs.active()) });
  C('file.clearProjectFolder', { label: app.tm('Remove project folder'), icon: 'x', description: app.tm('Stop using a project folder for this document. Its files stay where they are.'), run: () => clearFolder(), isEnabled: () => !!metaOf(app.docs.active() || {}).project });
  C('file.collectPictures', { label: app.tm('Collect pictures into the pictures folder'), icon: 'image', description: app.tm('Copy pictures this document links to from other folders into its pictures folder, and update the links.'), run: () => collect() });

  // File → Info card
  function infoCard(doc, redraw) {
    const card = document.createElement('section'); card.className = 'rui-card mk-proj-card';
    const d = dirFor(doc), raw = String(metaOf(doc).project || '');
    const head = document.createElement('div'); head.className = 'rui-sec'; head.textContent = app.t('Project folder'); card.append(head);
    const p = document.createElement('p'); p.className = 'rui-note';
    if (d) { const c = document.createElement('code'); c.dir = 'ltr'; c.textContent = d; p.append(c, document.createElement('br'), document.createTextNode(app.t('Pictures you add go to its “{name}” folder.', { name: assetsName() }))); }
    else if (raw && !doc.path) p.textContent = app.t('Save the document to use its project folder ({folder}).', { folder: raw });
    else p.textContent = app.t('Give this document a working folder: pictures you add are saved there, and Open and Save As start there.');
    card.append(p);
    const row = document.createElement('div'); row.className = 'mk-proj-acts';
    const btn = (label, fn, primary) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (primary ? ' primary' : ''); b.textContent = label; b.addEventListener('click', async () => { await fn(); redraw?.(); }); row.append(b); };
    btn(d ? app.t('Change…') : app.t('Set project folder…'), () => setFolder(doc), !d);
    if (d) { btn(app.t('Open@@verb'), () => openFolder(doc)); btn(app.t('Remove@@verb'), () => clearFolder(doc)); }
    btn(app.t('Collect pictures'), () => collect(doc));
    card.append(row);
    // the name of the pictures folder inside a project
    const lab = document.createElement('label'); lab.className = 'mk-proj-sub';
    const inp = document.createElement('input'); inp.className = 'rui-in'; inp.value = assetsName(); inp.spellcheck = false; inp.dir = 'ltr';
    inp.addEventListener('change', () => { const v = inp.value.trim().replace(/[<>:"|?*]/g, '') || 'assets'; inp.value = v; app.settings.set('projectAssetsFolder', v); });
    lab.append(document.createTextNode(app.t('Pictures folder in a project')), inp);
    card.append(lab);
    return card;
  }
  const st = document.createElement('style'); st.textContent = '.mk-proj-card .mk-proj-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.mk-proj-card .mk-proj-sub{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:12px;color:var(--text-2)}.mk-proj-card .mk-proj-sub .rui-in{width:140px}.mk-proj-card code{font-size:12px;word-break:break-all;unicode-bidi:isolate}'; document.head.append(st);

  app.project = { dirFor, setFolder, clearFolder, openFolder, collect, startFolder, infoCard, assetsName, _relative: relative, _resolve: resolve };

  // ---------- tests ----------
  const A = app.assert || ((c, m) => { if (!c) throw new Error(m); });
  app.tests?.register?.('project: folder paths resolve and stay relative; pictures go to the project folder; Collect pictures copies and relinks', async () => {
    A(relative('C:\\Docs\\Paper', 'C:\\Docs\\River study') === '../River study', 'relative on one drive: ' + relative('C:\\Docs\\Paper', 'C:\\Docs\\River study'));
    A(relative('C:\\Docs', 'D:\\Data') === null, 'another drive stays absolute');
    A(resolve('C:\\Docs\\Paper', '../River study') === 'C:\\Docs\\River study', 'resolve: ' + resolve('C:\\Docs\\Paper', '../River study'));
    A(relative('/home/a/paper', '/home/a/paper/proj') === 'proj' && resolve('/home/a/paper', 'proj/../x') === '/home/a/paper/x', 'posix paths');
    const rec = String(await mk.invoke('recovery-dir')).replace(/[\\/][^\\/]*$/, '');
    const sep = rec.includes('\\') ? '\\' : '/';
    const docPath = [rec, 'project smoke', 'paper', 'paper.md'].join(sep), projDir = [rec, 'project smoke', 'River study'].join(sep);
    const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const rel = await mk.invoke('save-asset', { docPath, name: 'flume photo.png', data: PNG, projectDir: projDir, assetsName: 'figures' });
    A(rel === '../River%20study/figures/flume-photo.png', 'picture saved in the project and linked relatively: ' + rel);
    // a picture elsewhere (the document's own assets/) is collected into the project
    const other = await mk.invoke('save-asset', { docPath, name: 'old.png', data: PNG });
    A(other === 'assets/old.png', 'without a project: assets/ next to the document');
    const text = `---\nproject: ../River study\n---\n\n![Flume](${other})\n\n![Web](https://example.com/x.png)\n`;
    const r = await mk.invoke('collect-assets', { text, docPath, projectDir: projDir, assetsName: 'figures' });
    A(r.copied === 1 && /\.\.\/River%20study\/figures\/old\.png/.test(r.text) && /https:\/\/example\.com\/x\.png/.test(r.text), 'collected and relinked: ' + JSON.stringify(r));
    const r2 = await mk.invoke('collect-assets', { text: r.text, docPath, projectDir: projDir, assetsName: 'figures' });
    A(r2.copied === 0 && r2.text === r.text, 'collecting again changes nothing');
    const doc = { kind: 'markdown', path: docPath, text };
    A(dirFor(doc) === projDir, 'dirFor reads the front matter: ' + dirFor(doc));
  });
})();
