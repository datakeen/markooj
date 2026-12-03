#!/usr/bin/env node
// Markooj — the Python names that code completion knows without running Python (data/py-vocab.json).
//
//   node scripts/fetch-pywheels.js   (once: the wheels in vendor/pywheels)
//   node scripts/make-py-vocab.js    → data/py-vocab.json
//
// Pyodide runs in Node with the same wheels as the Python feature, imports each module below and writes its public
// names with their kind, signature and the first line of their help: { module: [[name, kind, sig, doc], …] }.
// A few classes are listed as modules too (numpy.ndarray, pandas.DataFrame, …) so `df.` and `ax.` can complete.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const MODULES = [
  'math', 'cmath', 'statistics', 'random', 'datetime', 'json', 're', 'os', 'os.path', 'itertools', 'functools', 'collections', 'csv', 'time', 'pathlib', 'decimal', 'fractions',
  'numpy', 'numpy.linalg', 'numpy.random', 'numpy.fft', 'numpy.polynomial', 'numpy.ndarray',
  'scipy', 'scipy.optimize', 'scipy.integrate', 'scipy.interpolate', 'scipy.stats', 'scipy.signal', 'scipy.special', 'scipy.linalg', 'scipy.constants', 'scipy.fft', 'scipy.ndimage', 'scipy.sparse',
  'pandas', 'pandas.DataFrame', 'pandas.Series',
  'matplotlib', 'matplotlib.pyplot', 'matplotlib.figure.Figure', 'matplotlib.axes.Axes',
  'sympy', 'mpmath',
];
const PY = String.raw`
import importlib, inspect, json, warnings
warnings.filterwarnings('ignore')
def _kind(o):
    if inspect.ismodule(o): return 'module'
    if inspect.isclass(o): return 'class'
    if callable(o): return 'function'
    return 'value'
def _sig(o):
    try:
        s = str(inspect.signature(o))
        return s if len(s) <= 90 else s[:87] + '...)'
    except Exception:
        return '()' if callable(o) and not inspect.isclass(o) else ''
def _doc(o):
    try:
        d = inspect.getdoc(o) or ''
        for line in d.split('\n'):
            line = line.strip()
            if line and not line.startswith(('..', '-', '=')): return line[:110]
    except Exception: pass
    return ''
def _load(name):
    try: return importlib.import_module(name)
    except Exception:
        mod, _, attr = name.rpartition('.')
        return getattr(importlib.import_module(mod), attr)
out = {}
for name in MODULES:
    try: obj = _load(name)
    except Exception as e:
        out[name] = {'error': str(e)[:200]}; continue
    rows = []
    names = getattr(obj, '__all__', None) if inspect.ismodule(obj) else None
    if not names: names = [n for n in dir(obj) if not n.startswith('_')]
    for n in sorted(set(names)):
        if n.startswith('_'): continue
        try: o = getattr(obj, n)
        except Exception: continue
        k = _kind(o)
        rows.append([n, k, _sig(o) if k in ('function', 'class') else '', _doc(o) if k != 'value' else ''])
    out[name] = rows
json.dumps(out)
`;
(async () => {
  const { loadPyodide } = require('pyodide');
  const py = await loadPyodide();
  const w = path.join(ROOT, 'vendor', 'pywheels');
  const wheels = fs.readdirSync(w).filter(f => f.endsWith('.whl'));
  if (!wheels.length) throw new Error('vendor/pywheels is empty: run node scripts/fetch-pywheels.js first.');
  // the wheels are unpacked into site-packages (loadPackage cannot read local files in Node)
  for (const f of wheels) py.unpackArchive(new Uint8Array(fs.readFileSync(path.join(w, f))), 'wheel');
  py.globals.set('MODULES', py.toPy(MODULES));
  const data = JSON.parse(py.runPython(PY));
  const versions = JSON.parse(py.runPython(`import json, importlib\nv = {}\nfor m in ['numpy','scipy','pandas','matplotlib','sympy','mpmath']:\n    try: v[m] = importlib.import_module(m).__version__\n    except Exception: pass\njson.dumps(v)`));
  const bad = Object.entries(data).filter(([, v]) => !Array.isArray(v));
  for (const [m, v] of bad) console.warn('skipped', m, v.error);
  const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => Array.isArray(v)));
  const doc = { about: 'Python names for Markooj code completion, made by scripts/make-py-vocab.js from the Python feature’s packages.', python: py.version, versions, modules: clean };
  const file = path.join(ROOT, 'data', 'py-vocab.json');
  fs.writeFileSync(file, JSON.stringify(doc));
  const n = Object.values(clean).reduce((a, r) => a + r.length, 0);
  console.log(`${Object.keys(clean).length} modules, ${n} names, ${(fs.statSync(file).size / 1024).toFixed(0)} KB → data/py-vocab.json`);
})().catch(e => { console.error(e.message || e); process.exit(1); });
