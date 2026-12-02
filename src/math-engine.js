// Markooj — math with your equations (PLAN-v6 items 97, 98, 99), powered by SymPy inside the optional Python feature.
//   • Math panel (right-click an equation → Math with this equation…, or Insert → Equation → Math): Simplify, Expand,
//     Factor, Solve for, Differentiate, Integrate (with or without limits) and Substitute values. The variables are
//     buttons, the result shows first, and "Insert below" adds it under the equation with a line that says what was done.
//   • Equation → Python function: a ```python block linked to the equation (a "# markooj: eq" line keeps the link). When
//     the equation changes, Markooj offers to update the code; "Update equation from code" goes the other way.
//     "Test against a table": columns named like the variables give the inputs and the expected result.
//   • Units: the units of the variables come from the "where" text after the equation ($Q$ is the discharge (m³/s)) or
//     from front matter (units: {Q: m^3/s}); Markooj checks that both sides and every added term match.
// LaTeX is turned into SymPy by our own small converter (latexToPy), so subscripts (R_h, \tau_b), Greek letters and
// implied multiplication (2gh) are read the way engineers write them.
(function () {
  'use strict';
  const app = window.app, mk = app.mk;
  const toast = (m, o) => app.ui?.toast?.(m, o);

  // =============================================================== LaTeX → a Python (SymPy) expression
  const GREEK = ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'varepsilon', 'zeta', 'eta', 'theta', 'vartheta', 'iota', 'kappa', 'lambda', 'mu', 'nu', 'xi', 'pi', 'rho', 'varrho', 'sigma', 'tau', 'upsilon', 'phi', 'varphi', 'chi', 'psi', 'omega', 'Gamma', 'Delta', 'Theta', 'Lambda', 'Xi', 'Pi', 'Sigma', 'Upsilon', 'Phi', 'Psi', 'Omega'];
  const FUNCS = { sin: 'sin', cos: 'cos', tan: 'tan', cot: 'cot', sec: 'sec', csc: 'csc', arcsin: 'asin', arccos: 'acos', arctan: 'atan', sinh: 'sinh', cosh: 'cosh', tanh: 'tanh', ln: 'log', log: 'log10', exp: 'exp', min: 'Min', max: 'Max' };
  const SPACES = /\\(?:,|;|:|!|quad|qquad|displaystyle|textstyle|left|right|big|Big|bigg|Bigg)(?![a-zA-Z])|\\ /g;
  class TexError extends Error {}
  /** Splits an equation into sides: "a = b" → ['a', 'b']; no "=" → [expr]. \label, \tag and alignment marks go. */
  function sidesOf(tex) {
    let t = String(tex || '').replace(/\\(?:label|tag\*?)\s*\{[^}]*\}|\\notag|\\nonumber/g, '').replace(/&/g, '').trim();
    if (/\\\\/.test(t)) t = t.split('\\\\')[0];
    t = t.replace(/\\(?:begin|end)\{[a-z*]+\}/g, '');
    let depth = 0; const cuts = [];
    for (let i = 0; i < t.length; i++) { const c = t[i]; if (c === '{' || c === '(' || c === '[') depth++; else if (c === '}' || c === ')' || c === ']') depth--; else if (depth === 0 && (c === '=' || t.startsWith('\\approx', i))) cuts.push([i, c === '=' ? 1 : 7]); }
    if (!cuts.length) return [t.trim()];
    if (cuts.length > 1) { const [i, l] = cuts[cuts.length - 1]; return [t.slice(0, cuts[0][0]).trim(), t.slice(i + l).trim()]; } // a = b = c: first and last
    const [i, l] = cuts[0]; return [t.slice(0, i).trim(), t.slice(i + l).trim()];
  }
  /** The user's choice for a plain "d": 'derivative' (dz is the differential of z) or 'variable' (dz is d times z). */
  const dMeaning = () => (app.settings?.get?.('math.dMeaning', 'derivative') === 'variable' ? 'variable' : 'derivative');
  /**
   * One side of LaTeX → {py, names} where py uses *, **, ( ) and names are the variables (R_h, tau_b…).
   * Calculus (PLAN-v6 item 102): \int (limits optional, the variable from the dz at the end), \sum and \prod with
   * limits, \lim_{x \to a}, \frac{dy}{dx}, \frac{d^2 y}{dx^2}, \frac{d}{dx}(…) and \partial. opts.d: 'derivative' (the
   * default) or 'variable': with 'variable' a plain d is a variable (dz = d·z); \mathrm{d} always means a derivative,
   * and d_{50} is never one.
   */
  function latexToPy(src, opts = {}) {
    const dVar = (opts.d || 'derivative') === 'variable';
    let s = String(src || '').replace(/\\(?:mathrm|text|operatorname|mathit|textrm)\s*\{\s*d\s*\}/g, '\\diffd ').replace(SPACES, ' ').replace(/\\(?:mathrm|operatorname|mathit|text|textrm|mathbf|boldsymbol|bm)\s*\{([^{}]*)\}/g, (a, w) => (/^[A-Za-z]+$/.test(w) && w.length > 1 ? `\\word{${w}}` : w));
    let i = 0; const names = new Set();
    const sub = str => { const r = latexToPy(str, opts); r.names.forEach(n => names.add(n)); return r.py; };
    // the text of the next {…} (or one token) without reading it
    function rawGroup() {
      skip();
      if (s[i] === '{') { let depth = 0, j = i; for (; j < s.length; j++) { if (s[j] === '{') depth++; else if (s[j] === '}' && --depth === 0) break; } if (j >= s.length) throw new TexError('a { has no }'); const r = s.slice(i + 1, j); i = j + 1; return r; }
      if (s[i] === '\\') { const m = /^\\[a-zA-Z]+/.exec(s.slice(i)); if (m) { i += m[0].length; return m[0]; } }
      return s[i++] || '';
    }
    // "d", "\diffd" or "\partial" starting a differential (a plain d only when d means a derivative, and never d_…)
    const DIFF = dVar ? '(?:\\\\diffd|\\\\partial)' : '(?:\\\\diffd|\\\\partial|d(?!_))';
    const DIFF_RE = new RegExp('^\\s*' + DIFF + '\\s*(?:\\^\\s*\\{?\\s*(\\d+)\\s*\\}?)?\\s*([\\s\\S]*)$');
    const DEN_RE = new RegExp('^\\s*' + DIFF + '\\s*((?:\\\\[a-zA-Z]+|[A-Za-z])(?:_\\{?[A-Za-z0-9]+\\}?)?)\\s*(?:\\^\\s*\\{?\\s*(\\d+)\\s*\\}?)?\\s*$');
    function fraction() {
      const num = rawGroup(), den = rawGroup();
      const n = DIFF_RE.exec(num), d = DEN_RE.exec(den);
      if (n && d) {
        const v = sub(d[1]), order = Number(n[1] || d[2] || 1);
        const body = n[2].trim() ? sub(n[2]) : atom();
        if (body == null) throw new TexError('write what to differentiate after d/d' + d[1]);
        return `${/\\partial/.test(num) ? 'PDerivative' : 'Derivative'}((${body}), (${v}, ${order}))`; // ∂ or d, kept for printing
      }
      return `((${sub(num)})/(${sub(den)}))`;
    }
    function limits() { // _a^b or ^b_a, each optional → [lower, upper] as raw text
      let lo = null, hi = null;
      for (let k = 0; k < 2; k++) { skip(); if (s[i] === '_') { i++; lo = rawGroup(); } else if (s[i] === '^') { i++; hi = rawGroup(); } }
      return [lo, hi];
    }
    function integral() {
      const [lo, hi] = limits();
      // the integrand runs to the differential at the same depth: d z, \,dz, \mathrm{d}z (a plain d only in derivative mode)
      const VAR = /^\s*((?:\\[a-zA-Z]+|[A-Za-z])(?:_\{?[A-Za-z0-9]+\}?)?)/;
      let depth = 0, found = null;
      for (let j = i; j < s.length && !found; j++) {
        const c = s[j];
        if (c === '{' || c === '(' || c === '[') depth++;
        else if (c === '}' || c === ')' || c === ']') { if (depth === 0) break; depth--; }
        if (depth !== 0 || j === i) continue;
        let after = -1;
        if (s.startsWith('\\diffd', j)) after = j + 6;
        else if (!dVar && c === 'd' && /[\s,}]/.test(s[j - 1] || ' ') && s[j + 1] !== '_') after = j + 1;
        if (after < 0) continue;
        const m = VAR.exec(s.slice(after)); if (m) found = { at: j, end: after + m[0].length, v: m[1] };
      }
      if (!found) throw new TexError(dVar ? 'an integral needs its variable, such as \\mathrm{d}z (or choose “d is a derivative” in the Math panel)' : 'an integral needs its variable at the end, such as dz');
      const body = sub(s.slice(i, found.at)); i = found.end;
      const v = sub(found.v);
      return lo != null && hi != null ? `Integral((${body}), (${v}, ${sub(lo)}, ${sub(hi)}))` : `Integral((${body}), ${v})`;
    }
    function bigOp(kind) { // \sum_{i=1}^{n} term, \prod …
      const [lo, hi] = limits();
      const m = lo && /^\s*(.+?)\s*=\s*(.+)$/.exec(lo);
      if (!m || hi == null) throw new TexError(`write the limits of \\${kind === 'Sum' ? 'sum' : 'prod'}, such as _{i=1}^{n}`);
      const body = term();
      return `${kind}((${body}), (${sub(m[1])}, ${sub(m[2])}, ${sub(hi)}))`;
    }
    function limit() {
      const [lo] = limits();
      const m = lo && /^\s*(.+?)\s*\\(?:to|rightarrow)\s*(.+)$/.exec(lo);
      if (!m) throw new TexError('write the limit as \\lim_{x \\to a}');
      return `Limit((${term()}), ${sub(m[1])}, ${sub(m[2])})`;
    }
    // one product term (for \sum, \prod and \lim): atoms with implied multiplication, up to + or -
    function term() {
      let out = '', prevOperand = false;
      for (;;) {
        skip(); const c = s[i];
        if (c == null || c === '+' || c === '-' || c === '}' || c === ')' || c === ']' || c === '=') break;
        if (c === '*' || c === '/') { i++; out += c; prevOperand = false; continue; }
        if (c === '^') { i++; out += `**(${group()})`; prevOperand = true; continue; }
        const a = atom(); if (a == null) break;
        if (a === '*' || a === '/') { out += a; prevOperand = false; continue; }
        if (prevOperand) out += '*';
        out += a; prevOperand = true;
      }
      if (!out) throw new TexError('something is missing after the sum');
      return out;
    }
    const peek = () => s[i], eat = c => { if (s[i] === c) { i++; return true; } return false; };
    const skip = () => { while (i < s.length && /\s/.test(s[i])) i++; };
    function group() { // {…} or one token
      skip();
      if (eat('{')) { const r = expr('}'); if (!eat('}')) throw new TexError('a { has no }'); return r; }
      const a = atom(); if (a == null) throw new TexError('something is missing'); return a;
    }
    function ident(base) { // subscript joins the name: R_h, tau_{b}, Q_{in}
      skip();
      if (s[i] === '_') {
        i++; skip();
        let sub = '';
        if (eat('{')) { const j = s.indexOf('}', i); if (j < 0) throw new TexError('a { has no }'); sub = s.slice(i, j); i = j + 1; }
        else if (s[i] === '\\') { const m = /^\\([a-zA-Z]+)/.exec(s.slice(i)); sub = m ? m[1] : ''; i += m ? m[0].length : 1; }
        else sub = s[i++];
        sub = sub.replace(/\\(mathrm|text)\s*\{([^}]*)\}/g, '$2').replace(/\\([a-zA-Z]+)/g, '$1').replace(/[^A-Za-z0-9]+/g, '');
        if (sub) base += '_' + sub;
      }
      names.add(base); return base;
    }
    function atom() {
      skip(); const c = s[i];
      if (c == null) return null;
      if (/[0-9.]/.test(c)) { const m = /^[0-9]*\.?[0-9]+(?:[eE][-+]?[0-9]+)?/.exec(s.slice(i)); i += m[0].length; return m[0]; }
      if (c === '(' || c === '[') { i++; const close = c === '(' ? ')' : ']'; const r = expr(close); if (!eat(close)) throw new TexError(`a ${c} has no ${close}`); return `(${r})`; }
      if (c === '{') { i++; const r = expr('}'); eat('}'); return `(${r})`; }
      if (c === '|') { i++; const r = expr('|'); eat('|'); return `Abs(${r})`; }
      if (/[A-Za-z]/.test(c)) { i++; return ident(c); }
      if (c === '\\') {
        const m = /^\\([a-zA-Z]+)/.exec(s.slice(i)); if (!m) { i += 2; return atom(); }
        const w = m[1]; i += m[0].length;
        if (w === 'frac' || w === 'dfrac' || w === 'tfrac') return fraction();
        if (w === 'int' || w === 'intop') return integral();
        if (w === 'sum') return bigOp('Sum');
        if (w === 'prod') return bigOp('Product');
        if (w === 'lim') return limit();
        if (w === 'diffd') return ident('d'); // a lone \mathrm{d} outside a fraction or an integral
        if (w === 'partial' || w === 'nabla' || w === 'oint' || w === 'iint') throw new TexError(`\\${w} can be used inside a fraction such as \\frac{\\partial Q}{\\partial x}`);
        if (w === 'sqrt') { skip(); if (eat('[')) { const n = expr(']'); eat(']'); const x = group(); return `((${x})**(1/(${n})))`; } return `sqrt(${group()})`; }
        if (w === 'word') { eat('{'); const j = s.indexOf('}', i); const word = s.slice(i, j); i = j + 1; return ident(word); }
        if (w === 'cdot' || w === 'times') return '*';
        if (w === 'div') return '/';
        if (w === 'infty') return 'oo';
        if (FUNCS[w]) {
          skip(); let arg;
          if (s[i] === '^') { i++; const p = group(); const a = group(); return `(${FUNCS[w]}(${a})**(${p}))`; }
          if (s[i] === '(' || s[i] === '{' || s[i] === '[') arg = atom(); else arg = group();
          return `${FUNCS[w]}(${arg})`;
        }
        if (GREEK.includes(w)) return w === 'pi' && !/^\s*_/.test(s.slice(i)) ? 'pi' : ident(w.replace(/^var/, ''));
        throw new TexError(`\\${w} is not known`);
      }
      return null;
    }
    // a sequence of atoms with ^ and implied multiplication; + - * / between terms
    function expr(stop) {
      let out = '', prevOperand = false;
      for (;;) {
        skip(); const c = s[i];
        if (c == null || (stop && c === stop)) break;
        if (c === '}' && stop !== '}') throw new TexError('a } has no {');
        if (c === '+' || c === '-') { i++; out += c; prevOperand = false; continue; }
        if (c === '*' || c === '/') { i++; out += c; prevOperand = false; continue; }
        if (c === '^') { i++; const p = group(); out += `**(${p})`; prevOperand = true; continue; }
        if (c === '!') { i++; out = `factorial(${out})`; continue; }
        if (c === ',' || c === ';') { i++; continue; }
        const a = atom(); if (a == null) throw new TexError(`“${c}” cannot be read here`);
        if (a === '*' || a === '/') { out += a; prevOperand = false; continue; }
        if (prevOperand) out += '*';
        out += a; prevOperand = true;
      }
      return out;
    }
    const py = expr(null);
    if (!py.trim()) throw new TexError('the equation is empty');
    names.delete('e'); // e on its own is Euler's number
    return { py: py.replace(/(^|[^A-Za-z_0-9])e(?![A-Za-z_0-9])/g, '$1E'), names: [...names] };
  }

  // =============================================================== the Python side
  const PY = String.raw`
import sympy as _sp, json as _json, hashlib as _hl
from sympy.parsing.sympy_parser import parse_expr as _parse, standard_transformations as _std
from sympy.physics import units as _u
from sympy.physics.units.systems.si import SI as _SI
_FN = {'sin': _sp.sin, 'cos': _sp.cos, 'tan': _sp.tan, 'cot': _sp.cot, 'sec': _sp.sec, 'csc': _sp.csc, 'asin': _sp.asin, 'acos': _sp.acos, 'atan': _sp.atan,
       'sinh': _sp.sinh, 'cosh': _sp.cosh, 'tanh': _sp.tanh, 'log': _sp.log, 'log10': lambda x: _sp.log(x, 10), 'exp': _sp.exp, 'sqrt': _sp.sqrt,
       'Abs': _sp.Abs, 'Min': _sp.Min, 'Max': _sp.Max, 'factorial': _sp.factorial, 'pi': _sp.pi, 'E': _sp.E, 'oo': _sp.oo,
       'Integral': _sp.Integral, 'Sum': _sp.Sum, 'Product': _sp.Product, 'Derivative': _sp.Derivative, 'Limit': _sp.Limit}
_NOTES = []
def _work(x):
    # Integrals, sums, products, limits and derivatives of expressions are worked out where SymPy can. A derivative of
    # a single variable (∂Q/∂x) stays as it is: Q changes with x, SymPy would take it as a constant and give 0. Inside
    # an integral, the other variables are taken as constant in the integration variable, and a note says so.
    def one(e):
        try:
            if isinstance(e, _sp.Integral):
                v = [l[0] for l in e.limits]
                others = sorted((s for s in e.function.free_symbols if s not in v), key=str)
                r = e.doit()
                if others and not r.has(_sp.Integral):
                    _NOTES.append(('const', [str(s) for s in others], [str(s) for s in v]))
                return r
            if isinstance(e, _sp.Derivative):
                return e if e.expr.is_Symbol else e.doit()
            return e.doit()
        except Exception:
            return e
    try:
        return x.replace(lambda e: isinstance(e, (_sp.Integral, _sp.Sum, _sp.Product, _sp.Limit, _sp.Derivative)), one)
    except Exception:
        return x
def _syms(names):
    d = dict(_FN)
    for n in names:
        d[n] = _sp.Symbol(n)
    return d
_FN['PDerivative'] = _sp.Derivative
# ∂Q/∂x of a single variable is one quantity of its own (SymPy would take Q as constant in x and make it 0): a symbol
# that prints as \frac{\partial Q}{\partial x}, and whose units are Q's over x's
_DLATEX, _DINFO = {}, {}
def _p(py, names):
    import re
    extra = []
    def rep(m):
        kind, var_, x, n = m.group(1), m.group(2), m.group(3), int(m.group(4))
        nm = var_ + '__' + ('p' if kind else 'd') + x + str(n)
        d = r'\partial' if kind else r'\mathrm{d}'
        pw = ('^{' + str(n) + '}') if n > 1 else ''
        _DLATEX[_sp.Symbol(nm)] = r'\frac{' + d + pw + ' ' + _sp.latex(_sp.Symbol(var_)) + '}{' + d + ' ' + _sp.latex(_sp.Symbol(x)) + pw + '}'
        _DINFO[nm] = (var_, x, n)
        extra.append(nm)
        return nm
    py = re.sub(r'(P?)Derivative\(\((\w+)\), \((\w+), (\d+)\)\)', rep, py)
    return _parse(py, local_dict=_syms(list(names) + extra), transformations=_std)
def _tex(x):
    return _sp.latex(x, symbol_names=_DLATEX)
def _side(sides, names):
    return [_p(s, names) for s in sides]
def mk_math(op, sides, names, var=None, extra=None):
    extra = extra or {}
    del _NOTES[:]
    ex = _side(sides, names)
    lhs, rhs = (ex[0], ex[1]) if len(ex) == 2 else (None, ex[0])
    rhs = _work(rhs)
    v = _sp.Symbol(var) if var else None
    out = []
    if op == 'solve' and lhs is not None:
        lhs = _work(lhs)
    if op in ('simplify', 'expand', 'factor'):
        f = {'simplify': _sp.simplify, 'expand': _sp.expand, 'factor': _sp.factor}[op]
        r = f(rhs)
        out.append((_tex(lhs) + ' = ' if lhs is not None else '') + _tex(r))
    elif op == 'diff':
        if lhs is not None and lhs.is_Symbol:
            out.append(r'\frac{\mathrm{d}' + _tex(lhs) + r'}{\mathrm{d}' + _tex(v) + '} = ' + _tex(_sp.simplify(_sp.diff(rhs, v))))
        elif lhs is not None:
            out.append(_tex(_sp.diff(lhs, v)) + ' = ' + _tex(_sp.simplify(_sp.diff(rhs, v))))
        else:
            out.append(r'\frac{\mathrm{d}}{\mathrm{d}' + _tex(v) + r'}\left(' + _tex(rhs) + r'\right) = ' + _tex(_sp.simplify(_sp.diff(rhs, v))))
    elif op == 'integrate':
        a, b = extra.get('from'), extra.get('to')
        if a not in (None, '') and b not in (None, ''):
            A, B = _p(a, names), _p(b, names)
            r = _sp.simplify(_sp.integrate(rhs, (v, A, B)))
            out.append(r'\int_{' + _tex(A) + '}^{' + _tex(B) + '} ' + _tex(rhs) + r'\,\mathrm{d}' + _tex(v) + ' = ' + _tex(r))
        else:
            r = _sp.integrate(rhs, v)
            if r.has(_sp.Integral):
                raise ValueError('no closed form')
            out.append(r'\int ' + _tex(rhs) + r'\,\mathrm{d}' + _tex(v) + ' = ' + _tex(r) + ' + C')
    elif op == 'solve':
        eq = _sp.Eq(lhs, rhs) if lhs is not None else _sp.Eq(rhs, 0)
        sol = _sp.solve(eq, v)
        if not sol:
            raise ValueError('no solution')
        for s in sol:
            out.append(_tex(v) + ' = ' + _tex(_sp.simplify(s)))
    elif op == 'subs':
        vals = {_sp.Symbol(k): _p(str(val), names) for k, val in (extra.get('values') or {}).items() if str(val).strip() != ''}
        r = rhs.subs(vals)
        if not r.free_symbols:
            exact = _sp.nsimplify(r) if not r.has(_sp.Float) else None
            num = _sp.N(r, 6)
            shown = _tex(num) if exact is None or exact == num else _tex(exact) + r' \approx ' + _tex(num)
        else:
            shown = _tex(_sp.simplify(r))
        out.append((_tex(lhs) + ' = ' if lhs is not None else '') + shown)
    else:
        raise ValueError('unknown operation ' + op)
    return _json.dumps({'results': out, 'notes': [{'kind': k, 'vars': a, 'of': b} for k, a, b in _NOTES]})
# ---- equation → Python function, and back
def mk_code(sides, names, fname, label, tex):
    ex = _side(sides, names)
    lhs, rhs = (ex[0], ex[1]) if len(ex) == 2 else (None, ex[0])
    rhs = _work(rhs)
    if rhs.has(_sp.Integral, _sp.Derivative, _sp.Limit):
        raise ValueError('no closed form')
    args = sorted(rhs.free_symbols, key=lambda s: sides[-1].find(str(s)) if str(s) in sides[-1] else 999)
    from sympy.printing.pycode import PythonCodePrinter
    body = PythonCodePrinter({'standard': 'python3'}).doprint(rhs)
    h = _hl.sha1(tex.encode('utf-8')).hexdigest()[:10]
    doc = (str(lhs) + ' = ' if lhs is not None else '') + str(rhs)
    lines = ['# markooj: eq=' + (label or '') + ' tex=' + h + '  (Markooj keeps this function and the equation in step)', 'import math', '', '',
             'def ' + fname + '(' + ', '.join(str(a) for a in args) + '):',
             '    """' + doc.replace('"""', '') + '"""',
             '    return ' + body]
    return _json.dumps({'code': '\n'.join(lines) + '\n', 'args': [str(a) for a in args], 'hash': h, 'lhs': str(lhs) if lhs is not None else ''})
# ---- graphs: the right side as JavaScript (fast enough for live sliders), with its variables
def mk_js(sides, names):
    del _NOTES[:]
    ex = _side(sides, names)
    lhs, rhs = (ex[0], ex[1]) if len(ex) == 2 else (None, ex[0])
    rhs = _work(rhs)
    if rhs.has(_sp.Integral, _sp.Derivative, _sp.Limit, _sp.Sum, _sp.Product):
        raise ValueError('no closed form')
    from sympy.printing.jscode import jscode
    args = sorted(rhs.free_symbols, key=str)
    return _json.dumps({'js': jscode(rhs), 'args': [str(a) for a in args], 'argsTex': [_tex(a) for a in args],
                        'lhs': str(lhs) if lhs is not None else '', 'lhsTex': _tex(lhs) if lhs is not None else '',
                        'notes': [{'kind': k, 'vars': a, 'of': b} for k, a, b in _NOTES]})
def mk_tex_hash(tex):
    return _hl.sha1(tex.encode('utf-8')).hexdigest()[:10]
def mk_from_code(code, lhs_tex):
    import ast
    tree = ast.parse(code)
    fn = next((n for n in ast.walk(tree) if isinstance(n, ast.FunctionDef)), None)
    if fn is None:
        raise ValueError('no function in the code')
    ret = next((n for n in ast.walk(fn) if isinstance(n, ast.Return)), None)
    if ret is None:
        raise ValueError('the function returns nothing')
    src = ast.unparse(ret.value).replace('math.', '')
    names = [a.arg for a in fn.args.args]
    r = _p(src, names)
    return _json.dumps({'tex': (lhs_tex + ' = ' if lhs_tex else '') + _tex(r)})
def mk_table_test(sides, names, rows, tol):
    ex = _side(sides, names)
    lhs, rhs = (ex[0], ex[1]) if len(ex) == 2 else (None, ex[0])
    rhs = _work(rhs)
    args = sorted(rhs.free_symbols, key=str)
    f = _sp.lambdify(args, rhs, 'math')
    out = []
    for r in rows:
        try:
            vals = [float(r[str(a)]) for a in args]
            got = float(f(*vals))
            want = r.get('__expected')
            ok = None
            if want not in (None, ''):
                w = float(want)
                ok = abs(got - w) <= tol * max(abs(w), 1e-12)
            out.append({'got': got, 'ok': ok})
        except Exception as e:
            out.append({'error': str(e)})
    return _json.dumps({'args': [str(a) for a in args], 'rows': out})
# ---- units
_UNIT_NS = {k: getattr(_u, k) for k in dir(_u) if not k.startswith('_')}
_UNIT_NS.update({'degC': _u.kelvin, 'L': _u.liter, 'l': _u.liter, 'h': _u.hour, 'min': _u.minute, 'ha': _u.hectare if hasattr(_u, 'hectare') else _u.meter**2 * 10000, 'Pa': _u.pascal, 'kPa': _u.kilo * _u.pascal, 'MPa': _u.mega * _u.pascal, 'kN': _u.kilo * _u.newton, 'mm': _u.millimeter, 'cm': _u.centimeter, 'km': _u.kilometer})
def _unit(s):
    s = str(s).strip()
    if s in ('', '-', '1', 'dimensionless', 'none'):
        return _sp.Integer(1)
    s = s.replace('^', '**').replace('·', '*').replace('⋅', '*')
    import re
    s = re.sub(r'(?<=[A-Za-z0-9)])\s+(?=[A-Za-z(])', '*', s)
    return _parse(s, local_dict=_UNIT_NS, transformations=_std)
def _dims(d):
    dd = _SI.get_dimension_system().get_dimensional_dependencies(d)
    return {str(k.args[0]) if k.args else str(k): str(v) for k, v in dd.items()}
def mk_units(sides, names, units):
    ex = _side(sides, names)
    q = {}
    missing = []
    for n in names:
        if n in units and str(units[n]).strip() != '':
            q[_sp.Symbol(n)] = _unit(units[n])
        else:
            missing.append(n)
    # ∂Q/∂x quantities: Q's units over x's (when both are known)
    for e in ex:
        for s in e.free_symbols:
            info = _DINFO.get(str(s))
            if info and s not in q:
                v_, x_, k_ = info
                if v_ in units and x_ in units:
                    q[s] = _unit(units[v_]) / _unit(units[x_]) ** k_
    def plain(e):
        # units of calculus: ∫ f dz is f·z, ∂f/∂x is f/x, a sum has the units of its terms, a limit of its expression
        e = e.replace(lambda x: isinstance(x, _sp.Integral), lambda x: x.function * _sp.Mul(*[l[0] for l in x.limits]))
        e = e.replace(lambda x: isinstance(x, _sp.Derivative), lambda x: x.expr / _sp.Mul(*[v**c for v, c in x.variable_count]))
        e = e.replace(lambda x: isinstance(x, (_sp.Sum, _sp.Product)), lambda x: x.function)
        e = e.replace(lambda x: isinstance(x, _sp.Limit), lambda x: x.args[0])
        return e
    def dim(e):
        f, d = _SI._collect_factor_and_dimension(plain(e).subs(q))
        return d
    res = {'missing': missing, 'sides': []}
    try:
        for e in ex:
            res['sides'].append(_dims(dim(e)))
        # "… = 0" fits any units: only the other side has to agree with itself
        res['ok'] = len(ex) < 2 or ex[0] == 0 or ex[1] == 0 or res['sides'][0] == res['sides'][1]
    except ValueError as err:
        res['ok'] = False
        res['error'] = str(err)
    return _json.dumps(res)
`;
  let ready = null;
  /** Python with SymPy, loaded once. Throws a friendly error when the Python feature is not installed. */
  function engine() {
    if (!ready) {
      ready = (async () => {
        const p = await app.developer.loadPython();
        await p.loadPackage(['sympy'], { messageCallback: () => {}, errorCallback: m => console.warn('sympy:', m) }); // quietly: no console output
        const ns = p.toPy({}); p.runPython(PY, { globals: ns });
        return { p, ns, fn: name => ns.get(name) };
      })();
      ready.catch(() => { ready = null; });
    }
    return ready;
  }
  const call = async (name, ...args) => { const e = await engine(); const f = e.fn(name); try { return JSON.parse(String(f(...args.map(a => (a == null ? undefined /* → None */ : typeof a === 'object' ? e.p.toPy(a) : a))))); } finally { f.destroy?.(); } };
  function parseSides(tex) {
    const sides = sidesOf(tex); const names = new Set(); const py = [];
    for (const s of sides) { const r = latexToPy(s, { d: dMeaning() }); py.push(r.py); r.names.forEach(n => names.add(n)); }
    return { sides, py, names: [...names] };
  }
  /** Equation analysis → [LaTeX results]. op: simplify | expand | factor | diff | integrate | solve | subs */
  async function analyze(tex, op, varName, extra) {
    const e = parseSides(tex);
    const r = await call('mk_math', op, e.py, e.names, varName || null, extra || {});
    const out = r.results.slice(); out.notes = r.notes || []; // notes: [{kind: 'const', vars, of}]
    return out;
  }

  // =============================================================== finding equations in the document
  /** {tex, start, end, label} of the n-th display equation with this source in the document, or null. */
  function locate(doc, tex, nth = 0) {
    const text = doc.text || '';
    const re = /\$\$([\s\S]*?)\$\$([ \t]*\{[^}\n]*\})?/g; let m, k = 0;
    while ((m = re.exec(text))) {
      if (m[1].trim() === String(tex).trim()) { if (k++ === nth) { const lab = (/#eq:([\w:.-]+)/.exec(m[2] || '') || /\\label\{(?:eq:)?([^}]+)\}/.exec(m[1]) || [])[1] || ''; return { tex: m[1].trim(), start: m.index, end: m.index + m[0].length, label: lab }; } }
    }
    return null;
  }
  const nthOf = el => { const tex = el.getAttribute('data-tex'); const page = el.closest('.mk-page'); if (!page) return 0; return [...page.querySelectorAll('.mk-math.display')].filter(x => x.getAttribute('data-tex') === tex).indexOf(el); };
  const refFor = eq => (eq.label ? `@eq:${eq.label}` : app.t('the equation above'));
  function insertAfter(doc, eq, block) {
    const text = doc.text; let at = eq.end;
    // after the "where" paragraph that follows the equation, if any
    const after = text.slice(at), m = /^\s*\n(?:[ \t]*\n)?((?:where|with|in which)\b[^\n]*(?:\n(?!\s*\n)[^\n]*)*)/i.exec(after);
    if (m) at += m[0].length;
    const insert = '\n\n' + block.trim() + '\n';
    doc.setText(text.slice(0, at) + insert + text.slice(at), 'math');
    try { app.editors.active()?.refresh?.(); } catch {}
  }
  // the line written above a result (translated with the interface; {ref} is the equation, {var} the variable)
  const OP_TEXT = {
    simplify: app.tm('Simplifying {ref}:'), expand: app.tm('Expanding {ref}:'), factor: app.tm('Factoring {ref}:'),
    diff: app.tm('Differentiating {ref} with respect to {var}:'), integrate: app.tm('Integrating {ref} with respect to {var}:'),
    solve: app.tm('Solving {ref} for {var}:'), subs: app.tm('Putting in the values:'),
  };
  const varTex = v => String(v).replace(/_(\w+)$/, '_{$1}').replace(/^(alpha|beta|gamma|delta|epsilon|zeta|eta|theta|iota|kappa|lambda|mu|nu|xi|rho|sigma|tau|upsilon|phi|chi|psi|omega|Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Upsilon|Phi|Psi|Omega)/, '\\$1');

  // =============================================================== units from the "where" text and front matter
  function unitsFor(doc, eq) {
    const units = {};
    try { const m = mk.frontMatter.parse(doc.text || '').meta || {}; if (m.units && typeof m.units === 'object') Object.assign(units, m.units); } catch {}
    const after = (doc.text || '').slice(eq.end, eq.end + 1500).split(/\n\s*\n\s*(?=[^\sw])/)[0];
    // $Q$ is the discharge (m³/s) · $n$ = Manning's roughness [s/m^{1/3}] · $g$ … in m/s²
    const re = /\$([^$]+)\$[^$()\[\]\n]{0,80}?[([]\s*([^()\[\]\n]{1,30}?)\s*[)\]]/g; let m;
    while ((m = re.exec(after))) {
      let name; try { name = latexToPy(m[1], { d: dMeaning() }).names[0]; } catch { continue; }
      const u = m[2].replace(/\$|\\,|\\mathrm\{([^}]*)\}|\\text\{([^}]*)\}/g, (a, x, y) => x || y || '').replace(/\^\{([^}]*)\}/g, '^($1)').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, s => '^(' + [...s].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c) >= 0 ? '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c) : '-').join('') + ')').replace(/−/g, '-');
      if (name && !(name in units)) units[name] = /^(-|–|—|dimensionless|none|unitless)$/i.test(u.trim()) ? '1' : u.trim();
    }
    return units;
  }
  const dimText = d => { const SYM = { length: 'm', mass: 'kg', time: 's', temperature: 'K', current: 'A', amount_of_substance: 'mol', luminous_intensity: 'cd' }; const parts = Object.entries(d || {}).map(([k, v]) => SYM[k] + (v === '1' ? '' : '^' + v)); return parts.length ? parts.join('·') : app.t('no units'); };
  async function checkUnits(doc, eq) {
    const e = parseSides(eq.tex);
    const units = unitsFor(doc, eq);
    const r = await call('mk_units', e.py, e.names, units);
    return { ...r, units, names: e.names };
  }

  // =============================================================== equation ↔ code
  const fnName = (eq, lhs) => (eq.label ? eq.label.replace(/[^A-Za-z0-9_]/g, '_') : 'compute_' + (lhs || 'value')).replace(/^(\d)/, '_$1');
  async function makeCode(doc, eq) {
    const e = parseSides(eq.tex);
    const lhs = e.sides.length === 2 ? latexToPy(e.sides[0], { d: dMeaning() }).py : '';
    const r = await call('mk_code', e.py, e.names, fnName(eq, lhs.replace(/[^A-Za-z0-9_]/g, '')), eq.label || '', eq.tex);
    return r;
  }
  const CODE_RE = /```python[^\n]*\n# markooj: eq=([\w:.-]*) tex=([0-9a-f]{10})[^\n]*\n([\s\S]*?)```/g;
  function linkedCode(doc) { const out = []; let m; CODE_RE.lastIndex = 0; while ((m = CODE_RE.exec(doc.text || ''))) out.push({ label: m[1], hash: m[2], start: m.index, end: m.index + m[0].length, code: m[0].replace(/^```python[^\n]*\n/, '').replace(/```$/, '') }); return out; }
  async function stale(doc) {
    const out = [];
    for (const c of linkedCode(doc)) {
      if (!c.label) continue;
      const re = new RegExp('\\$\\$([\\s\\S]*?)\\$\\$[ \\t]*\\{[^}\\n]*#eq:' + c.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^}\\n]*\\}');
      const m = re.exec(doc.text); if (!m) continue;
      const h = await call('mk_tex_hash', m[1].trim()).catch(() => null);
      if (h && h !== c.hash) out.push({ ...c, eqTex: m[1].trim() });
    }
    return out;
  }
  // after an edit, an equation with linked code that changed gets a gentle offer (once per change)
  const offered = new Set();
  app.events?.on?.('doc:changed', app.debounce ? app.debounce(async ({ doc, origin } = {}) => {
    if (!doc || doc.kind !== 'markdown' || origin === 'math' || !app.developer?.pythonReady || !/# markooj: eq=/.test(doc.text || '')) return;
    for (const c of await stale(doc).catch(() => [])) {
      const key = c.label + ':' + c.eqTex; if (offered.has(key)) continue; offered.add(key);
      toast(app.t('Equation {ref} changed. Update its Python function to match?', { ref: '(' + c.label + ')' }), { kind: 'info', timeout: 12000, actions: [{ label: app.t('Update code'), run: () => updateCode(doc, c.label) }] });
    }
  }, 1500) : () => {});
  async function updateCode(doc, label) {
    const c = linkedCode(doc).find(x => x.label === label); if (!c) return false;
    const eq = locateLabel(doc, label); if (!eq) return false;
    const r = await makeCode(doc, eq);
    const text = doc.text; doc.setText(text.slice(0, c.start) + '```python\n' + r.code + '```' + text.slice(c.end), 'math');
    try { app.editors.active()?.refresh?.(); } catch {}
    toast(app.t('The Python function matches the equation again.'), { kind: 'ok' });
    return true;
  }
  function locateLabel(doc, label) {
    const re = /\$\$([\s\S]*?)\$\$([ \t]*\{[^}\n]*\})?/g; let m;
    while ((m = re.exec(doc.text || ''))) { const l = (/#eq:([\w:.-]+)/.exec(m[2] || '') || /\\label\{(?:eq:)?([^}]+)\}/.exec(m[1]) || [])[1]; if (l === label) return { tex: m[1].trim(), start: m.index, end: m.index + m[0].length, label }; }
    return null;
  }
  async function equationFromCode(doc, eq) {
    const c = linkedCode(doc).find(x => x.label && x.label === eq.label); if (!c) { toast(app.t('This equation has no linked Python function yet. Use Make Python function first.'), { kind: 'info' }); return false; }
    const sides = sidesOf(eq.tex);
    const r = await call('mk_from_code', c.code, sides.length === 2 ? sides[0] : '');
    const text = doc.text; const at = eq.start; const blk = text.slice(eq.start, eq.end).replace(eq.tex, r.tex);
    doc.setText(text.slice(0, at) + blk + text.slice(eq.end), 'math');
    const nc = await makeCode(doc, { ...eq, tex: r.tex }); const t2 = doc.text; const c2 = linkedCode(doc).find(x => x.label === eq.label);
    if (c2) doc.setText(t2.slice(0, c2.start) + '```python\n' + nc.code + '```' + t2.slice(c2.end), 'math');
    try { app.editors.active()?.refresh?.(); } catch {}
    toast(app.t('The equation now matches its Python function.'), { kind: 'ok' });
    return true;
  }
  /** Tables on the page: [{el, head:[…], rows:[[…]]}] */
  function tablesIn(page) {
    return [...(page?.querySelectorAll('table') || [])].map(t => {
      const head = [...t.querySelectorAll('thead th, tr:first-child th')].map(x => x.textContent.trim());
      const rows = [...t.querySelectorAll('tbody tr')].map(tr => [...tr.children].map(td => td.textContent.trim()));
      return { el: t, head, rows };
    }).filter(t => t.head.length && t.rows.length);
  }
  // "Q (m³/s)", "R_h", "$R_h$", "Rh" → the variable it names
  const headVar = (h, names) => {
    const bare = h.replace(/\s*[([][^)\]]*[)\]]\s*$/, '').replace(/\$/g, '').replace(/\\/g, '').replace(/[{}]/g, '').trim();
    return names.find(n => n === bare || n.replace(/_/g, '') === bare.replace(/_/g, '') || n.toLowerCase() === bare.toLowerCase()) || null;
  };
  async function testTable(eq, table, tol = 0.01) {
    const e = parseSides(eq.tex);
    const lhs = e.sides.length === 2 ? latexToPy(e.sides[0], { d: dMeaning() }).names[0] : null;
    const map = table.head.map(h => headVar(h, lhs ? [...e.names, lhs] : e.names));
    const rows = table.rows.map(r => { const o = {}; map.forEach((v, i) => { if (v) o[v === lhs ? '__expected' : v] = (r[i] || '').replace(/,/g, '').replace(/[−–]/g, '-'); }); return o; });
    const r = await call('mk_table_test', e.py, e.names, rows, tol);
    return { ...r, lhs, map, inputs: rows }; // r.rows: the computed results
  }

  // =============================================================== the Math panel
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const katexHtml = t => { try { return window.katex.renderToString(t, { displayMode: true, throwOnError: false }); } catch { return esc(t); } };
  /** "Here c and u are taken as constant with respect to z." for each note (math: the names as $…$ for the document) */
  function noteLines(notes, math) {
    const list = a => { const x = a.map(n => (math ? '$' + varTex(n) + '$' : n)); return x.length > 1 ? x.slice(0, -1).join(', ') + ' ' + app.t('and@@list') + ' ' + x[x.length - 1] : x[0]; };
    return (notes || []).filter(n => n.kind === 'const').map(n => app.t('Here {vars} are taken as constant with respect to {of}.', { vars: list(n.vars), of: list(n.of) }));
  }
  let lastEq = null; // {el, doc}
  async function openPanel(el = lastEq?.el) {
    const doc = app.docs.active();
    if (!doc || doc.kind !== 'markdown') return false;
    if (!el) { toast(app.t('Right-click an equation on the page, then choose Math with this equation.'), { kind: 'info' }); return false; }
    const tex = el.getAttribute('data-tex') || ''; const eq = locate(doc, tex, nthOf(el));
    if (!eq) { toast(app.t('Markooj could not find this equation in the text. Save, then try again.'), { kind: 'warn' }); return false; }
    let parsed;
    try { parsed = parseSides(tex); } catch (e) { toast(app.t('This equation cannot be used for math yet: {reason}', { reason: e.message }), { kind: 'warn' }); return false; }
    let vars = parsed.names.slice();
    // differentiate and integrate by a variable of the right side (by Q in "Q = …" would give 0); solve for any
    let rhsVars = vars;
    function reparse() {
      try { parsed = parseSides(tex); } catch (e) { outEl.innerHTML = '<div class="mk-mx-err">' + esc(app.t('This equation cannot be used for math yet: {reason}', { reason: e.message })) + '</div>'; return; }
      vars = parsed.names.slice(); rhsVars = vars;
      try { if (parsed.sides.length === 2) { const r = latexToPy(parsed.sides[1], { d: dMeaning() }).names; if (r.length) rhsVars = vars.filter(n => r.includes(n)); } } catch {}
    }
    try { if (parsed.sides.length === 2) { const r = latexToPy(parsed.sides[1], { d: dMeaning() }).names; if (r.length) rhsVars = vars.filter(n => r.includes(n)); } } catch {}
    const varsFor = o => (o === 'solve' ? vars : rhsVars);
    const body = document.createElement('div'); body.className = 'mk-mx';
    body.innerHTML = `<div class="mk-mx-eq">${katexHtml(tex)}</div>
      <div class="mk-mx-row"><span class="mk-mx-l">${esc(app.t('Do'))}</span><div class="mk-mx-ops"></div></div>
      <div class="mk-mx-row mk-mx-varrow"><span class="mk-mx-l">${esc(app.t('With respect to'))}</span><div class="mk-mx-vars"></div></div>
      <div class="mk-mx-row mk-mx-drow" hidden><span class="mk-mx-l">${esc(app.t('A plain “d” is'))}</span><div class="mk-mx-dopts"></div></div>
      <div class="mk-mx-row mk-mx-lim" hidden><span class="mk-mx-l">${esc(app.t('From / to'))}</span><input class="mk-mx-in" data-k="from" placeholder="${esc(app.t('optional'))}"><input class="mk-mx-in" data-k="to" placeholder="${esc(app.t('optional'))}"></div>
      <div class="mk-mx-row mk-mx-vals" hidden><span class="mk-mx-l">${esc(app.t('Values'))}</span><div class="mk-mx-valbox"></div></div>
      <div class="mk-mx-out" aria-live="polite"></div>`;
    const OPS = [['simplify', app.t('Simplify')], ['expand', app.t('Expand')], ['factor', app.t('Factor')], ['solve', app.t('Solve for')], ['diff', app.t('Differentiate')], ['integrate', app.t('Integrate')], ['subs', app.t('Put in values')]];
    let op = 'simplify', v = rhsVars[0] || vars[0] || null, results =[];
    const opsEl = body.querySelector('.mk-mx-ops'), varsEl = body.querySelector('.mk-mx-vars'), outEl = body.querySelector('.mk-mx-out');
    const chip = (label, on, fn, html) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mk-mx-chip' + (on ? ' on' : ''); if (html) b.innerHTML = html; else b.textContent = label; b.addEventListener('click', fn); return b; };
    const valBox = body.querySelector('.mk-mx-valbox');
    for (const n of vars) { const l = document.createElement('label'); l.className = 'mk-mx-val'; l.innerHTML = `<span>${window.katex ? window.katex.renderToString(varTex(n), { throwOnError: false }) : esc(n)}</span><input class="mk-mx-in" data-v="${esc(n)}" inputmode="decimal">`; valBox.append(l); }
    function draw() {
      opsEl.textContent = ''; OPS.forEach(([k, l]) => opsEl.append(chip(l, k === op, () => { op = k; draw(); run(); })));
      const vs = varsFor(op); if (!vs.includes(v)) v = vs[0] || null;
      varsEl.textContent = ''; vs.forEach(n => varsEl.append(chip(n, n === v, () => { v = n; draw(); run(); }, window.katex ? window.katex.renderToString(varTex(n), { throwOnError: false }) : null)));
      body.querySelector('.mk-mx-varrow').hidden = !['solve', 'diff', 'integrate'].includes(op);
      body.querySelector('.mk-mx-lim').hidden = op !== 'integrate';
      // how to read a plain d (only shown when the equation has one): a derivative (dz) or a variable (d·z)
      const dRow = body.querySelector('.mk-mx-drow'), dOpts = body.querySelector('.mk-mx-dopts');
      dRow.hidden = !/(^|[^\\a-zA-Z])d(?!_)/.test(tex.replace(/\\[a-zA-Z]+/g, ' '));
      dOpts.textContent = '';
      for (const [k, l] of [['derivative', app.t('a derivative (dz)')], ['variable', app.t('a variable (d × z)')]]) dOpts.append(chip(l, dMeaning() === k, () => { app.settings.set('math.dMeaning', k); reparse(); draw(); run(); }));
      body.querySelector('.mk-mx-vals').hidden = op !== 'subs';
    }
    let seq = 0;
    async function run() {
      const my = ++seq; outEl.innerHTML = `<div class="mk-mx-wait">${esc(app.developer?.pythonReady ? app.t('Working…') : app.t('Starting the math engine… (the first time takes a few seconds)'))}</div>`;
      const extra = {};
      if (op === 'integrate') { for (const k of ['from', 'to']) { const x = body.querySelector(`.mk-mx-lim [data-k="${k}"]`).value.trim(); if (x) { try { extra[k] = latexToPy(x, { d: dMeaning() }).py; } catch { extra[k] = x; } } } }
      if (op === 'subs') { extra.values = {}; for (const i of valBox.querySelectorAll('input')) if (i.value.trim()) extra.values[i.dataset.v] = i.value.trim().replace(',', '.'); }
      try {
        const r = await analyze(tex, op, v, extra);
        if (my !== seq) return;
        results = r; outEl.innerHTML = r.map(t => `<div class="mk-mx-res">${katexHtml(t)}</div>`).join('') + noteLines(r.notes).map(n => `<p class="mk-mx-note">${esc(n)}</p>`).join('');
      } catch (e) {
        if (my !== seq) return;
        results = [];
        const msg = /no closed form/.test(e.message) ? app.t('This integral has no formula Markooj can write. Try limits, or simplify first.') : /no solution/.test(e.message) ? app.t('No solution for this variable.') : e.pyFeature || e.pyMissing ? app.t('Install Python from File → Options → Features to use the math engine.') : app.t('Markooj could not do this step: {reason}', { reason: String(e.message || e).split('\n').filter(Boolean).pop() });
        outEl.innerHTML = `<div class="mk-mx-err">${esc(msg)}</div>`;
      }
    }
    body.addEventListener('input', e => { if (e.target.matches('.mk-mx-in')) { clearTimeout(run.t); run.t = setTimeout(run, 350); } });
    draw(); run();
    const v2 = await app.ui.dialog({ title: app.t('Math with this equation'), icon: 'sigma', wide: true, body, buttons: [{ label: app.t('Close'), value: null }, { label: app.t('Insert below'), value: 'insert', primary: true }] });
    if (v2 === 'insert' && results.length) {
      const line = app.t(OP_TEXT[op], { ref: refFor(eq), var: '$' + varTex(v) + '$' });
      const notes = noteLines(results.notes, true).map(n => '*' + n + '*');
      insertAfter(doc, eq, line + '\n\n' + results.map(r => '$$\n' + r + '\n$$').join('\n\n') + (notes.length ? '\n\n' + notes.join(' ') : ''));
      return true;
    }
    return false;
  }

  // =============================================================== commands, right-click
  async function withEquation(fn, el = lastEq?.el) {
    const doc = app.docs.active();
    if (!el || !doc) { toast(app.t('Right-click an equation on the page first.'), { kind: 'info' }); return null; }
    const eq = locate(doc, el.getAttribute('data-tex') || '', nthOf(el));
    if (!eq) { toast(app.t('Markooj could not find this equation in the text. Save, then try again.'), { kind: 'warn' }); return null; }
    try { return await fn(doc, eq); }
    catch (e) { app.ui.fail?.(e, { lead: e instanceof TexError ? app.t('This equation cannot be used for math yet: {reason}', { reason: e.message }) : e.pyFeature || e.pyMissing ? app.t('Install Python from File → Options → Features to use the math engine.') : app.t('Check the equation, then try again.') }); return null; }
  }
  const makeFunction = el => withEquation(async (doc, eq) => {
    const r = await makeCode(doc, eq);
    if (linkedCode(doc).some(c => c.label && c.label === eq.label)) return updateCode(doc, eq.label);
    insertAfter(doc, eq, '```python\n' + r.code + '```');
    toast(eq.label ? app.t('A Python function for the equation is below it. Markooj keeps the two in step.') : app.t('A Python function is below the equation. Give the equation a label (References → Insert Caption) so Markooj can keep the two in step.'), { kind: 'ok', timeout: 8000 });
    return r;
  }, el);
  const fromCode = el => withEquation((doc, eq) => equationFromCode(doc, eq), el);
  const unitsCheck = el => withEquation(async (doc, eq) => {
    const r = await checkUnits(doc, eq);
    const body = document.createElement('div'); body.className = 'mk-mx';
    const ul = r.names.map(n => `<li>${window.katex ? window.katex.renderToString(varTex(n), { throwOnError: false }) : esc(n)}: <b>${esc(r.units[n] || '—')}</b></li>`).join('');
    let verdict;
    const DIM = { length: app.t('a length (m)'), time: app.t('a time (s)'), mass: app.t('a mass (kg)'), temperature: app.t('a temperature (K)') };
    const dimWord = s => { const m = /Dimension\(([^)]*)\)/.exec(s); if (!m) return s; const b = m[1].split(',')[0].trim(); return DIM[b] || b.replace(/\*\*/g, '^').replace(/\*/g, '·'); };
    const mm = r.error && /is (Dimension\([^)]*\)), but it should be (Dimension\([^)]*\)|[^"]+)/.exec(r.error);
    if (r.error) verdict = `<div class="mk-mx-err">${esc(mm ? app.t('One added term is {got}, but the others are {want}. Terms you add or subtract must have the same units.', { got: dimWord(mm[1]), want: dimWord(mm[2]) }) : app.t('The units do not match: {detail}', { detail: r.error.replace(/Dimension\(([^,)]*)[^)]*\)/g, '$1') }))}</div>`;
    else if (r.ok) verdict = `<div class="mk-mx-ok">${esc(r.missing.length ? app.t('Both sides match ({units}), counting the variables without units as having none.', { units: dimText(r.sides[0]) }) : app.t('Both sides have the same units: {units}.', { units: dimText(r.sides[0]) }))}</div>`;
    else verdict = `<div class="mk-mx-err">${esc(app.t('The left side is {left}, the right side is {right}. Check the units of the variables, or the equation.', { left: dimText(r.sides[0]), right: dimText(r.sides[1]) }))}</div>`;
    body.innerHTML = `<div class="mk-mx-eq">${katexHtml(eq.tex)}</div>${verdict}<p class="mk-mx-note">${esc(app.t('Units come from the text after the equation, such as “$Q$ is the discharge (m³/s)”, or from units: in the document properties.'))}</p><ul class="mk-mx-units">${ul}</ul>`
      + (r.missing.length ? `<p class="mk-mx-note">${esc(app.t('No units found for: {names}. Add them after the equation, in brackets.', { names: r.missing.join(', ') }))}</p>` : '');
    await app.ui.dialog({ title: app.t('Check units'), icon: 'sigma', body, buttons: [{ label: app.t('Close'), value: null, primary: true }] });
    return r;
  }, el);
  const tableTest = el => withEquation(async (doc, eq) => {
    const page = (el || lastEq?.el)?.closest('.mk-page');
    const tables = tablesIn(page);
    if (!tables.length) { toast(app.t('Add a table whose column headers are the variables (for example Q, n, A, R, S), then test again.'), { kind: 'info' }); return null; }
    const e = parseSides(eq.tex); const lhs = e.sides.length === 2 ? latexToPy(e.sides[0], { d: dMeaning() }).names[0] : null;
    const all = lhs ? [...e.names, lhs] : e.names;
    const t = tables.find(x => x.head.filter(h => headVar(h, all)).length >= 2) || tables[0];
    const r = await testTable(eq, t);
    const body = document.createElement('div'); body.className = 'mk-mx';
    const cols = t.head.map((h, i) => (r.map[i] ? h : null));
    const rowsHtml = t.rows.map((row, i) => { const x = r.rows[i] || {}; return `<tr>${row.map((c, j) => (cols[j] ? `<td>${esc(c)}</td>` : '')).join('')}<td>${x.error ? esc(x.error) : esc(Number(x.got).toPrecision(5))}</td><td>${x.ok == null ? '' : x.ok ? '✓' : '✗'}</td></tr>`; }).join('');
    const pass = r.rows.filter(x => x.ok).length, failed = r.rows.filter(x => x.ok === false).length;
    body.innerHTML = `<div class="mk-mx-eq">${katexHtml(eq.tex)}</div><div class="${failed ? 'mk-mx-err' : 'mk-mx-ok'}">${esc(lhs ? app.t('{pass} of {count} rows match within 1%.', { pass, count: r.rows.length }) : app.t('Computed for every row.'))}</div>`
      + `<div class="mk-mx-tbl"><table><thead><tr>${cols.filter(Boolean).map(h => `<th>${esc(h)}</th>`).join('')}<th>${esc(app.t('Computed'))}</th><th></th></tr></thead><tbody>${rowsHtml}</tbody></table></div>`;
    await app.ui.dialog({ title: app.t('Test against a table'), icon: 'table', wide: true, body, buttons: [{ label: app.t('Close'), value: null, primary: true }] });
    return r;
  }, el);

  const C = (id, def) => app.commands.register(id, { category: app.tm('Insert'), ...def });
  C('math.panel', { label: app.tm('Math with this equation…'), icon: 'sigma', description: app.tm('Simplify, expand, factor, solve, differentiate, integrate or put in values, and insert the result under the equation.'), run: () => openPanel() });
  C('math.makeFunction', { label: app.tm('Make Python function'), icon: 'dev-python', description: app.tm('Write a Python function for the equation under it, kept in step with the equation.'), run: () => makeFunction() });
  C('math.fromCode', { label: app.tm('Update equation from code'), icon: 'dev-python', description: app.tm('Rewrite the equation from its linked Python function.'), run: () => fromCode() });
  C('math.testTable', { label: app.tm('Test against a table'), icon: 'table', description: app.tm('Compute the equation for every row of a table whose columns are its variables, and compare with the expected column.'), run: () => tableTest() });
  C('math.checkUnits', { label: app.tm('Check units'), icon: 'sigma', description: app.tm('Check that both sides of the equation, and every added term, have the same units.'), run: () => unitsCheck() });
  /** the equation menu items for figure-export's right-click menu */
  function menuItems(f) {
    if (!f || f.kind !== 'equation') return [];
    const el = f.el.closest('.mk-math') || f.el.closest('.katex-display')?.closest('.mk-math') || f.el;
    lastEq = { el, doc: app.docs.active() };
    return [
      { sep: 1 },
      { label: app.t('Math with this equation…'), icon: 'sigma', run: () => openPanel(el) },
      { label: app.t('Graph this equation…'), icon: 'mk-chart', run: () => app.mathGraph?.open?.(el) },
      { label: app.t('Check units'), icon: 'sigma', run: () => unitsCheck(el) },
      { label: app.t('Make Python function'), icon: 'dev-python', run: () => makeFunction(el) },
      { label: app.t('Update equation from code'), icon: 'dev-python', run: () => fromCode(el) },
      { label: app.t('Test against a table'), icon: 'table', run: () => tableTest(el) },
    ];
  }

  const st = document.createElement('style');
  st.textContent = '.mk-mx{display:flex;flex-direction:column;gap:10px;min-width:460px}.mk-mx-eq{padding:8px 12px;border-radius:10px;background:var(--hover);overflow-x:auto}.mk-mx-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.mk-mx-row[hidden]{display:none}.mk-mx-l{width:110px;font-size:12.5px;color:var(--text-2)}.mk-mx-ops,.mk-mx-vars,.mk-mx-valbox{display:flex;flex-wrap:wrap;gap:6px;flex:1}.mk-mx-chip{border:.5px solid var(--line);background:var(--surface);color:var(--text);border-radius:999px;padding:4px 12px;font:inherit;font-size:13px;cursor:pointer}.mk-mx-chip:hover{background:var(--hover)}.mk-mx-chip.on{background:var(--accent);border-color:var(--accent);color:#fff}.mk-mx-in{font:inherit;font-size:13px;padding:5px 8px;border-radius:7px;border:.5px solid var(--line);background:var(--surface);color:var(--text);width:110px}.mk-mx-val{display:inline-flex;align-items:center;gap:6px}.mk-mx-out{min-height:56px;border-top:.5px solid var(--line);padding-top:8px;overflow-x:auto}.mk-mx-wait,.mk-mx-note{color:var(--text-2);font-size:12.5px;margin:0}.mk-mx-err{color:#c0392b;font-size:13px}.mk-mx-ok{color:#1f8a3b;font-size:13px;font-weight:600}.mk-mx-units{margin:0;padding-inline-start:18px;font-size:13px}.mk-mx-tbl{max-height:46vh;overflow:auto}.mk-mx-tbl table{border-collapse:collapse;font-size:12.5px}.mk-mx-tbl th,.mk-mx-tbl td{border:.5px solid var(--line);padding:3px 8px;text-align:end}';
  document.head.append(st);

  app.mathEngine = { _lastEl: () => lastEq?.el || null, call, dMeaning, varTex, refFor, insertAfter, nthOf, TexError, latexToPy, sidesOf, parseSides, analyze, unitsFor, checkUnits, makeCode, linkedCode, stale, updateCode, equationFromCode, testTable, tablesIn, locate, locateLabel, openPanel, menuItems, engine, _headVar: headVar };

  // =============================================================== tests
  const A = app.assert || ((c, m) => { if (!c) throw new Error(m); });
  app.tests?.register?.('math: LaTeX is read the way engineers write it (fractions, powers, subscripts, Greek, implied multiplication)', () => {
    const t = s => latexToPy(s, { d: dMeaning() });
    A(t('\\frac{1}{n} A R_h^{2/3} S^{1/2}').py === '((1)/(n))*A*R_h**(2/3)*S**(1/2)', 'Manning: ' + t('\\frac{1}{n} A R_h^{2/3} S^{1/2}').py);
    A(JSON.stringify(t('\\frac{1}{n} A R_h^{2/3} S^{1/2}').names) === '["n","A","R_h","S"]', 'names with subscripts');
    A(t('\\frac{\\tau_b}{(\\rho_s - \\rho) g d}').py === '((tau_b)/((rho_s-rho)*g*d))' && t('\\frac{\\tau_b}{(\\rho_s - \\rho) g d}').names.includes('rho_s'), 'Shields: ' + t('\\frac{\\tau_b}{(\\rho_s - \\rho) g d}').py);
    A(t('\\sqrt{2 g h}').py === 'sqrt(2*g*h)' && t('\\sqrt[3]{x}').py === '((x)**(1/(3)))', 'roots');
    A(t('\\sin x + \\ln(y)').py === 'sin(x)+log((y))', 'functions: ' + t('\\sin x + \\ln(y)').py);
    A(t('e^{-k t}').py === 'E**(-k*t)', 'e is Euler: ' + t('e^{-k t}').py);
    A(JSON.stringify(sidesOf('Q = \\frac{1}{n} A \\label{eq:x}')) === JSON.stringify(['Q', '\\frac{1}{n} A']), 'sides');
    // calculus (PLAN-v6 item 102)
    const D = s => latexToPy(s, { d: 'derivative' }).py, V = s => latexToPy(s, { d: 'variable' }).py;
    A(D('\\int_0^h c u \\, dz') === 'Integral((c*u), (z, 0, h))', 'definite integral: ' + D('\\int_0^h c u \\, dz'));
    A(D('\\int x^2 \\mathrm{d}x') === 'Integral((x**(2)), x)', 'indefinite, \\mathrm{d}: ' + D('\\int x^2 \\mathrm{d}x'));
    A(D('\\frac{dQ}{dx}') === 'Derivative((Q), (x, 1))' && D('\\frac{d^2 h}{dx^2}') === 'Derivative((h), (x, 2))', 'derivatives: ' + D('\\frac{d^2 h}{dx^2}'));
    A(D('\\frac{\\partial A}{\\partial t} + \\frac{\\partial Q}{\\partial x}') === 'PDerivative((A), (t, 1))+PDerivative((Q), (x, 1))', 'partial: ' + D('\\frac{\\partial A}{\\partial t} + \\frac{\\partial Q}{\\partial x}'));
    A(D('\\frac{d}{dx}(x^3)') === 'Derivative(((x**(3))), (x, 1))', 'd/dx of a bracket: ' + D('\\frac{d}{dx}(x^3)'));
    A(D('\\sum_{i=1}^{n} p_i d_i') === 'Sum((p_i*d_i), (i, 1, n))', 'sum: ' + D('\\sum_{i=1}^{n} p_i d_i'));
    A(D('\\lim_{x \\to 0} \\frac{\\sin x}{x}') === 'Limit((((sin(x))/(x))), x, 0)', 'limit: ' + D('\\lim_{x \\to 0} \\frac{\\sin x}{x}'));
    A(D('\\frac{d_{50}}{d_{90}}') === '((d_50)/(d_90))' && D('\\frac{d}{D}') === '((d)/(D))', 'grain sizes stay ratios: ' + D('\\frac{d_{50}}{d_{90}}'));
    A(V('\\frac{dQ}{dx}') === '((d*Q)/(d*x))' && V('\\frac{\\mathrm{d}Q}{\\mathrm{d}x}') === 'Derivative((Q), (x, 1))', 'with “d is a variable”, dQ is d·Q but \\mathrm{d} is still a derivative: ' + V('\\frac{dQ}{dx}'));
    let threw = false; try { V('\\int u dz'); } catch (e) { threw = e instanceof TexError && /mathrm/.test(e.message); } A(threw, 'with “d is a variable”, an integral asks for \\mathrm{d}z');
    A(headVar('Q (m³/s)', ['Q', 'n']) === 'Q' && headVar('$R_h$', ['R_h']) === 'R_h' && headVar('Rh', ['R_h']) === 'R_h', 'table headers name variables');
    const doc = { text: '$$\nQ = \\frac{1}{n} A R^{2/3} S^{1/2}\n$$ {#eq:manning}\n\nwhere $Q$ is the discharge (m³/s), $n$ is Manning\'s roughness (s/m^{1/3}), $A$ the area (m²), $R$ the hydraulic radius (m) and $S$ the slope (-).\n' };
    const eq = locate(doc, 'Q = \\frac{1}{n} A R^{2/3} S^{1/2}');
    A(eq && eq.label === 'manning', 'equation found with its label');
    const u = unitsFor(doc, eq);
    A(u.Q === 'm^(3)/s' && u.n === 's/m^(1/3)' && u.A === 'm^(2)' && u.R === 'm' && u.S === '1', 'units from the where text: ' + JSON.stringify(u));
  });
  app.tests?.register?.('math: the Math panel shows a result and inserts it under the equation; Check units explains', async () => {
    try { await engine(); } catch { return; }
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const M = 'Q = \\frac{1}{n} A R^{2/3} S^{1/2}';
    const text = '# Flow\n\n$$\n' + M + '\n$$ {#eq:manning}\n\nwhere $Q$ is the discharge (m³/s), $n$ is Manning\'s roughness (s/m^{1/3}), $A$ the area (m²), $R$ the hydraulic radius (m) and $S$ the slope (-).\n';
    const m0 = app.mode, prev = app.docs.active();
    const d = app.docs.create({ text, title: 'Math test' });
    try {
      app.setMode('word'); await sleep(500);
      const el = [...document.querySelectorAll('#editorHost .mk-math.display')].find(x => x.getAttribute('data-tex') === M);
      A(el, 'the equation is on the page');
      const run = openPanel(el);
      let dlg = null; for (let i = 0; i < 100 && !(dlg && dlg.querySelector('.mk-mx-res')); i++) { await sleep(80); dlg = [...document.querySelectorAll('.dlg.show')].find(x => x.querySelector('.mk-mx')); }
      A(dlg && dlg.querySelector('.mk-mx-res .katex'), 'the result is shown');
      [...dlg.querySelectorAll('.mk-mx-chip')].find(b => b.textContent === app.t('Differentiate')).click();
      for (let i = 0; i < 60 && !/mathrm|d/.test(dlg.querySelector('.mk-mx-res')?.textContent || ''); i++) await sleep(80);
      try { await mk.invoke('smoke-shot', 'math-panel'); } catch {}
      [...dlg.querySelectorAll('.dlg-foot .btn')].find(b => b.classList.contains('primary')).click();
      A(await run, 'inserted');
      A(/Differentiating @eq:manning with respect to \$n\$/.test(d.text) && /\\frac\{\\mathrm\{d\}Q\}\{\\mathrm\{d\}n\}/.test(d.text), 'the step and its result are in the document: ' + JSON.stringify(d.text.slice(-260)));
      A(d.text.indexOf('where $Q$') < d.text.indexOf('Differentiating'), 'inserted after the “where” text');
    } finally { await app.docs.close(d.id, { force: true }); if (prev && app.docs.get(prev.id)) app.docs.activate(prev.id); app.setMode(m0); await sleep(150); }
  });
  app.tests?.register?.('math: SymPy simplifies, differentiates, integrates, solves; units and code stay in step', async () => {
    try { await engine(); } catch { return; } // the Python feature is optional
    const M = 'Q = \\frac{1}{n} A R^{2/3} S^{1/2}';
    const d = await analyze(M, 'diff', 'R');
    A(/\\frac\{\\mathrm\{d\}Q\}\{\\mathrm\{d\}R\}/.test(d[0]) && /\\frac\{2 A \\sqrt\{S\}\}\{3 \\sqrt\[3\]\{R\} n\}/.test(d[0]), 'dQ/dR: ' + d[0]);
    const s = await analyze(M, 'solve', 'n'); A(/^n = /.test(s[0]), 'solve for n: ' + s[0]);
    const i = await analyze('y = x^2', 'integrate', 'x', { from: '0', to: '3' }); A(/= 9$/.test(i[0]), 'definite integral: ' + i[0]);
    const v = await analyze(M, 'subs', null, { values: { n: '0.013', A: '6', R: '1', S: '0.001' } }); A(/14\.59/.test(v[0]), 'values: ' + v[0]);
    const doc = { text: '$$\n' + M + '\n$$ {#eq:manning}\n\nwhere $Q$ is the discharge (m³/s), $n$ is Manning\'s roughness (s/m^{1/3}), $A$ the area (m²), $R$ the hydraulic radius (m) and $S$ the slope (-).\n' };
    const eq = locate(doc, M);
    const u = await checkUnits(doc, eq); A(u.ok && u.sides[0].length === '3' && u.sides[0].time === '-1', 'Manning is consistent (m³/s on both sides): ' + JSON.stringify(u));
    const doc2 = { text: doc.text.replace('(s/m^{1/3})', '(s/m)') };
    const u2 = await checkUnits(doc2, locate(doc2, M)); A(!u2.ok, 'a wrong unit for n is found: ' + JSON.stringify(u2.sides));
    const c = await makeCode(doc, eq); A(/def manning\(n, A, R, S\):/.test(c.code) && /math\.sqrt\(S\)/.test(c.code) && /# markooj: eq=manning tex=/.test(c.code), 'code: ' + c.code);
    const tt = await testTable(eq, { head: ['n', 'A (m²)', 'R', 'S', 'Q (m³/s)'], rows: [['0.013', '6', '1', '0.001', '14.595'], ['0.03', '10', '1.2', '0.0004', '9']] });
    A(tt.rows[0].ok === true && tt.rows[1].ok === false, 'table: ' + JSON.stringify(tt.rows));
    const back = await call('mk_from_code', c.code, 'Q'); A(/^Q = \\frac\{A R\^\{\\frac\{2\}\{3\}\} \\sqrt\{S\}\}\{n\}$/.test(back.tex), 'code → equation: ' + back.tex);
    // calculus (PLAN-v6 item 102)
    const cont = await analyze('\\frac{\\partial A}{\\partial t} + \\frac{\\partial Q}{\\partial x} = q_l', 'solve', 'q_l');
    A(/q_\{l\} = \\frac\{\\partial A\}\{\\partial t\} \+ \\frac\{\\partial Q\}\{\\partial x\}/.test(cont[0]), 'continuity solved for q_l: ' + cont[0]);
    const integ = await analyze('q = \\int_0^h c u \\, dz', 'simplify');
    A(/q = c h u/.test(integ[0]) && integ.notes[0] && integ.notes[0].vars.join() === 'c,u' && integ.notes[0].of.join() === 'z', 'integral worked out, with the “taken as constant” note: ' + JSON.stringify(integ));
    const sum = await analyze('S = \\sum_{i=1}^{n} i', 'simplify'); A(/\\frac\{n \\left\(n \+ 1\\right\)\}\{2\}/.test(sum[0]), 'sum: ' + sum[0]);
    const cdoc = { text: '$$\n\\frac{\\partial A}{\\partial t} + \\frac{\\partial Q}{\\partial x} = 0\n$$\n\nwhere $A$ is the flow area (m²), $t$ the time (s), $Q$ the discharge (m³/s) and $x$ the distance (m).\n' };
    const cu = await checkUnits(cdoc, locate(cdoc, '\\frac{\\partial A}{\\partial t} + \\frac{\\partial Q}{\\partial x} = 0'));
    A(cu.ok, 'continuity units agree: ' + JSON.stringify(cu));
  });
})();
