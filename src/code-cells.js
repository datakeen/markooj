// Markooj — run code blocks in a document (PLAN-v6 item 96): every ```python (and ```javascript) block on the page gets a
// ▶ Run button; its output shows under it, matplotlib plots included. Python blocks of one document share their
// variables, in the order they run, like notebook cells (Restart Python forgets them). numpy, matplotlib and the
// other packages in the Python feature load by themselves when a block imports them.
// Code that came with a document runs only after a yes (developer.js trustDocument). Outputs are shown, not saved:
// "Insert output" writes the text as a ```text block, or the plot as a picture, under the code.
(function () {
  'use strict';
  const app = window.app, mk = app.mk;
  const D = () => app.developer;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LANG = { python: 'python', py: 'python', javascript: 'js', js: 'js' };
  const namespaces = new Map(); // doc id → Python globals
  const outputs = new Map(); // doc id + code → {lines, figs, ok}, so a redrawn page shows them again
  const keyOf = (doc, code) => (doc?.id || '') + '\u0001' + code;

  // matplotlib draws into pictures (no window), and every open figure comes back as a PNG after a run
  const PY_HELP = String.raw`
import os as _os
_os.environ.setdefault('MPLBACKEND', 'AGG')
def _mk_figures():
    import sys
    if 'matplotlib.pyplot' not in sys.modules:
        return []
    import matplotlib.pyplot as _plt, io as _io, base64 as _b64, warnings as _w
    out = []
    with _w.catch_warnings():
        _w.simplefilter('ignore')  # matplotlib's own deprecation notes are not the user's business
        for n in _plt.get_fignums():
            b = _io.BytesIO()
            _plt.figure(n).savefig(b, format='png', dpi=150, bbox_inches='tight')
            out.append(_b64.b64encode(b.getvalue()).decode())
        _plt.close('all')
    return out
`;
  async function pyNamespace(doc) {
    const p = await D().loadPython();
    let ns = namespaces.get(doc.id);
    if (!ns) { ns = p.toPy({}); ns.set('__name__', '__main__'); p.runPython('from markooj import *\n' + PY_HELP, { globals: ns }); namespaces.set(doc.id, ns); }
    return { p, ns };
  }
  /** Runs one block → {ok, lines:[[kind, text]], figs:[base64 png]} */
  async function runCode(doc, code, lang) {
    const lines = [], sink = (k, t) => lines.push([k, String(t)]);
    if (lang === 'js') { const r = await D().runJavaScript(code, { sink }); return { ok: r.ok, lines, figs: [] }; }
    const { p, ns } = await pyNamespace(doc);
    try { await p.loadPackagesFromImports(code, { messageCallback: () => {}, errorCallback: m => console.warn('packages:', m) }); } catch (e) { console.warn(e); }
    const r = await D().runMacro({ name: 'cell', lang: 'python', code }, { sink, py: { globals: ns, filename: 'cell.py', echoResult: true } });
    let figs = [];
    try { const f = ns.get('_mk_figures'); const res = f(); figs = res.toJs ? res.toJs() : res; res.destroy?.(); f.destroy?.(); }
    catch (e) { lines.push(['err', app.t('The plot could not be drawn: {reason}', { reason: String(e.message || e).split('\n').filter(Boolean).pop() })]); }
    return { ok: r.ok, lines, figs: [...(figs || [])] };
  }

  // ---------- the page ----------
  function langOf(pre) { return LANG[String(pre.getAttribute('data-lang') || '').toLowerCase()] || null; }
  function decorate(page, doc) {
    if (!page || !doc || doc.kind !== 'markdown' || app.settings.get('codeCells', true) === false) return;
    for (const pre of page.querySelectorAll('pre.hljs[data-lang]')) {
      const lang = langOf(pre); if (!lang || pre.closest('[data-mk-ui]') || pre.previousElementSibling?.classList?.contains('mk-cell-bar')) continue;
      const code = pre.querySelector('code')?.textContent ?? pre.textContent;
      const bar = document.createElement('div'); bar.className = 'mk-cell-bar'; bar.setAttribute('data-mk-ui', ''); bar.contentEditable = 'false';
      bar.innerHTML = `<button type="button" class="mk-cell-run" title="${esc(app.t('Run this code (Shift+Enter in the block)'))}">▶ ${esc(app.t('Run@@macro'))}</button><span class="mk-cell-lang">${lang === 'js' ? 'JavaScript' : 'Python'}</span>`;
      pre.before(bar);
      bar.querySelector('.mk-cell-run').addEventListener('mousedown', e => e.preventDefault());
      bar.querySelector('.mk-cell-run').addEventListener('click', () => runBlock(pre, doc));
      const prev = outputs.get(keyOf(doc, code)); if (prev) showOutput(pre, doc, prev);
    }
  }
  function outBox(pre) {
    let box = pre.nextElementSibling;
    if (!box || !box.classList.contains('mk-cell-out')) { box = document.createElement('div'); box.className = 'mk-cell-out'; box.setAttribute('data-mk-ui', ''); box.contentEditable = 'false'; pre.after(box); }
    return box;
  }
  function showOutput(pre, doc, r) {
    const box = outBox(pre);
    if (r.busy) { box.innerHTML = `<div class="mk-cell-busy">${esc(D()?.pythonReady ? app.t('Running…') : app.t('Starting Python… (the first time takes a few seconds)'))}</div>`; return; }
    box.innerHTML = r.lines.map(([k, t]) => `<div class="mk-cell-line ${esc(k)}">${esc(t)}</div>`).join('') + (r.figs.length ? '<div class="mk-cell-figs"></div>' : '')
      + `<div class="mk-cell-acts"><button type="button" data-a="insert">${esc(app.t('Insert output'))}</button><button type="button" data-a="clear">${esc(app.t('Clear'))}</button></div>`;
    // the plots live in a sealed-off part of the box: the Word-mode editor treats a new picture on its page as pasted
    const figBox = box.querySelector('.mk-cell-figs');
    if (figBox) figBox.attachShadow({ mode: 'open' }).innerHTML = '<style>img{display:block;max-width:100%;margin:6px 0;background:#fff;border-radius:6px}</style>' + r.figs.map(b => `<img alt="" src="data:image/png;base64,${b}">`).join('');
    if (!r.lines.length && !r.figs.length) box.insertAdjacentHTML('afterbegin', `<div class="mk-cell-line info">${esc(app.t('Done, with no output.'))}</div>`);
    box.querySelector('[data-a="clear"]').addEventListener('click', () => { outputs.delete(keyOf(doc, r.code)); box.remove(); });
    box.querySelector('[data-a="insert"]').addEventListener('click', () => insertOutput(doc, r));
  }
  async function runBlock(pre, doc) {
    const code = pre.querySelector('code')?.textContent ?? pre.textContent, lang = langOf(pre);
    if (!(await D().trustDocument(doc))) return null;
    showOutput(pre, doc, { busy: true });
    let r;
    try { r = await runCode(doc, code, lang); }
    catch (e) { r = { ok: false, lines: [['err', e.pyFeature || e.pyMissing ? app.t('Install Python from File → Options → Features to run code blocks.') : e.message]], figs: [] }; }
    r.code = code; outputs.set(keyOf(doc, code), r);
    if (pre.isConnected) showOutput(pre, doc, r);
    return r;
  }
  async function runAll(page = document.querySelector('#editorHost .mk-page')) {
    const doc = app.docs.active(); if (!page || !doc) return 0;
    let n = 0;
    for (const pre of [...page.querySelectorAll('pre.hljs[data-lang]')].filter(langOf)) { const r = await runBlock(pre, doc); if (!r) break; n++; if (!r.ok) break; }
    return n;
  }
  function restart(doc = app.docs.active()) { const ns = doc && namespaces.get(doc.id); if (ns) { try { ns.destroy?.(); } catch {} namespaces.delete(doc.id); } for (const k of [...outputs.keys()]) if (k.startsWith((doc?.id || '') + '\u0001')) outputs.delete(k); document.querySelectorAll('.mk-cell-out').forEach(x => x.remove()); app.ui?.toast?.(app.t('Python starts fresh for this document: earlier variables are gone.'), { kind: 'info' }); }
  // the output written into the document, under its code block
  async function insertOutput(doc, r) {
    const text = doc.text, fence = /(^|\n)(```+|~~~+)[ \t]*\{?\.?(?:python|py|javascript|js)\b[^\n]*\n([\s\S]*?)\n\2[ \t]*(?=\n|$)/g; let m, at = -1;
    while ((m = fence.exec(text))) if (m[3].replace(/\s+$/, '') === r.code.replace(/\s+$/, '')) { at = m.index + m[0].length; break; }
    if (at < 0) { app.ui?.toast?.(app.t('Markooj could not find this code block in the text. Save, then try again.'), { kind: 'warn' }); return false; }
    let add = '';
    const txt = r.lines.filter(([k]) => k !== 'info').map(([, t]) => t).join('\n').trim();
    if (txt) add += '\n\n```text\n' + txt + '\n```';
    for (const [i, b] of r.figs.entries()) {
      let link; try { link = await mk.invoke('save-asset', { docPath: doc.path || null, name: `plot-${i + 1}.png`, data: b, projectDir: app.project?.dirFor?.(doc) || null, assetsName: app.project?.assetsName?.() }); } catch { link = 'data:image/png;base64,' + b; }
      add += `\n\n![${app.t('Plot from the code above')}](${link})`;
    }
    if (!add) return false;
    doc.setText(text.slice(0, at) + add + text.slice(at), 'cells');
    try { app.editors.active()?.refresh?.(); } catch {}
    return true;
  }
  app.hooks?.postRender?.((el, doc) => decorate(el, doc || app.docs.active()));

  const st = document.createElement('style');
  st.textContent = '.mk-cell-bar{display:flex;align-items:center;gap:8px;margin:10px 0 -6px;font:12px var(--font,system-ui);user-select:none}.mk-cell-run{border:.5px solid var(--line);background:var(--surface);color:var(--accent);border-radius:7px;padding:2px 10px;font:inherit;font-weight:600;cursor:pointer}.mk-cell-run:hover{background:var(--accent-soft)}.mk-cell-lang{color:var(--text-3)}.mk-cell-out{margin:-4px 0 12px;padding:8px 12px;border-inline-start:3px solid var(--accent-ring);background:var(--hover);border-radius:0 8px 8px 0;font:12.5px/1.5 var(--mono,ui-monospace,monospace);white-space:pre-wrap;user-select:text}.mk-cell-line.err{color:#c0392b}.mk-cell-line.info,.mk-cell-busy{color:var(--text-2)}.mk-cell-fig{display:block;max-width:100%;margin:6px 0;background:#fff;border-radius:6px}.mk-cell-acts{display:flex;gap:6px;margin-top:6px;font-family:var(--font,system-ui)}.mk-cell-acts button{border:.5px solid var(--line);background:var(--surface);color:var(--text);border-radius:6px;padding:2px 8px;font:12px var(--font,system-ui);cursor:pointer}@media print{.mk-cell-bar,.mk-cell-out{display:none}}';
  document.head.append(st);

  const C = (id, def) => app.commands.register(id, { category: app.tm('Developer'), ...def });
  C('code.runAll', { label: app.tm('Run all code blocks'), icon: 'dev-run', description: app.tm('Run every Python and JavaScript code block of the document from the top; Python blocks share their variables.'), run: () => runAll() });
  C('code.restart', { label: app.tm('Restart Python for this document'), icon: 'dev-stop', description: app.tm('Forget the variables of this document’s code blocks and their outputs.'), run: () => restart() });
  try { app.ribbon.addGroup('developer', { id: 'dev-cells', label: app.tm('Code blocks'), order: 22, items: [{ type: 'big', command: 'code.runAll', label: app.tm('Run all'), icon: 'dev-run' }, { type: 'small', command: 'code.restart', label: app.tm('Restart'), icon: 'dev-stop', showLabel: true }] }); } catch {}
  /** for the playground: packages from the code's imports, matplotlib without windows, and the plots after a run */
  async function prepare(p, ns, code) { p.runPython(PY_HELP, { globals: ns }); try { await p.loadPackagesFromImports(code, { messageCallback: () => {}, errorCallback: m => console.warn('packages:', m) }); } catch (e) { console.warn(e); } }
  function figures(ns) { try { const f = ns.get('_mk_figures'); const res = f(); const out = [...(res.toJs ? res.toJs() : res)]; res.destroy?.(); f.destroy?.(); return out; } catch { return []; } }
  app.codeCells = { runCode, runBlock, runAll, restart, decorate, insertOutput, prepare, figures };

  // ---------- tests ----------
  const A = app.assert || ((c, m) => { if (!c) throw new Error(m); });
  app.tests?.register?.('code blocks: Run shows output, blocks share variables, numpy and matplotlib work, Insert output writes it', async () => {
    try { await D().loadPython(); } catch { return; }
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const text = '# Cells\n\n```python\nimport numpy as np\ndepths = np.array([0.5, 1.0, 1.5])\nprint("mean depth", depths.mean())\n```\n\n```python\nimport matplotlib.pyplot as plt\nplt.plot(depths, 3 * depths)\nplt.xlabel("y (m)")\nlen(depths)\n```\n';
    const m0 = app.mode, prev = app.docs.active();
    const d = app.docs.create({ text, title: 'Cells test' });
    const t0 = D().trustDocument; D().trustDocument = async () => true;
    try {
      app.setMode('word'); await sleep(500);
      const page = document.querySelector('#editorHost .mk-page');
      const bars = page.querySelectorAll('.mk-cell-bar'); A(bars.length === 2, 'two Run buttons: ' + bars.length);
      const n = await runAll(page); A(n === 2, 'both blocks ran');
      for (let i = 0; i < 50 && page.querySelectorAll('.mk-cell-out').length < 2; i++) await sleep(100);
      const outs = page.querySelectorAll('.mk-cell-out');
      A(/mean depth 1\.0/.test(outs[0].textContent), 'numpy output: ' + outs[0].textContent.slice(0, 80));
      A(outs[1].querySelector('.mk-cell-figs')?.shadowRoot?.querySelector('img') && outs[1].querySelector('.mk-cell-line')?.textContent === '3', 'the plot and the last value (shared variable): ' + outs[1].textContent.slice(0, 80));
      try { await mk.invoke('smoke-shot', 'code-cells'); } catch {}
      outs[1].querySelector('[data-a="insert"]').click(); await sleep(400);
      A(/```text\n3\n```/.test(d.text) && /!\[Plot from the code above\]\(data:image\/png;base64,/.test(d.text), 'output written under the block: ' + JSON.stringify(d.text.slice(-200)));
    } finally { D().trustDocument = t0; restart(d); await app.docs.close(d.id, { force: true }); if (prev && app.docs.get(prev.id)) app.docs.activate(prev.id); app.setMode(m0); await sleep(150); }
  });
})();
