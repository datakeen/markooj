// Markooj — Python and JavaScript playground for learning (PLAN-v6 item 96): Developer → Playground.
// An editor (with completion and bracket pairing, code-complete.js) next to its output. Run with Ctrl+Enter or F5,
// Stop with Esc. Python's input() asks in a box under the output. Open and Save As work with .py and .js files.
// Exercises: a short course from Python basics to open-channel hydraulics, each with a task, starter code, a hint,
// a solution and a check that runs after your code. The exercise texts are in English for now (the buttons and
// messages around them are translated).
(function () {
  'use strict';
  const app = window.app;
  const D = () => app.developer;

  // ---------- the exercises ----------
  // check: Python run after the code in the same namespace; _printed holds the printed lines. An AssertionError's
  // message is shown as the reason.
  const EX = [
    { id: 'hello', title: '1. Print a message', task: 'Print the text Hello, rivers! with print().',
      start: '# Print a message\n', hint: 'print("…") writes text to the output.', solution: 'print("Hello, rivers!")\n',
      check: 'assert any("Hello, rivers!" in l for l in _printed), "Print exactly: Hello, rivers!"' },
    { id: 'area', title: '2. Variables and arithmetic', task: 'A rectangular channel is b = 4 m wide and the water is y = 1.5 m deep. Store the flow area b × y in a variable called area, and print it.',
      start: 'b = 4      # width (m)\ny = 1.5    # depth (m)\n\narea = 0   # change this\nprint(area)\n', hint: 'Multiply with *: area = b * y', solution: 'b = 4\ny = 1.5\n\narea = b * y\nprint(area)\n',
      check: 'assert abs(area - 6.0) < 1e-9, f"area should be 6.0, not {area}"' },
    { id: 'velocity', title: '3. Your first function', task: 'Write a function velocity(Q, A) that returns the mean velocity V = Q / A (discharge divided by flow area).',
      start: 'def velocity(Q, A):\n    # return the mean velocity\n    pass\n\nprint(velocity(12, 6))\n', hint: 'Use return: return Q / A', solution: 'def velocity(Q, A):\n    return Q / A\n\nprint(velocity(12, 6))\n',
      check: 'assert velocity(12, 6) == 2, f"velocity(12, 6) should be 2, not {velocity(12, 6)}"\nassert abs(velocity(3, 4) - 0.75) < 1e-9, "velocity(3, 4) should be 0.75"' },
    { id: 'froude', title: '4. The Froude number', task: 'Write froude(V, y, g=9.81) that returns Fr = V / √(g·y). Use math.sqrt.',
      start: 'import math\n\ndef froude(V, y, g=9.81):\n    pass\n\nprint(round(froude(2.0, 1.0), 3))\n', hint: 'math.sqrt(g * y) is the wave speed; divide V by it.', solution: 'import math\n\ndef froude(V, y, g=9.81):\n    return V / math.sqrt(g * y)\n\nprint(round(froude(2.0, 1.0), 3))\n',
      check: 'assert abs(froude(2.0, 1.0) - 0.6386) < 1e-3, f"froude(2.0, 1.0) should be about 0.639, not {froude(2.0, 1.0)}"\nassert abs(froude(1.0, 1.0, g=1.0) - 1.0) < 1e-9, "use the g you are given"' },
    { id: 'loop', title: '5. Lists and loops', task: 'For a channel b = 3 m wide, make a list areas with the flow area for each depth in depths. Use a for loop (or a list comprehension).',
      start: 'b = 3\ndepths = [0.5, 1.0, 1.5, 2.0]\n\nareas = []\n# fill areas here\n\nprint(areas)\n', hint: 'for y in depths: areas.append(b * y)', solution: 'b = 3\ndepths = [0.5, 1.0, 1.5, 2.0]\n\nareas = []\nfor y in depths:\n    areas.append(b * y)\n\nprint(areas)\n',
      check: 'assert [round(a, 9) for a in areas] == [1.5, 3.0, 4.5, 6.0], f"areas should be [1.5, 3.0, 4.5, 6.0], not {areas}"' },
    { id: 'regime', title: '6. Decisions with if', task: 'Write flow_regime(Fr) that returns "subcritical" when Fr < 1, "critical" when Fr is 1 (within 0.001), and "supercritical" when Fr > 1.',
      start: 'def flow_regime(Fr):\n    pass\n\nprint(flow_regime(0.5), flow_regime(1.0), flow_regime(2.3))\n', hint: 'Check abs(Fr - 1) < 0.001 first, then Fr < 1, else supercritical.', solution: 'def flow_regime(Fr):\n    if abs(Fr - 1) < 0.001:\n        return "critical"\n    if Fr < 1:\n        return "subcritical"\n    return "supercritical"\n\nprint(flow_regime(0.5), flow_regime(1.0), flow_regime(2.3))\n',
      check: 'assert flow_regime(0.5) == "subcritical", "0.5 is subcritical"\nassert flow_regime(1.0004) == "critical", "1.0004 counts as critical"\nassert flow_regime(2.3) == "supercritical", "2.3 is supercritical"' },
    { id: 'manning', title: "7. Manning's equation", task: "Write manning_Q(n, A, R, S) that returns the discharge Q = (1/n) · A · R^(2/3) · S^(1/2) (SI units). n is Manning's roughness, R the hydraulic radius, S the bed slope.",
      start: 'def manning_Q(n, A, R, S):\n    pass\n\n# a concrete channel: n = 0.013, A = 6 m², R = 1.0 m, S = 0.001\nprint(round(manning_Q(0.013, 6.0, 1.0, 0.001), 2))\n', hint: 'Powers use **: R ** (2/3) and S ** 0.5', solution: 'def manning_Q(n, A, R, S):\n    return (1 / n) * A * R ** (2 / 3) * S ** 0.5\n\nprint(round(manning_Q(0.013, 6.0, 1.0, 0.001), 2))\n',
      check: 'assert abs(manning_Q(0.013, 6.0, 1.0, 0.001) - 14.595) < 0.01, f"expected about 14.60 m³/s, got {manning_Q(0.013, 6.0, 1.0, 0.001)}"\nassert abs(manning_Q(0.03, 10, 1.2, 0.0004) - 7.5283) < 0.01, "check the powers 2/3 and 1/2"' },
    { id: 'critical', title: '8. Critical depth', task: 'For a rectangular channel, write critical_depth(Q, b, g=9.81) that returns y_c = (q² / g)^(1/3), where q = Q / b is the discharge per meter of width.',
      start: 'def critical_depth(Q, b, g=9.81):\n    pass\n\nprint(round(critical_depth(20, 5), 3))\n', hint: 'q = Q / b, then (q ** 2 / g) ** (1 / 3)', solution: 'def critical_depth(Q, b, g=9.81):\n    q = Q / b\n    return (q ** 2 / g) ** (1 / 3)\n\nprint(round(critical_depth(20, 5), 3))\n',
      check: 'assert abs(critical_depth(20, 5) - 1.1771) < 1e-3, f"critical_depth(20, 5) should be about 1.177 m, not {critical_depth(20, 5)}"' },
    { id: 'jump', title: '9. Hydraulic jump', task: 'Write sequent_depth(y1, Fr1) for a jump in a rectangular channel: y2 = y1 / 2 · (√(1 + 8·Fr1²) − 1).',
      start: 'import math\n\ndef sequent_depth(y1, Fr1):\n    pass\n\nprint(round(sequent_depth(0.5, 4.0), 3))\n', hint: 'math.sqrt(1 + 8 * Fr1 ** 2)', solution: 'import math\n\ndef sequent_depth(y1, Fr1):\n    return y1 / 2 * (math.sqrt(1 + 8 * Fr1 ** 2) - 1)\n\nprint(round(sequent_depth(0.5, 4.0), 3))\n',
      check: 'assert abs(sequent_depth(0.5, 4.0) - 2.5895) < 1e-3, f"sequent_depth(0.5, 4.0) should be about 2.589 m, not {sequent_depth(0.5, 4.0)}"' },
    { id: 'shields', title: '10. Shields parameter', task: 'Write shields(tau, d, rho_s=2650, rho=1000, g=9.81) that returns θ = τ / ((ρs − ρ) · g · d): the bed shear stress τ (Pa) over the submerged weight of a grain of size d (m).',
      start: 'def shields(tau, d, rho_s=2650, rho=1000, g=9.81):\n    pass\n\n# 5 Pa on 2 mm gravel\nprint(round(shields(5.0, 0.002), 4))\n', hint: 'tau / ((rho_s - rho) * g * d)', solution: 'def shields(tau, d, rho_s=2650, rho=1000, g=9.81):\n    return tau / ((rho_s - rho) * g * d)\n\nprint(round(shields(5.0, 0.002), 4))\n',
      check: 'assert abs(shields(5.0, 0.002) - 0.15445) < 1e-4, f"shields(5.0, 0.002) should be about 0.1545, not {shields(5.0, 0.002)}"' },
    { id: 'muskingum', title: '11. Flood routing (Muskingum)', task: 'Route an inflow flood through a reach with the Muskingum method: O[j+1] = C0·I[j+1] + C1·I[j] + C2·O[j], with C0 = (Δt − 2Kx)/D, C1 = (Δt + 2Kx)/D, C2 = (2K(1−x) − Δt)/D and D = 2K(1−x) + Δt. Fill the list outflow, starting from outflow[0] = inflow[0].',
      start: 'K, x, dt = 2.0, 0.2, 1.0   # hours, -, hours\ninflow = [10, 30, 68, 50, 40, 31, 23, 20, 10]\n\noutflow = [inflow[0]]\n# route the rest of the flood here\n\nprint([round(o, 1) for o in outflow])\n',
      hint: 'Work out D, C0, C1 and C2 once, then loop j from 0 to len(inflow) − 2 and append the next outflow.',
      solution: 'K, x, dt = 2.0, 0.2, 1.0\ninflow = [10, 30, 68, 50, 40, 31, 23, 20, 10]\n\nD = 2 * K * (1 - x) + dt\nC0 = (dt - 2 * K * x) / D\nC1 = (dt + 2 * K * x) / D\nC2 = (2 * K * (1 - x) - dt) / D\n\noutflow = [inflow[0]]\nfor j in range(len(inflow) - 1):\n    outflow.append(C0 * inflow[j + 1] + C1 * inflow[j] + C2 * outflow[j])\n\nprint([round(o, 1) for o in outflow])\n',
      check: 'assert len(outflow) == len(inflow), "outflow needs one value for each inflow value"\n_D = 2 * 2.0 * 0.8 + 1.0\n_c = ((1.0 - 0.8) / _D, (1.0 + 0.8) / _D, (3.2 - 1.0) / _D)\n_o = [10]\nfor _j in range(8):\n    _o.append(_c[0] * [10, 30, 68, 50, 40, 31, 23, 20, 10][_j + 1] + _c[1] * [10, 30, 68, 50, 40, 31, 23, 20, 10][_j] + _c[2] * _o[_j])\nassert all(abs(a - b) < 0.01 for a, b in zip(outflow, _o)), f"expected {[round(v, 1) for v in _o]}"\nassert max(outflow) < max(inflow), "the routed peak should be lower than the inflow peak"' },
  ];

  const TEMPLATE = {
    python: '# Python playground: write code and press Run (Ctrl+Enter).\n# Try typing  math.  after the import to see what math offers.\nimport math\n\nname = input("What is your name? ")\nprint(f"Hello, {name}! The square root of 2 is {math.sqrt(2):.4f}")\n',
    js: '// JavaScript playground: write code and press Run (Ctrl+Enter).\nconst depths = [0.5, 1.0, 1.5];\nconst areas = depths.map(y => 3 * y);\nprint(areas);\n',
  };

  let open = null;
  function openPlayground(opts = {}) {
    if (open) { open.focus(); if (opts.exercise) open.loadExercise(opts.exercise); return open; }
    const dev = D(); const K = dev && dev.sheetKit; if (!K) return null;
    const { h, svg, seg, openSheet } = K;
    const state = { lang: app.settings.get('playgroundLang', 'python') === 'js' ? 'js' : 'python', ex: null, running: false, path: null, asking: null };
    const code = dev.createCodeEditor({ lang: state.lang, value: TEMPLATE[state.lang] });
    const outBody = h('div', { class: 'mkd-out-body mkp-out', role: 'log', 'aria-live': 'polite' });
    const taskEl = h('div', { class: 'mkp-task', hidden: true });
    const askRow = h('form', { class: 'mkp-ask', hidden: true });
    const askLabel = h('span', { class: 'mkp-ask-q' }), askIn = h('input', { class: 'mkd-input', spellcheck: 'false', 'aria-label': app.t('Your answer') });
    askRow.append(askLabel, askIn, h('button', { class: 'mkd-btn primary', type: 'submit' }, app.t('Enter@@key')));
    askRow.addEventListener('submit', e => { e.preventDefault(); const r = state.asking; if (!r) return; state.asking = null; askRow.hidden = true; out('in', askLabel.textContent + askIn.value); r(askIn.value); askIn.value = ''; code.focus(); });
    const dot = h('span', { class: 'mkd-dot' }), stText = h('span', null, app.t('Ready'));
    const langSeg = seg([{ value: 'python', label: 'Python' }, { value: 'js', label: 'JavaScript' }], state.lang, v => { state.lang = v; code.setLang(v); app.settings.set('playgroundLang', v); if (!state.ex && !code.value.trim()) code.value = TEMPLATE[v]; });
    const exSel = h('select', { class: 'mkd-input mkp-exsel', 'aria-label': app.t('Exercises') },
      h('option', { value: '' }, app.t('Free practice')), ...EX.map(x => h('option', { value: x.id }, x.title)));
    exSel.addEventListener('change', () => loadExercise(exSel.value || null));
    const runBtn = h('button', { class: 'mkd-btn primary', title: app.t('Run (Ctrl+Enter or F5)'), html: `${svg('dev-run')}${app.th('Run@@macro')}` , onclick: () => doRun() });
    const stopBtn = h('button', { class: 'mkd-btn danger', title: app.t('Stop'), html: `${svg('dev-stop')}${app.th('Stop')}`, disabled: true, onclick: () => dev.stopMacro() });
    const checkBtn = h('button', { class: 'mkd-btn', hidden: true, html: `${svg('check')}${app.th('Check my answer')}`, onclick: () => doRun(true) });
    const hintBtn = h('button', { class: 'mkd-btn', hidden: true, onclick: () => { if (state.ex) out('info', '💡 ' + state.ex.hint); } }, app.t('Hint'));
    const solBtn = h('button', { class: 'mkd-btn', hidden: true, onclick: () => showSolution() }, app.t('Show solution'));
    const openBtn = h('button', { class: 'mkd-btn icon', title: app.t('Open a .py or .js file'), html: svg('open'), onclick: () => doOpen() });
    const saveBtn = h('button', { class: 'mkd-btn icon', title: app.t('Save as a .py or .js file'), html: svg('save'), onclick: () => doSave() });
    const clearBtn = h('button', { class: 'mkd-btn', onclick: () => { outBody.textContent = ''; } }, app.t('Clear'));
    const closeBtn = h('button', { class: 'mkd-btn icon', title: app.t('Close (Esc)'), html: svg('x'), onclick: () => sheet.close() });
    const content = h('div', { style: { display: 'contents' } },
      h('header', { class: 'mkd-head' }, h('div', { class: 'mkd-title', html: `${svg('dev-learn')}${app.th('Playground')}` }), langSeg, exSel, h('span', { class: 'mkd-grow' }), runBtn, stopBtn, checkBtn, hintBtn, solBtn, openBtn, saveBtn, closeBtn),
      h('div', { class: 'mkp-body' },
        h('section', { class: 'mkp-code' }, code.el),
        h('section', { class: 'mkp-side' }, taskEl, h('div', { class: 'mkd-out-h' }, app.t('Output'), h('span', { class: 'st' }, dot, stText), h('span', { class: 'mkd-grow' }), clearBtn), outBody, askRow)));
    function out(kind, text, line) {
      const row = h('div', { class: 'mkd-line ' + kind }, text);
      if (line) { row.append(h('button', { class: 'mkd-goto', onclick: () => code.gotoLine(line) }, app.t('Line {line}', { line }))); code.markError(line); }
      outBody.append(row); outBody.scrollTop = outBody.scrollHeight;
    }
    function setStatus(kind, text) { dot.className = 'mkd-dot ' + kind; stText.textContent = text; }
    function loadExercise(id) {
      const x = EX.find(e => e.id === id) || null;
      state.ex = x; exSel.value = x ? x.id : '';
      checkBtn.hidden = hintBtn.hidden = solBtn.hidden = !x;
      taskEl.hidden = !x; taskEl.textContent = '';
      if (x) {
        if (state.lang !== 'python') { state.lang = 'python'; langSeg.set('python'); code.setLang('python'); }
        taskEl.append(h('b', null, x.title), h('p', null, x.task));
        code.value = x.start; outBody.textContent = '';
        out('info', app.t('Write your answer, then press Check my answer.'));
        setTimeout(() => { code.focus(); const v = code.textarea.value; code.textarea.setSelectionRange(v.length, v.length); }, 30);
      }
    }
    async function showSolution() {
      if (!state.ex) return;
      if (code.value.trim() && code.value !== state.ex.start && !(await app.ui.confirm(app.t('Show the solution?'), app.t('It replaces the code in the editor.'), { ok: app.t('Show solution') }))) return;
      code.value = state.ex.solution;
    }
    async function doOpen() {
      let p = null;
      try { p = await app.mk.invoke('pick-file', [{ name: 'Python or JavaScript', extensions: ['py', 'js'] }], { title: app.t('Open a .py or .js file') }); } catch (e) { out('err', e.message); return; }
      if (!p) return;
      try { code.value = await app.mk.invoke('read-text', p); state.path = p; const js = /\.js$/i.test(p); state.lang = js ? 'js' : 'python'; langSeg.set(state.lang); code.setLang(state.lang); loadExercise(null); out('info', app.t('Opened {name}', { name: p.split(/[\\/]/).pop() })); }
      catch (e) { out('err', e.message); }
    }
    async function doSave() {
      const ext = state.lang === 'js' ? 'js' : 'py';
      let p = null;
      try { p = await app.mk.invoke('save-dialog', { title: app.t('Save as a .py or .js file'), defaultPath: state.path || (state.ex ? state.ex.id : 'playground') + '.' + ext, filters: [{ name: state.lang === 'js' ? 'JavaScript' : 'Python', extensions: [ext] }] }); } catch (e) { out('err', e.message); return; }
      if (!p) return;
      try { await app.mk.invoke('write-text', p, code.value); state.path = p; setStatus('ok', app.t('Saved {name}', { name: p.split(/[\\/]/).pop() })); } catch (e) { out('err', e.message); }
    }
    // input(): asks in the row under the output and waits (Python's run_sync), else says how to do without it
    function ask(prompt) {
      return new Promise(resolve => { state.asking = resolve; askLabel.textContent = String(prompt ?? ''); askRow.hidden = false; setTimeout(() => askIn.focus(), 20); });
    }
    async function pyNamespace(printed) {
      const p = await dev.loadPython();
      const ns = p.toPy({}); ns.set('__name__', '__main__');
      ns.set('_mk_ask', ask); ns.set('_printed', printed);
      p.runPython([
        'from markooj import *',
        'import builtins as _b',
        'def input(prompt=""):',
        '    from markooj import _wait',
        '    r = _wait(_mk_ask(str(prompt)))',
        '    if not isinstance(r, str):',
        '        raise RuntimeError("input() cannot wait here: give the value in the code instead, e.g. name = \'Ali\'")',
        '    return r',
      ].join('\n'), { globals: ns });
      return ns;
    }
    async function doRun(check) {
      if (state.running) return;
      state.running = true; runBtn.disabled = true; stopBtn.disabled = false; checkBtn.disabled = true;
      code.markError(null);
      const lang = state.lang;
      setStatus('busy', lang === 'python' && !dev.pythonReady ? app.t('Starting Python… (the first time takes a few seconds)') : app.t('Running…'));
      out('info', '▶ ' + (state.ex ? state.ex.title : app.t('Run@@macro')));
      const printed = [];
      const sink = (k, t, l) => { if (k === 'out') printed.push(String(t)); out(k, t, l); };
      const t0 = performance.now();
      let r;
      try {
        if (lang === 'python') {
          const ns = await pyNamespace(printed);
          await app.codeCells?.prepare?.(await dev.loadPython(), ns, code.value); // numpy, matplotlib… when the code imports them
          r = await dev.runMacro({ name: 'playground', lang: 'python', code: code.value }, { sink, py: { globals: ns, filename: 'playground.py' } });
          for (const b of app.codeCells?.figures?.(ns) || []) { const img = document.createElement('img'); img.className = 'mkp-fig'; img.src = 'data:image/png;base64,' + b; outBody.append(img); outBody.scrollTop = outBody.scrollHeight; }
          if (r.ok && check && state.ex) {
            const c = await dev.runMacro({ name: 'check', lang: 'python', code: state.ex.check }, { sink: (k, t) => { if (k !== 'err') return; const m = /AssertionError:?\s*(.*)$/s.exec(String(t)); out('err', '✗ ' + app.t('Not yet: {reason}', { reason: m && m[1] ? m[1].trim() : String(t) })); }, py: { globals: ns, filename: 'check.py' } });
            if (c.ok) { out('ok', '✓ ' + app.t('Correct! Well done.')); markDone(state.ex.id); }
          }
          ns.destroy?.();
        } else r = await dev.runMacro({ name: 'playground', lang: 'js', code: code.value }, { sink });
      } catch (e) { out('err', e.message); r = { ok: false }; }
      state.running = false; runBtn.disabled = false; stopBtn.disabled = true; checkBtn.disabled = false; askRow.hidden = true; state.asking = null;
      const secs = ((performance.now() - t0) / 1000).toFixed(2);
      if (r.ok) setStatus('ok', app.t('Finished in {seconds} s', { seconds: secs })); else setStatus('err', r.line ? app.t('Error on line {line}', { line: r.line }) : app.t('Stopped with an error'));
      return r;
    }
    function markDone(id) {
      const done = new Set(app.settings.get('playgroundDone', []) || []); done.add(id); app.settings.set('playgroundDone', [...done]);
      for (const o of exSel.options) if (o.value === id && !/✓$/.test(o.textContent)) o.textContent += ' ✓';
    }
    for (const id of app.settings.get('playgroundDone', []) || []) for (const o of exSel.options) if (o.value === id) o.textContent += ' ✓';
    const sheet = openSheet({
      cls: 'mkd-editor mkp', label: app.t('Playground'), content,
      onKey(e) {
        const k = e.key.toLowerCase();
        if (((e.ctrlKey || e.metaKey) && k === 'enter') || e.key === 'F5') { e.preventDefault(); doRun(!!state.ex && e.shiftKey); }
        else if ((e.ctrlKey || e.metaKey) && k === 's') { e.preventDefault(); doSave(); }
        else if ((e.ctrlKey || e.metaKey) && k === 'o') { e.preventDefault(); doOpen(); }
        else if (e.key === 'Escape' && state.running) { e.preventDefault(); dev.stopMacro(); }
      },
    });
    const origClose = sheet.close;
    sheet.close = async f => { const ok = await origClose(f); if (ok) open = null; return ok; };
    open = { sheet, code, run: doRun, loadExercise, focus: () => code.focus(), close: f => sheet.close(f), out: () => outBody.textContent, get state() { return state; } };
    if (opts.exercise) loadExercise(opts.exercise);
    else { out('info', app.t('Write code and press Run. Pick an exercise above to practice step by step.')); setTimeout(() => code.focus(), 40); }
    // load Python in the background once the playground is open, so completion knows modules and Run starts fast
    if (state.lang === 'python' && !dev.pythonReady && !app.tests?.current) dev.loadPython().catch(() => {});
    return open;
  }

  const CSS = `
.mkp .mkp-body{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1.25fr) minmax(280px,1fr);gap:0}
.mkp .mkp-code{min-width:0;min-height:0;display:flex;flex-direction:column;border-inline-end:.5px solid var(--line)}
.mkp .mkp-code .mkd-code{flex:1;min-height:0}
.mkp .mkp-side{min-width:0;min-height:0;display:flex;flex-direction:column}
.mkp .mkp-out{flex:1;min-height:0;overflow:auto}
.mkp .mkp-task{padding:12px 16px;border-bottom:.5px solid var(--line);background:var(--accent-soft);font-size:13px;line-height:1.5;max-height:40%;overflow:auto}
.mkp .mkp-task b{display:block;margin-bottom:4px}
.mkp .mkp-task p{margin:0}
.mkp .mkp-exsel{width:auto;max-width:240px}
.mkp .mkp-ask{display:flex;gap:8px;align-items:center;padding:8px 12px;border-top:.5px solid var(--line)}
.mkp .mkp-ask[hidden]{display:none}
.mkp .mkp-ask .mkd-input{flex:1}
.mkp .mkp-ask-q{font:12.5px var(--mono,monospace);color:var(--text-2)}
.mkp .mkd-line.ok{color:#1f8a3b;font-weight:600}
.mkp .mkp-fig{display:block;max-width:100%;margin:6px 0;background:#fff;border-radius:6px}
.mkp .mkd-btn[hidden],.mkp .mkp-task[hidden]{display:none}
@media (max-width:900px){.mkp .mkp-body{grid-template-columns:1fr;grid-template-rows:1fr 1fr}}`;
  const st = document.createElement('style'); st.id = 'mk-playground-css'; st.textContent = CSS; document.head.append(st);

  app.commands.register('dev.playground', { label: app.tm('Playground'), icon: 'dev-learn', description: app.tm('Practice Python or JavaScript: write code next to its output, with completion, and step-by-step exercises from the basics to open-channel hydraulics.'), run: a => openPlayground(a || {}) });
  app.playground = { open: openPlayground, exercises: EX };

  // ---------- tests ----------
  const A = app.assert || ((c, m) => { if (!c) throw new Error(m); });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  app.tests?.register?.('playground: every exercise solution passes its check, and the starter code does not', async () => {
    const dev = D(); let p; try { p = await dev.loadPython(); } catch { return; } // Python is an optional feature
    for (const x of EX) {
      for (const [codeText, want] of [[x.solution, true], [x.start, false]]) {
        const printed = []; const ns = p.toPy({}); ns.set('__name__', '__main__'); ns.set('_printed', printed);
        const sink = (k, t) => { if (k === 'out') printed.push(String(t)); };
        const r1 = await dev.runMacro({ name: 't', lang: 'python', code: codeText }, { sink, py: { globals: ns, filename: 'playground.py' } });
        let ok = false;
        if (r1.ok) { const r2 = await dev.runMacro({ name: 'c', lang: 'python', code: x.check }, { sink: () => {}, py: { globals: ns, filename: 'check.py' } }); ok = r2.ok; }
        ns.destroy?.();
        A(ok === want, `${x.title}: the ${want ? 'solution should pass' : 'starter code should not pass'} its check`);
      }
    }
  });
  app.tests?.register?.('playground: opens, runs Python with input(), checks an exercise', async () => {
    const dev = D(); try { await dev.loadPython(); } catch { return; }
    const pg = openPlayground({ exercise: 'velocity' });
    try {
      A(pg && pg.state.ex && pg.state.ex.id === 'velocity', 'exercise loaded');
      pg.code.value = 'def velocity(Q, A):\n    return Q / A\n';
      await pg.run(true);
      A(/Correct/.test(pg.out()), 'the check passes: ' + pg.out().slice(-200));
      pg.loadExercise(null);
      pg.code.value = 'n = input("Depth? ")\nprint("depth", float(n) * 2)\n';
      const running = pg.run(false);
      const box = () => document.querySelector('.mkp-ask:not([hidden]) input');
      for (let i = 0; i < 100 && !box(); i++) await sleep(50);
      if (box()) { box().value = '1.5'; box().form.requestSubmit(); await running; A(/depth 3\.0/.test(pg.out()), 'input() answered in the box: ' + pg.out().slice(-160)); }
      else { await running; A(/cannot wait here/.test(pg.out()), 'without run_sync, input() explains what to do'); }
      try { await app.mk.invoke('smoke-shot', 'playground'); } catch {}
    } finally { await pg?.close(true); }
  });
})();
