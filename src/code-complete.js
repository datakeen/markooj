// Markooj — code completion for Python and JavaScript (PLAN-v6 item 96): the macro editor, the Python console and the
// Python playground. One popup for both languages:
//   • Python asks Python itself (Pyodide, when it is running): names in scope, members after a dot (dir()),
//     signatures (inspect.signature) and the first line of each docstring. Before Python has started, keywords,
//     built-ins and the names defined in the code are offered.
//   • JavaScript offers keywords, the macro names (doc, docs, ui, run …), common built-ins, names defined in the code,
//     and the members of known objects after a dot (Math., JSON., doc. …) with their parameters.
// Keys: the list opens by itself after a dot or two letters, Ctrl+Space opens it any time, Up/Down pick, Tab or Enter
// insert, Esc closes. Brackets and quotes close themselves, and typing the closing one steps over it.
(function () {
  'use strict';
  const app = window.app;

  const PY_KEYWORDS = ['False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield', 'match', 'case'];
  const PY_BUILTINS = ['abs', 'all', 'any', 'bin', 'bool', 'chr', 'dict', 'dir', 'divmod', 'enumerate', 'filter', 'float', 'format', 'frozenset', 'getattr', 'hasattr', 'hex', 'input', 'int', 'isinstance', 'iter', 'len', 'list', 'map', 'max', 'min', 'next', 'oct', 'open', 'ord', 'pow', 'print', 'range', 'repr', 'reversed', 'round', 'set', 'setattr', 'slice', 'sorted', 'str', 'sum', 'tuple', 'type', 'zip', 'Exception', 'ValueError', 'TypeError', 'KeyError', 'IndexError', 'ZeroDivisionError'];
  const JS_KEYWORDS = ['async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'default', 'delete', 'do', 'else', 'export', 'extends', 'false', 'finally', 'for', 'function', 'if', 'import', 'in', 'instanceof', 'let', 'new', 'null', 'of', 'return', 'static', 'super', 'switch', 'this', 'throw', 'true', 'try', 'typeof', 'undefined', 'var', 'void', 'while', 'yield'];
  const JS_GLOBALS = ['Math', 'JSON', 'Object', 'Array', 'String', 'Number', 'Boolean', 'Date', 'RegExp', 'Map', 'Set', 'Promise', 'Intl', 'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'setTimeout', 'clearTimeout', 'encodeURIComponent', 'decodeURIComponent'];

  // ---------- Python: ask Python ----------
  const PY_HELPER = String.raw`
def _mk_complete(src, ns=None, limit=80):
    import re, keyword, builtins, inspect, json
    line = src[src.rfind('\n') + 1:]
    code_part = re.sub(r'("[^"\n]*"|\'[^\'\n]*\')', '""', line)
    if '#' in code_part:
        return json.dumps({'from': 0, 'items': []})
    m = re.search(r'((?:[A-Za-z_]\w*\.)*)([A-Za-z_]\w*|)$', line)
    base, prefix = m.group(1).rstrip('.'), m.group(2)
    scope = ns
    if scope is None or type(scope).__name__ in ('JsNull', 'JsProxy'):
        scope = {}
        try:
            exec('from markooj import *', scope)
        except Exception:
            pass
        for l in src.split('\n'):
            if re.match(r'\s*(import|from)\s+[\w.]+', l):
                try:
                    exec(l.strip(), scope)
                except Exception:
                    pass
    names, obj, own = [], None, {}
    for d in re.finditer(r'^\s*def\s+(\w+)\s*\(([^)]*)\)', src, re.M):
        own[d.group(1)] = ('function', '(' + ' '.join(d.group(2).split()) + ')')
    for d in re.finditer(r'^\s*class\s+(\w+)', src, re.M):
        own[d.group(1)] = ('class', '')
    if base:
        try:
            obj = eval(base, dict(scope) if not isinstance(scope, dict) else scope)
        except Exception:
            return json.dumps({'from': len(prefix), 'items': []})
        names = dir(obj)
    else:
        found = set(re.findall(r'^\s*(?:def|class)\s+(\w+)', src, re.M))
        found |= set(re.findall(r'^\s*(\w+)\s*(?:,\s*\w+\s*)*=[^=]', src, re.M))
        found |= set(re.findall(r'\bfor\s+(\w+)\s+in\b', src))
        found |= set(re.findall(r'\bas\s+(\w+)', src))
        found |= set(re.findall(r'^\s*import\s+(\w+)', src, re.M))
        try:
            keys = list(scope.keys())
        except Exception:
            keys = []
        names = list(keyword.kwlist) + [n for n in dir(builtins) if not n.startswith('_')] + keys + sorted(found)
    low = prefix.lower()
    seen, picked = set(), []
    for n in names:
        if n in seen or not n.lower().startswith(low):
            continue
        if n.startswith('_') and not prefix.startswith('_'):
            continue
        if n == prefix:
            continue
        seen.add(n)
        picked.append(n)
    picked.sort(key=lambda n: (not n.startswith(prefix), n not in own, n.startswith('_'), n.lower()))
    out = []
    for n in picked[:limit]:
        kind, sig, doc = 'name', '', ''
        if keyword.iskeyword(n) or n in ('match', 'case'):
            kind = 'keyword'
        elif not base and n in own and n not in scope:
            kind, sig = own[n]
        else:
            try:
                v = getattr(obj, n) if base else (scope[n] if n in scope else getattr(builtins, n))
                if inspect.isclass(v):
                    kind = 'class'
                elif inspect.ismodule(v):
                    kind = 'module'
                elif callable(v):
                    kind = 'function'
                else:
                    kind = 'value'
                if callable(v):
                    try:
                        sig = str(inspect.signature(v))
                    except Exception:
                        sig = '(…)'
                d = inspect.getdoc(v) if (callable(v) or inspect.ismodule(v)) else ''
                doc = (d or '').strip().split('\n')[0][:160]
            except Exception:
                pass
        out.append({'name': n, 'kind': kind, 'sig': sig, 'doc': doc})
    return json.dumps({'from': len(prefix), 'items': out})
_mk_complete
`;
  let pyFn = null;
  function pyComplete(py, before, ns) {
    try {
      if (!pyFn) pyFn = py.runPython(PY_HELPER);
      const r = JSON.parse(String(pyFn(before, ns || undefined)));
      return r && Array.isArray(r.items) ? r : null;
    } catch (e) { console.warn('complete: python', e); return null; }
  }
  // before Python starts (or when it is not installed): keywords, built-ins and the names in the code
  function pyStatic(before, all) {
    const line = before.slice(before.lastIndexOf('\n') + 1);
    if (/#/.test(line.replace(/("[^"\n]*"|'[^'\n]*')/g, '""'))) return { from: 0, items: [] };
    const m = /((?:[A-Za-z_]\w*\.)*)([A-Za-z_]\w*|)$/.exec(line);
    if (m[1]) return { from: m[2].length, items: [] };
    const found = new Set();
    for (const r of [/^\s*(?:def|class)\s+(\w+)/gm, /^\s*(\w+)\s*=[^=]/gm, /\bfor\s+(\w+)\s+in\b/g, /\bas\s+(\w+)/g, /^\s*import\s+(\w+)/gm]) for (const x of all.matchAll(r)) found.add(x[1]);
    const items = [...PY_KEYWORDS.map(n => ({ name: n, kind: 'keyword' })), ...PY_BUILTINS.map(n => ({ name: n, kind: /^[A-Z]/.test(n) ? 'class' : 'function' })), ...[...found].map(n => ({ name: n, kind: 'name' }))];
    return { from: m[2].length, items: filterSort(items, m[2]) };
  }

  // ---------- Python without running Python: the names of common libraries (data/py-vocab.json, made by
  // scripts/make-py-vocab.js) and the ones you learned (Learn a Python library), with the imports of the code:
  // "import numpy as np" makes np. list NumPy's names, "x = np.linspace(…)" makes x. list an array's methods.
  let vocab = null, vocabP = null;
  function loadVocab(force) {
    if (vocab && !force) return Promise.resolve(vocab);
    if (vocabP && !force) return vocabP;
    vocabP = (async () => {
      let mods = {};
      try { const j = await fetch(new URL('../data/py-vocab.json', location.href)).then(r => (r.ok ? r.json() : null)); if (j && j.modules) mods = { ...j.modules }; } catch {}
      try { const mine = await mk.invoke('py-vocab-list'); for (const [m, rows] of Object.entries(mine || {})) mods[m] = rows; } catch {}
      vocab = mods; vocabP = null;
      return vocab;
    })();
    return vocabP;
  }
  // what a call returns, for "x = np.linspace(…)"
  const RETURNS = [
    [/^numpy\.(array|asarray|zeros|ones|empty|full|eye|identity|linspace|logspace|arange|loadtxt|genfromtxt|zeros_like|ones_like|concatenate|stack|vstack|hstack|sqrt|exp|log|sin|cos|abs|diff|cumsum|where|polyfit|polyval|interp|gradient|trapezoid)$/, 'numpy.ndarray'],
    [/^numpy\.random\.\w+$/, 'numpy.ndarray'],
    [/^pandas\.(DataFrame|read_csv|read_excel|read_table|read_json|read_parquet|concat|merge|pivot_table)$/, 'pandas.DataFrame'],
    [/^pandas\.(Series|to_datetime|to_numeric)$/, 'pandas.Series'],
    [/^matplotlib\.pyplot\.figure$/, 'matplotlib.figure.Figure'],
    [/^matplotlib\.pyplot\.(gca|axes|subplot)$/, 'matplotlib.axes.Axes'],
  ];
  function pyScope(all) {
    const alias = new Map(), names = new Map(), types = new Map();
    for (const m of all.matchAll(/^[ \t]*import[ \t]+([^\n#]+)/gm)) for (const part of m[1].split(',')) {
      const x = /^\s*([\w.]+)(?:\s+as\s+(\w+))?\s*$/.exec(part); if (!x) continue;
      if (x[2]) alias.set(x[2], x[1]); else alias.set(x[1].split('.')[0], x[1].split('.')[0]);
    }
    for (const m of all.matchAll(/^[ \t]*from[ \t]+([\w.]+)[ \t]+import[ \t]+\(?([^\n#)]+)/gm)) for (const part of m[2].split(',')) {
      const x = /^\s*(\w+)(?:\s+as\s+(\w+))?\s*$/.exec(part); if (!x) continue;
      names.set(x[2] || x[1], m[1] + '.' + x[1]);
    }
    const full = p => { const [h, ...t] = p.split('.'); const head = alias.get(h) || names.get(h); return head ? [head, ...t].join('.') : null; };
    for (const m of all.matchAll(/^[ \t]*(\w+)[ \t]*=[ \t]*([\w.]+)[ \t]*\(/gm)) { const f = full(m[2]); const t = f && RETURNS.find(([re]) => re.test(f)); if (t) types.set(m[1], t[1]); }
    for (const m of all.matchAll(/^[ \t]*(\w+)[ \t]*,[ \t]*(\w+)[ \t]*=[ \t]*([\w.]+)\.subplots[ \t]*\(/gm)) { if ((full(m[3]) || '') === 'matplotlib.pyplot') { types.set(m[1], 'matplotlib.figure.Figure'); types.set(m[2], 'matplotlib.axes.Axes'); } }
    return { alias, names, types, full };
  }
  const ROW = ([name, kind, sig, doc]) => ({ name, kind: kind === 'value' ? 'name' : kind, sig: (sig || '').replace(/^\(self,?\s*/, '('), doc: doc || '' });
  /** {from, items} for Python from the vocabulary, or null when it has nothing to add */
  function pyVocab(before, all) {
    if (!vocab) { loadVocab(); return null; }
    const line = before.slice(before.lastIndexOf('\n') + 1);
    if (/#/.test(line.replace(/("[^"\n]*"|'[^'\n]*')/g, '""'))) return { from: 0, items: [] };
    const m = /((?:[A-Za-z_]\w*\.)*)([A-Za-z_]\w*|)$/.exec(line);
    const sc = pyScope(all);
    // "import sci…" and "from scipy import opt…": module names
    const imp = /^\s*(?:import|from)\s+([\w.]*)$/.exec(line);
    if (imp) {
      const typed = imp[1], dot = typed.lastIndexOf('.'), head = typed.slice(0, dot + 1), pre = typed.slice(dot + 1);
      const mods = [...new Set(Object.keys(vocab).filter(k => k.startsWith(head) && !/\.[A-Z]/.test(k)).map(k => k.slice(head.length).split('.')[0]))];
      return { from: pre.length, items: filterSort(mods.map(n => ({ name: n, kind: 'module' })), pre) };
    }
    const fromImp = /^\s*from\s+([\w.]+)\s+import\s+(?:[\w\s,]*,\s*)?(\w*)$/.exec(line);
    if (fromImp && vocab[fromImp[1]]) return { from: fromImp[2].length, items: filterSort(vocab[fromImp[1]].map(ROW), fromImp[2]) };
    if (m[1]) {
      const base = m[1].slice(0, -1), segs = base.split('.');
      let p = sc.types.get(segs[0]) || sc.full(segs[0]);
      if (!p) return { from: m[2].length, items: [] };
      for (const s of segs.slice(1)) p = p + '.' + s;
      // a name from a module that is a class with its own list (pandas.DataFrame) or a submodule
      if (vocab[p]) return { from: m[2].length, items: filterSort(vocab[p].map(ROW), m[2]) };
      const top = p.split('.')[0];
      if (sc.alias.has(segs[0]) || sc.names.has(segs[0]) || vocab[top]) {
        return { from: m[2].length, items: [{ name: app.t('Learn the names of {module}…', { module: p }), kind: 'learn', module: p, sig: '', doc: app.t('Markooj reads the library with the Python feature and remembers its names for completion.') }] };
      }
      return { from: m[2].length, items: [] };
    }
    const own = pyStatic(before, all).items;
    const extra = [...sc.alias.keys()].map(n => ({ name: n, kind: 'module', doc: sc.alias.get(n) }))
      .concat([...sc.names.entries()].map(([n, f]) => { const mod = f.slice(0, f.lastIndexOf('.')), row = (vocab[mod] || []).find(r => r[0] === f.slice(f.lastIndexOf('.') + 1)); return row ? { ...ROW(row), name: n } : { name: n, kind: 'name' }; }));
    return { from: m[2].length, items: filterSort(own.concat(extra), m[2]) };
  }
  /** the code block around the cursor in Markdown: {lang, before, all} (lang '' for a block without a name) or null */
  function fenceAt(text, pos) {
    const before = text.slice(0, pos);
    const fences = [...before.matchAll(/^[ \t]*(```|~~~)[ \t]*([\w+-]*)[^\n]*$/gm)];
    if (fences.length % 2 === 0) return null;
    const open = fences[fences.length - 1];
    const start = open.index + open[0].length + 1;
    const rest = text.slice(start); const close = /^[ \t]*(```|~~~)[ \t]*$/m.exec(rest);
    return { lang: (open[2] || '').toLowerCase(), before: text.slice(start, pos), all: close ? rest.slice(0, close.index) : rest };
  }
  const PY_FENCE = new Set(['', 'python', 'py', 'python3', 'ipython']);
  const JS_FENCE = new Set(['js', 'javascript', 'node', 'mjs']);

  // ---------- JavaScript ----------
  function jsParams(fn) {
    try {
      const s = Function.prototype.toString.call(fn);
      const m = /^[^(]*\(([^)]*)\)/.exec(s) || /^\s*(\w+)\s*=>/.exec(s);
      return m ? '(' + m[1].replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim() + ')' : '()';
    } catch { return '()'; }
  }
  function membersOf(o) {
    const out = new Set();
    for (let p = o, depth = 0; p && p !== Object.prototype && p !== Function.prototype && depth < 4; p = Object.getPrototypeOf(p), depth++) {
      for (const k of Object.getOwnPropertyNames(p)) if (k !== 'constructor' && !/^\d/.test(k)) out.add(k);
    }
    return [...out];
  }
  function jsComplete(before, all, roots, docs) {
    const line = before.slice(before.lastIndexOf('\n') + 1);
    if (/\/\//.test(line.replace(/("[^"\n]*"|'[^'\n]*'|`[^`\n]*`)/g, '""'))) return { from: 0, items: [] };
    const m = /((?:[A-Za-z_$][\w$]*\.)*)([A-Za-z_$][\w$]*|)$/.exec(line);
    const base = m[1].replace(/\.$/, ''), prefix = m[2];
    let items = [];
    if (base) {
      const path = base.split('.'); let o;
      if (Object.prototype.hasOwnProperty.call(roots, path[0])) o = roots[path[0]];
      else if (JS_GLOBALS.includes(path[0])) o = window[path[0]];
      else return { from: prefix.length, items: [] };
      try { for (const k of path.slice(1)) o = o == null ? undefined : o[k]; } catch { o = undefined; }
      if (o == null || (typeof o !== 'object' && typeof o !== 'function')) return { from: prefix.length, items: [] };
      items = membersOf(o).filter(k => !k.startsWith('_')).map(k => {
        let v; try { v = o[k]; } catch {}
        const fn = typeof v === 'function';
        return { name: k, kind: fn ? (/^[A-Z]/.test(k) ? 'class' : 'function') : 'value', sig: fn ? jsParams(v) : '', doc: docs[base + '.' + k] || '' };
      });
    } else {
      const found = new Set();
      for (const r of [/\b(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/g, /\(([A-Za-z_$][\w$]*)\)\s*=>/g, /\b([A-Za-z_$][\w$]*)\s*=>/g]) for (const x of all.matchAll(r)) found.add(x[1]);
      items = [
        ...JS_KEYWORDS.map(n => ({ name: n, kind: 'keyword' })),
        ...Object.keys(roots).map(n => ({ name: n, kind: typeof roots[n] === 'function' ? 'function' : 'value', sig: typeof roots[n] === 'function' ? jsParams(roots[n]) : '', doc: docs[n] || '' })),
        ...JS_GLOBALS.map(n => ({ name: n, kind: /^[A-Z]/.test(n) ? 'class' : 'function' })),
        ...[...found].map(n => ({ name: n, kind: 'name' })),
      ];
    }
    return { from: prefix.length, items: filterSort(items, prefix) };
  }

  // ---------- LaTeX (PLAN-v6 item 83): commands with a preview, inside math ----------
  /** Is the end of this text inside math: $…$, $$…$$, \(…\) or \[…\]? (code spans and fences are skipped) */
  function inMath(before) {
    const t = String(before).replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '').replace(/\\\$/g, '');
    const para = t.slice(Math.max(t.lastIndexOf('\n\n'), 0));
    if (((t.match(/\$\$/g) || []).length) % 2 === 1) return true;
    if ((para.replace(/\$\$/g, '').match(/\$/g) || []).length % 2 === 1) return true;
    const lo = t.lastIndexOf('\\('), lc = t.lastIndexOf('\\)'); if (lo > lc) return true;
    const bo = t.lastIndexOf('\\['), bc = t.lastIndexOf('\\]'); return bo > bc;
  }
  const TEX_COMMON = new Set(['\\alpha', '\\beta', '\\gamma', '\\delta', '\\theta', '\\lambda', '\\mu', '\\nu', '\\pi', '\\rho', '\\sigma', '\\tau', '\\phi', '\\omega', '\\Delta', '\\frac', '\\sqrt', '\\sum', '\\int', '\\partial', '\\infty', '\\approx', '\\times', '\\cdot', '\\le', '\\ge', '\\ne', '\\to', '\\left(', '\\mathrm', '\\text', '\\sin', '\\cos', '\\ln', '\\exp', '\\pm']);
  const TEX_GROUP = {
    Greek: () => window.app.t('Greek@@latex group'), Structure: () => window.app.t('Structure@@latex group'), 'Big operator': () => window.app.t('Big operator@@latex group'),
    Calculus: () => window.app.t('Calculus@@latex group'), Relation: () => window.app.t('Relation@@latex group'), Arrow: () => window.app.t('Arrow@@latex group'),
    'Logic and more': () => window.app.t('Logic and more@@latex group'), Dots: () => window.app.t('Dots@@latex group'), Function: () => window.app.t('Function@@latex group'),
    Accent: () => window.app.t('Accent@@latex group'), Font: () => window.app.t('Font@@latex group'), Environment: () => window.app.t('Environment@@latex group'),
    Space: () => window.app.t('Space@@latex group'), Numbering: () => window.app.t('Numbering@@latex group'),
  };
  const texGroup = g => { try { return TEX_GROUP[g] ? TEX_GROUP[g]() : g; } catch { return g; } };
  function texComplete(before) {
    const m = /\\([A-Za-z]*)$/.exec(before);
    if (!m) return { from: 0, items: [] };
    const want = m[1].toLowerCase();
    const list = (window.app.latexCommands || []).filter(c => c.cmd.slice(1).toLowerCase().startsWith(want));
    const common = c => (TEX_COMMON.has(c.cmd) ? 1 : 0); // the everyday ones first: \al → \alpha before \aleph
    list.sort((a, b) => (b.cmd.slice(1).startsWith(m[1]) - a.cmd.slice(1).startsWith(m[1])) || common(b) - common(a) || a.cmd.length - b.cmd.length || a.cmd.localeCompare(b.cmd));
    return { from: m[0].length, items: list.slice(0, 60).map(c => ({ name: c.cmd, kind: 'latex', sig: texGroup(c.group), insert: c.insert, preview: c.preview })) };
  }
  function filterSort(items, prefix) {
    const low = prefix.toLowerCase(), seen = new Set();
    return items.filter(x => { if (seen.has(x.name) || x.name === prefix || !x.name.toLowerCase().startsWith(low)) return false; seen.add(x.name); return true; })
      .sort((a, b) => (b.name.startsWith(prefix) - a.name.startsWith(prefix)) || a.name.toLowerCase().localeCompare(b.name.toLowerCase()))
      .slice(0, 80);
  }

  // ---------- where the caret is on screen (a hidden copy of the text box) ----------
  const COPY = ['boxSizing', 'width', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderLeftWidth', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'tabSize', 'whiteSpace', 'wordWrap', 'textIndent'];
  function caretXY(ta) {
    const cs = getComputedStyle(ta), d = document.createElement('div');
    for (const k of COPY) d.style[k] = cs[k];
    d.style.position = 'fixed'; d.style.visibility = 'hidden'; d.style.left = '-9999px'; d.style.top = '0'; d.style.overflow = 'hidden';
    if (cs.whiteSpace === 'pre' || ta.getAttribute('wrap') === 'off') d.style.whiteSpace = 'pre';
    d.textContent = ta.value.slice(0, ta.selectionStart);
    const s = document.createElement('span'); s.textContent = '​'; d.append(s);
    document.body.append(d);
    const x = s.offsetLeft - ta.scrollLeft, y = s.offsetTop - ta.scrollTop, lh = parseFloat(cs.lineHeight) || 20;
    d.remove();
    const r = ta.getBoundingClientRect();
    return { x: r.left + x, y: r.top + y + lh, lh };
  }

  // ---------- the popup ----------
  const KIND_MARK = { function: 'ƒ', class: 'C', module: 'M', keyword: 'K', value: 'v', name: 'n' };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let pop = null, popOwner = null;
  // a list left open by a text box that has left the page (its document was closed) goes away
  const dropOrphan = () => setTimeout(() => { if (pop && !pop.hidden && popOwner && !popOwner.isConnected) pop.hidden = true; }, 0);
  window.app?.events?.on?.('doc:closed', dropOrphan); window.app?.events?.on?.('mode:changed', dropOrphan);
  const CSS = `
.mk-cc{position:fixed;z-index:10050;min-width:260px;max-width:min(520px,90vw);background:var(--surface,#fff);color:var(--text,#111);border:.5px solid var(--line,#ccc);border-radius:10px;box-shadow:var(--pop-shadow,0 8px 28px rgba(0,0,0,.18));overflow:hidden;font:12.5px/1.4 var(--mono,ui-monospace,Consolas,monospace)}
.mk-cc-list{max-height:216px;overflow-y:auto;padding:4px}
.mk-cc-i{display:flex;align-items:center;gap:8px;padding:3px 8px;border-radius:6px;cursor:pointer;white-space:nowrap}
.mk-cc-i:hover{background:var(--hover,#f2f2f2)}
.mk-cc-i.on{background:var(--accent,#0a66ff);color:#fff}
.mk-cc-i b{font-weight:600}
.mk-cc-i small{color:var(--text-3,#888);overflow:hidden;text-overflow:ellipsis;min-width:0}
.mk-cc-i.on small{color:rgba(255,255,255,.8)}
.mk-cc-tex{flex:none;min-width:44px;max-width:120px;text-align:center;overflow:hidden;font-size:1em;line-height:1.2}.mk-cc-tex .katex{font-size:1.05em}.mk-cc-i.on .mk-cc-tex .katex{color:#fff}
.mk-cc-k{flex:none;width:16px;height:16px;border-radius:4px;display:inline-flex;align-items:center;justify-content:center;font:600 10px/1 var(--font,system-ui);background:var(--accent-soft,#e8f0ff);color:var(--accent,#0a66ff)}
.mk-cc-k.k-keyword{background:rgba(122,79,224,.14);color:#7a4fe0}
.mk-cc-k.k-class{background:rgba(224,122,0,.14);color:#c06a00}
.mk-cc-k.k-module{background:rgba(31,138,59,.14);color:#1f8a3b}
.mk-cc-i.on .mk-cc-k{background:rgba(255,255,255,.25);color:#fff}
.mk-cc-doc{border-top:.5px solid var(--line,#ddd);padding:6px 10px;color:var(--text-2,#555);font:12px/1.45 var(--font,system-ui);white-space:normal;max-height:64px;overflow:hidden}
.mk-cc-doc[hidden]{display:none}`;
  function popupEl() {
    if (pop) return pop;
    if (!document.getElementById('mk-cc-css')) { const st = document.createElement('style'); st.id = 'mk-cc-css'; st.textContent = CSS; document.head.append(st); }
    pop = document.createElement('div'); pop.className = 'mk-cc'; pop.setAttribute('role', 'listbox'); pop.hidden = true;
    pop.setAttribute('data-mk-ui', ''); pop.setAttribute('dir', 'ltr');
    pop.innerHTML = '<div class="mk-cc-list"></div><div class="mk-cc-doc"></div>';
    document.body.append(pop);
    return pop;
  }

  const PAIRS = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' };
  const CLOSERS = new Set([')', ']', '}', '"', "'", '`']);

  /**
   * Adds completion and bracket pairing to a text box.
   * opts.lang(): 'python' | 'javascript'
   * opts.python(): the running Pyodide or null (Python completion needs it; nothing is started for it)
   * opts.namespace(): a Python namespace to complete in (the console's), or null to read the imports in the code
   * opts.roots(): JavaScript names with their live objects ({doc, docs, ui, …})
   * opts.docs: { 'doc.insert': 'Insert text at the cursor.', … } shown under the list
   * opts.pairs: false to leave brackets alone (the console keeps its own keys)
   */
  function attach(ta, opts = {}) {
    let open = false, items = [], idx = 0, from = 0, timer = 0, seq = 0;
    const lang = () => { const l = opts.lang ? opts.lang() : 'python'; return l === 'js' ? 'javascript' : l; };
    // python and javascript: the whole box is code. latex: the whole box is LaTeX. markdown: LaTeX only inside math.
    const fence = () => { const f = lang() === 'markdown' ? fenceAt(ta.value, ta.selectionStart) : null; return f && (PY_FENCE.has(f.lang) || JS_FENCE.has(f.lang)) ? f : null; };
    const active = () => ['python', 'javascript', 'latex'].includes(lang()) || (lang() === 'markdown' && (inMath(ta.value.slice(0, ta.selectionStart)) || !!fence()));
    let template = null; // after a LaTeX template: {line} where Tab jumps to the next empty {}
    function close() { open = false; items = []; if (pop) pop.hidden = true; }
    function render() {
      const p = popupEl(), list = p.firstChild, docEl = p.lastChild;
      const mark = x => (x.preview && window.katex ? `<span class="mk-cc-tex">${(() => { try { return window.katex.renderToString(x.preview, { throwOnError: false }); } catch { return ''; } })()}</span>` : `<span class="mk-cc-k k-${esc(x.kind)}">${KIND_MARK[x.kind] || '·'}</span>`);
      list.innerHTML = items.map((x, i) => `<div class="mk-cc-i${i === idx ? ' on' : ''}" role="option" data-i="${i}" aria-selected="${i === idx}">${mark(x)}<b>${esc(x.name)}</b><small>${esc(x.sig || '')}</small></div>`).join('');
      const cur = items[idx];
      docEl.textContent = !cur ? '' : cur.kind === 'latex' ? [cur.insert || cur.name, cur.sig].filter(Boolean).join(' — ')
        : [cur.sig ? cur.name + cur.sig : '', cur.doc || ''].filter(Boolean).join(' — ');
      docEl.hidden = !docEl.textContent;
      list.children[idx]?.scrollIntoView({ block: 'nearest' });
    }
    function place() {
      const p = popupEl(), c = caretXY(ta);
      p.hidden = false; popOwner = ta;
      const w = p.offsetWidth, hgt = p.offsetHeight;
      let x = Math.min(c.x, innerWidth - w - 8), y = c.y + 2;
      if (y + hgt > innerHeight - 8) y = Math.max(8, c.y - c.lh - hgt - 2);
      p.style.left = Math.max(8, x) + 'px'; p.style.top = y + 'px';
    }
    async function update(manual) {
      const my = ++seq;
      const before = ta.value.slice(0, ta.selectionStart), all = ta.value;
      let r = null;
      const fc = lang() === 'markdown' ? fence() : null;
      if (fc && JS_FENCE.has(fc.lang)) r = jsComplete(fc.before, fc.all, {}, {});
      else if (fc) { if (!vocab) await loadVocab(); r = pyVocab(fc.before, fc.all) || pyStatic(fc.before, fc.all); }
      else if (lang() === 'latex' || lang() === 'markdown') r = texComplete(before);
      else if (lang() === 'python') {
        const py = opts.python ? opts.python() : null;
        r = py ? pyComplete(py, before, opts.namespace ? opts.namespace() : null) : null;
        if (!r) { if (!vocab) await loadVocab(); r = pyVocab(before, all) || pyStatic(before, all); }
      } else r = jsComplete(before, all, (opts.roots && opts.roots()) || {}, opts.docs || {});
      if (my !== seq) return;
      const line = before.slice(before.lastIndexOf('\n') + 1);
      const afterDot = /[\w)\]]\.\w*$/.test(line) || /\\[A-Za-z]+$/.test(line); // a dot, or a LaTeX command started with \
      if (!r || !r.items.length || (!manual && !afterDot && r.from < 2)) { close(); return; }
      items = r.items; from = r.from; idx = 0; open = true;
      pop && (pop.__owner = ta);
      render(); place();
    }
    function accept() {
      const x = items[idx]; if (!x) return close();
      if (x.kind === 'learn') { close(); app.commands.run('python.learnLibrary', { module: x.module }); return; }
      const s = ta.selectionStart - from;
      if (x.insert != null) { // a LaTeX command or template: the cursor goes into its first {} (Tab moves to the next)
        ta.setSelectionRange(s, ta.selectionStart);
        if (!document.execCommand('insertText', false, x.insert)) ta.setRangeText(x.insert, s, ta.selectionEnd, 'end');
        const end = ta.selectionStart, k = x.insert.indexOf('{}'), sp = x.insert.indexOf('  ');
        const at = k >= 0 ? s + k + 1 : sp >= 0 ? s + sp + 1 : end;
        ta.setSelectionRange(at, at);
        template = k >= 0 || sp >= 0 ? { start: s, end } : null;
        close(); ta.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
      let text = x.name, back = 0;
      const callable = x.kind === 'function' || (x.kind === 'class' && lang() === 'python');
      const next = ta.value[ta.selectionStart];
      if (callable && next !== '(') { const empty = /^\(\s*\)$/.test(x.sig || ''); text += '()'; back = empty ? 0 : 1; }
      ta.setSelectionRange(s, ta.selectionStart);
      if (!document.execCommand('insertText', false, text)) ta.setRangeText(text, s, ta.selectionEnd, 'end');
      if (back) { const p = ta.selectionStart - back; ta.setSelectionRange(p, p); }
      close();
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    }
    ta.addEventListener('keydown', e => {
      if (!active()) return;
      if (open) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopImmediatePropagation(); idx = (idx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; render(); return; }
        if (e.key === 'PageDown' || e.key === 'PageUp') { e.preventDefault(); e.stopImmediatePropagation(); idx = Math.max(0, Math.min(items.length - 1, idx + (e.key === 'PageDown' ? 8 : -8))); render(); return; }
        if ((e.key === 'Tab' || e.key === 'Enter') && !e.shiftKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); accept(); return; }
        if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
      }
      if (e.key === ' ' && e.ctrlKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); update(true); return; }
      // Tab after a LaTeX template: to the next empty {} (or the next gap) on the same line
      if (e.key === 'Tab' && !e.shiftKey && template && (lang() === 'latex' || lang() === 'markdown')) {
        const v = ta.value, pos = ta.selectionStart, lineEnd = v.indexOf('\n', pos) < 0 ? v.length : v.indexOf('\n', pos);
        const rest = v.slice(pos, lineEnd), k = rest.search(/\{\}|\[\]| {2}/);
        if (k >= 0) { e.preventDefault(); e.stopImmediatePropagation(); const at = pos + k + 1; ta.setSelectionRange(at, at); return; }
        template = null;
      }
      if (opts.pairs === false || e.ctrlKey || e.altKey || e.metaKey) return;
      const s = ta.selectionStart, en = ta.selectionEnd, v = ta.value, next = v[en] || '';
      if (CLOSERS.has(e.key) && s === en && next === e.key) { e.preventDefault(); ta.setSelectionRange(s + 1, s + 1); return; } // step over
      if (PAIRS[e.key]) {
        const quote = e.key === '"' || e.key === "'" || e.key === '`';
        if (e.key === '`' && lang() === 'python') return;
        if (s !== en) { e.preventDefault(); const sel = v.slice(s, en); document.execCommand('insertText', false, e.key + sel + PAIRS[e.key]); ta.setSelectionRange(s + 1, s + 1 + sel.length); return; }
        const prev = v[s - 1] || '';
        if (quote && /[\w\\]/.test(prev)) return; // don't, it's
        if (next && !/[\s)\]},;:]/.test(next)) return; // only before space, the end or a closing bracket
        e.preventDefault(); document.execCommand('insertText', false, e.key + PAIRS[e.key]); ta.setSelectionRange(s + 1, s + 1); return;
      }
      if (e.key === 'Backspace' && s === en && s > 0 && PAIRS[v[s - 1]] && PAIRS[v[s - 1]] === next) { e.preventDefault(); ta.setSelectionRange(s - 1, s + 1); document.execCommand('delete'); }
    }, true);
    ta.addEventListener('input', e => {
      if (!active()) return;
      if (e.inputType && !/^insert(Text|CompositionText)?$/.test(e.inputType) && !/^delete/.test(e.inputType)) { close(); return; }
      if (/^delete/.test(e.inputType || '') && !open) return;
      clearTimeout(timer); timer = setTimeout(() => update(false), 90);
    });
    ta.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== ta) close(); }, 120));
    ta.addEventListener('scroll', () => { if (open) place(); });
    ta.addEventListener('mousedown', () => close());
    popupEl().addEventListener('mousedown', e => {
      if (pop.__owner !== ta) return;
      const it = e.target.closest('.mk-cc-i'); if (!it) return;
      e.preventDefault(); idx = Number(it.dataset.i); accept(); ta.focus();
    });
    return { close, update, get open() { return open; } };
  }

  // ---------- code blocks on the Word and Inline pages (contenteditable <pre>): the same list, under the cursor ----------
  const pageCC = { open: false, items: [], idx: 0, from: 0, pre: null, timer: 0 };
  function pageClose() { pageCC.open = false; pageCC.items = []; if (pop && popOwner === 'page') pop.hidden = true; }
  function preOf(node) {
    const el = node && (node.nodeType === 1 ? node : node.parentElement); const host = document.getElementById('editorHost');
    const pre = el && el.closest('pre'); if (!pre || !host || !host.contains(pre) || pre.classList.contains('mermaid') || !pre.isContentEditable) return null;
    const lang = (pre.getAttribute('data-lang') || pre.getAttribute('data-auto') || '').toLowerCase();
    return PY_FENCE.has(lang) || JS_FENCE.has(lang) ? { pre, lang } : null;
  }
  function pageText(pre) {
    const s = getSelection(); if (!s.rangeCount || !s.isCollapsed) return null;
    const code = pre.querySelector('code') || pre; if (!code.contains(s.anchorNode)) return null;
    const r = document.createRange(); r.selectNodeContents(code); r.setEnd(s.anchorNode, s.anchorOffset);
    return { before: r.toString(), all: code.textContent };
  }
  function pageRender() {
    const p = popupEl(), list = p.firstChild, docEl = p.lastChild;
    list.innerHTML = pageCC.items.map((x, i) => '<div class="mk-cc-i' + (i === pageCC.idx ? ' on' : '') + '" role="option" data-i="' + i + '"><span class="mk-cc-k k-' + esc(x.kind || 'name') + '">' + esc(KIND_MARK[x.kind] || (x.kind || 'n')[0]) + '</span><b>' + esc(x.name) + '</b><small>' + esc(x.sig || '') + '</small></div>').join('');
    const cur = pageCC.items[pageCC.idx];
    docEl.textContent = cur ? [cur.sig ? cur.name + cur.sig : '', cur.doc || ''].filter(Boolean).join(' — ') : ''; docEl.hidden = !docEl.textContent;
    list.children[pageCC.idx]?.scrollIntoView({ block: 'nearest' });
    const s = getSelection(); let rect = null; try { rect = s.getRangeAt(0).getBoundingClientRect(); } catch {}
    if (!rect || (!rect.width && !rect.height && !rect.left)) {
      // a collapsed cursor often has no box: measure the character just before it (or after it) instead
      try {
        const r0 = s.getRangeAt(0), n = r0.startContainer, o = r0.startOffset;
        if (n.nodeType === 3 && o > 0 && n.data[o - 1] !== '\n') { const c = document.createRange(); c.setStart(n, o - 1); c.setEnd(n, o); const b = c.getBoundingClientRect(); rect = { left: b.right, top: b.top, bottom: b.bottom }; }
        else if (n.nodeType === 3 && o < n.data.length && n.data[o] !== '\n') { const c = document.createRange(); c.setStart(n, o); c.setEnd(n, o + 1); const b = c.getBoundingClientRect(); rect = { left: b.left, top: b.top, bottom: b.bottom }; }
      } catch {}
      if (!rect || (!rect.height && !rect.left)) { const pr = pageCC.pre.getBoundingClientRect(); rect = { left: pr.left + 12, bottom: pr.bottom, top: pr.top }; }
    }
    p.hidden = false; popOwner = 'page';
    const w = p.offsetWidth, h = p.offsetHeight;
    let y = rect.bottom + 4; if (y + h > innerHeight - 8) y = Math.max(8, rect.top - h - 4);
    p.style.left = Math.max(8, Math.min(rect.left, innerWidth - w - 8)) + 'px'; p.style.top = y + 'px';
    if (!p.__pageClick) { p.__pageClick = true; p.addEventListener('mousedown', e => { if (popOwner !== 'page') return; e.preventDefault(); const it = e.target.closest('[data-i]'); if (it) { pageCC.idx = +it.dataset.i; pageAccept(); } }); }
  }
  async function pageUpdate(manual) {
    const at = preOf(getSelection().anchorNode); if (!at) return pageClose();
    const t = pageText(at.pre); if (!t) return pageClose();
    let r;
    if (JS_FENCE.has(at.lang)) r = jsComplete(t.before, t.all, {}, {});
    else { if (!vocab) await loadVocab(); r = pyVocab(t.before, t.all) || pyStatic(t.before, t.all); }
    const line = t.before.slice(t.before.lastIndexOf('\n') + 1);
    if (!r || !r.items.length || (!manual && !/[\w)\]]\.\w*$/.test(line) && r.from < 2)) return pageClose();
    Object.assign(pageCC, { open: true, items: r.items, idx: 0, from: r.from, pre: at.pre });
    pageRender();
  }
  function pageAccept() {
    const x = pageCC.items[pageCC.idx]; if (!x) return pageClose();
    pageClose();
    if (x.kind === 'learn') { app.commands.run('python.learnLibrary', { module: x.module }); return; }
    const s = getSelection(); const r = s.getRangeAt(0);
    const node = r.startContainer, off = r.startOffset;
    if (node.nodeType === 3 && off >= pageCC.from) { const rr = document.createRange(); rr.setStart(node, off - pageCC.from); rr.setEnd(node, off); s.removeAllRanges(); s.addRange(rr); }
    const callable = x.kind === 'function' || x.kind === 'class';
    document.execCommand('insertText', false, x.name + (callable ? '()' : ''));
    if (callable && !/^\(\s*\)$/.test(x.sig || '')) s.modify?.('move', 'backward', 'character');
  }
  document.addEventListener('input', e => {
    if (!e.target.isContentEditable || !preOf(getSelection().anchorNode)) { if (pageCC.open) pageClose(); return; }
    clearTimeout(pageCC.timer); pageCC.timer = setTimeout(() => pageUpdate(false), 60);
  }, true);
  document.addEventListener('keydown', e => {
    if (!preOf(getSelection().anchorNode)) return;
    if (e.ctrlKey && e.code === 'Space' && !e.shiftKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); pageUpdate(true); return; }
    if (!pageCC.open) return;
    const n = pageCC.items.length;
    if (e.key === 'ArrowDown') { e.preventDefault(); e.stopImmediatePropagation(); pageCC.idx = (pageCC.idx + 1) % n; pageRender(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); e.stopImmediatePropagation(); pageCC.idx = (pageCC.idx - 1 + n) % n; pageRender(); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); pageAccept(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); pageClose(); }
  }, true);
  document.addEventListener('focusout', () => setTimeout(() => { if (pageCC.open && !preOf(getSelection().anchorNode)) pageClose(); }, 120), true);

  app.codeComplete = { loadVocab, _pyVocab: (b, a) => pyVocab(b, a), _fenceAt: fenceAt, attach, inMath, caretXY, _texComplete: texComplete, _pyComplete: pyComplete, _pyStatic: pyStatic, _jsComplete: jsComplete };

  // ---------- tests ----------
  const A = app.assert || ((c, m) => { if (!c) throw new Error(m); });
  app.tests?.register?.('complete: JavaScript and Python (without Python running) offer names, members and parameters', () => {
    const roots = { doc: { insert(text) {}, get text() { return ''; }, replace(find, repl, opts) {} }, ui: { toast(msg) {} } };
    let r = jsComplete('doc.ins', '', roots, { 'doc.insert': 'Insert text at the cursor.' });
    A(r.from === 3 && r.items[0] && r.items[0].name === 'insert' && r.items[0].sig === '(text)' && /cursor/.test(r.items[0].doc), 'doc. members: ' + JSON.stringify(r.items[0]));
    r = jsComplete('Math.fl', '', roots, {}); A(r.items.some(x => x.name === 'floor'), 'Math.floor');
    r = jsComplete('const total = 1;\ntot', 'const total = 1;\ntot', roots, {}); A(r.items.some(x => x.name === 'total'), 'names in the code');
    r = jsComplete('// doc.ins', '', roots, {}); A(!r.items.length, 'nothing inside a comment');
    r = pyStatic('pri', 'pri'); A(r.items.some(x => x.name === 'print'), 'print before Python starts');
    r = pyStatic('def flow_rate(q):\n    pass\nflo', 'def flow_rate(q):\n    pass\nflo'); A(r.items.some(x => x.name === 'flow_rate'), 'functions defined in the code');
  });
  app.tests?.register?.('complete: LaTeX commands inside math only, with previews and templates; Tab goes to the next {}', async () => {
    A(inMath('text $x + ') && inMath('$$\n\\frac') && inMath('\\(a') && !inMath('text $x$ more') && !inMath('`$x` and '), 'inside math or not');
    const r = texComplete('$\\fr'); A(r.from === 3 && r.items[0].name === '\\frac' && r.items[0].insert === '\\frac{}{}' && /a\}\{b/.test(r.items[0].preview), 'frac first, with a template: ' + JSON.stringify(r.items[0]));
    A(texComplete('$\\al').items[0].name === '\\alpha' && texComplete('$\\Del').items.some(x => x.name === '\\Delta'), 'Greek');
    const ta = document.createElement('textarea'); ta.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:60px;opacity:0'; document.body.append(ta);
    const ac = attach(ta, { lang: () => 'markdown', pairs: false });
    try {
      ta.focus(); ta.value = 'Flow $Q = \\fr'; ta.setSelectionRange(ta.value.length, ta.value.length);
      await ac.update(true); A(ac.open, 'the list opens inside math');
      ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      A(ta.value === 'Flow $Q = \\frac{}{}' && ta.selectionStart === ta.value.length - 3, 'template in, cursor in the first {}: ' + ta.value + ' @' + ta.selectionStart);
      document.execCommand('insertText', false, '1');
      ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
      A(ta.selectionStart === ta.value.length - 1, 'Tab moved into the second {}: @' + ta.selectionStart + ' of ' + ta.value);
      ta.value = 'plain \\fr'; ta.setSelectionRange(ta.value.length, ta.value.length); await ac.update(true);
      A(!ac.open || !inMath(ta.value), 'outside math nothing is offered');
    } finally { ac.close(); ta.remove(); }
  });
  app.tests?.register?.('complete: Python completion asks Python (members, signatures, docstrings)', async () => {
    const dev = app.developer; if (!dev?.loadPython) return; // the Python feature is optional
    let py; try { py = await dev.loadPython(); } catch { return; }
    let r = pyComplete(py, 'import math\nmath.sq', null);
    A(r && r.items.some(x => x.name === 'sqrt' && x.kind === 'function'), 'math.sqrt: ' + JSON.stringify(r && r.items.slice(0, 3)));
    r = pyComplete(py, 'import statistics\nstatistics.me', null);
    A(r.items.some(x => x.name === 'mean' && /\(/.test(x.sig) && x.doc), 'signature and doc: ' + JSON.stringify(r.items.find(x => x.name === 'mean')));
    r = pyComplete(py, 'prin', null); A(r.items[0] && r.items[0].name === 'print', 'print first');
    r = pyComplete(py, 'x = 1  # math.', null); A(!r.items.length, 'nothing in a comment');
  });
  app.tests.register('complete: Python in code blocks knows NumPy, SciPy, pandas and Matplotlib, and learns a new library', async () => {
    const A = app.assert, sleep = ms => new Promise(r => setTimeout(r, ms));
    await loadVocab(true);
    const names = (code) => (pyVocab(code, code) || { items: [] }).items.map(x => x.name);
    A(names('import numpy as np\nnp.lin').includes('linspace'), 'np. lists NumPy: ' + names('import numpy as np\nnp.lin').slice(0, 5));
    A(names('import numpy as np\nx = np.linspace(0, 1)\nx.me').includes('mean'), 'an array lists its methods');
    A(names('import pandas as pd\ndf = pd.read_csv("a.csv")\ndf.group').includes('groupby'), 'a DataFrame lists its methods');
    A(names('import matplotlib.pyplot as plt\nfig, ax = plt.subplots()\nax.set_x').includes('set_xlabel'), 'Axes from plt.subplots()');
    A(names('from scipy import optimize\noptimize.fs').includes('fsolve'), 'from scipy import optimize');
    A(names('from scipy.integrate import qu').includes('quad'), 'from … import completes names');
    A(names('import sci').includes('scipy'), 'import completes module names');
    const unknown = pyVocab('import string\nstring.', 'import string\nstring.');
    A(unknown.items.length === 1 && unknown.items[0].kind === 'learn', 'an unknown library offers to learn it');
    // Simple mode: the list opens in a code block of the document
    const m0 = app.mode, prev = app.docs.active();
    const F = '```';
    const d = app.docs.create({ text: '# Code\n\n' + F + 'python\nimport numpy as np\n\n' + F + '\n', title: 'Completion test' });
    try {
      app.setMode('simple'); await sleep(700);
      const ta = document.querySelector('.mk-src-ta'); ta.focus();
      const at = ta.value.indexOf('np\n\n') + 3; ta.setSelectionRange(at, at);
      document.execCommand('insertText', false, 'np.lins');
      let pop = null; for (let k = 0; k < 30 && !(pop && !pop.hidden); k++) { await sleep(50); pop = document.querySelector('.mk-cc'); }
      A(pop && !pop.hidden && /linspace/.test(pop.textContent), 'the list opens in the code block: ' + (pop && pop.textContent.slice(0, 80)));
      try { await app.mk.invoke('smoke-shot', 'complete-codeblock'); } catch {}
      ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await sleep(50);
      A(/np\.linspace\(/.test(ta.value), 'Enter inserts it: ' + JSON.stringify(ta.value.slice(0, 80)));
      // Word mode: the same list in the code block on the page
      d.setText('# Code\n\n' + F + 'python\nimport numpy as np\nx = 1\n' + F + '\n', 'test'); app.setMode('word'); await sleep(900);
      const pre = document.querySelector('#editorHost .mk-page pre'); const code = pre.querySelector('code') || pre;
      const tw = document.createTreeWalker(code, NodeFilter.SHOW_TEXT); let lastN = null, nn; while ((nn = tw.nextNode())) lastN = nn;
      document.querySelector('#editorHost .mk-page[contenteditable="true"]').focus();
      const rr = document.createRange(); rr.setStart(lastN, lastN.data.length); rr.collapse(true); getSelection().removeAllRanges(); getSelection().addRange(rr);
      document.execCommand('insertText', false, '\ny = np.lins');
      let wp = null; for (let k = 0; k < 30 && !(wp && !wp.hidden && /linspace/.test(wp.textContent)); k++) { await sleep(50); wp = document.querySelector('.mk-cc'); }
      A(wp && !wp.hidden && /linspace/.test(wp.textContent), 'Word: the list opens in the code block');
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await sleep(80);
      A(/y = np\.linspace\(\)?/.test(code.textContent), 'Word: Enter inserts it: ' + JSON.stringify(code.textContent));
    } finally { await app.docs.close(d.id, { force: true }); if (prev && app.docs.get(prev.id)) app.docs.activate(prev.id); app.setMode(m0); await sleep(150); }
    // learn a library with the Python feature (when it is installed)
    let py = null; try { py = await app.developer?.loadPython?.(); } catch {}
    if (py) {
      const n = await app.commands.run('python.learnLibrary', { module: 'string' });
      A(n > 5, 'learned names: ' + n);
      A(names('import string\nstring.ascii_l').includes('ascii_letters'), 'the learned library completes');
    }
  });
})();
