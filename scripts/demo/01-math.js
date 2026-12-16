// Video 1: solve, differentiate, put in values and graph an equation inside a paper.
// npx electron . --smoke <outdir> --smoke-only "^demo" --demo scripts/demo/01-math.js   (MK_FFMPEG = path to ffmpeg)
app.tests.register('demo: math', async () => {
  const D = window.demo, sleep = D.sleep, t = s => app.t(s);
  const M1 = 'Q = \\frac{1}{n} A R^{2/3} S^{1/2}';
  const M2 = 'Q = \\frac{1}{n} b y \\left(\\frac{b y}{b + 2 y}\\right)^{2/3} S^{1/2}';
  const text = `# Flow in a lined channel

The discharge of an open channel follows Manning's equation:

$$
${M1}
$$ {#eq:manning}

where $Q$ is the discharge (m³/s), $n$ is Manning's roughness, $A$ the flow area (m²), $R$ the hydraulic radius (m) and $S$ the bed slope (-).

For a rectangular channel, the rating curve is:

$$
${M2}
$$ {#eq:rating}

where $Q$ is the discharge (m³/s), $n$ Manning's roughness, $b$ the width (m), $y$ the depth (m) and $S$ the slope (-). We measured:

| y (m) | Q (m³/s) | n | b | S |
|---|---|---|---|---|
| 0.5 | 2.1 | 0.03 | 4 | 0.001 |
| 1.0 | 6.5 | 0.03 | 4 | 0.001 |
| 1.5 | 12.4 | 0.03 | 4 | 0.001 |
`;
  const eqEl = m => [...document.querySelectorAll('#editorHost .mk-math.display')].find(x => x.getAttribute('data-tex') === m);
  const dlgOf = cls => [...document.querySelectorAll('.dlg.show')].find(x => x.querySelector(cls));
  const chipVar = (scope, v) => [...scope.querySelectorAll('.mk-mx-chip')].find(b => b.querySelector('annotation')?.textContent.trim() === v || b.dataset.var === v);
  const chipOp = (scope, label) => [...scope.querySelectorAll('.mk-mx-chip')].find(b => b.textContent.trim() === t(label));
  const menuItem = label => D.wait(() => D.find('.menu button.mi', new RegExp('^' + t(label).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))));
  const result = async (dlg, prev) => { await sleep(150); return D.wait(() => !dlg.querySelector('.mk-mx-wait') && dlg.querySelector('.mk-mx-res') && dlg.querySelector('.mk-mx-out').textContent !== prev && dlg.querySelector('.mk-mx-out').textContent, 30000); };

  // ---- set up off camera
  await app.mathEngine.engine();
  try { await app.mathEngine.analyze(M1, 'solve', 'S'); } catch {}
  const d = app.docs.create({ text, title: 'Flow in a lined channel' });
  app.setMode('word'); await sleep(1200);
  document.querySelector('#editorHost')?.scrollTo?.(0, 0);

  await D.rec('01-math');
  const intro = await D.card({ instant: true, title: 'Math inside your paper', sub: 'Solve, differentiate, put in values and graph an equation, without leaving the document', tags: ['Free', 'Open source', 'Works offline'] });
  await sleep(3400); await intro.hide();

  // 1. right-click the equation
  const e1 = eqEl(M1);
  await D.say('Right-click any equation in your paper', { n: 1, hold: 900 });
  await D.click(e1, { right: true, after: 500 });
  const mi = await menuItem('Math with this equation');
  D.ring(mi, 2); await sleep(700);
  await D.click(mi, { after: 200 }); D.ring(null);

  // 2. solve for S
  let dlg = await D.wait(() => dlgOf('.mk-mx'));
  let out = await result(dlg, '');
  await D.say('Pick a step. Here: solve for the slope S', { n: 2, hold: 600 });
  await D.click(chipOp(dlg, 'Solve for'), { after: 150 }); out = dlg.querySelector('.mk-mx-out').textContent;
  await D.click(chipVar(dlg, 'S'), { after: 100 });
  out = await result(dlg, out); D.ring(dlg.querySelector('.mk-mx-out'), 6); await sleep(2600); D.ring(null);

  // 3. differentiate
  await D.say('Or differentiate it by any variable', { n: 3, hold: 500 });
  await D.click(chipOp(dlg, 'Differentiate'), { after: 150 });
  await D.click(chipVar(dlg, 'R'), { after: 100 });
  out = await result(dlg, out); D.ring(dlg.querySelector('.mk-mx-out'), 6); await sleep(2400); D.ring(null);

  // 4. put in values
  await D.say('Put in values to get a number', { n: 4, hold: 500 });
  await D.click(chipOp(dlg, 'Put in values'), { after: 250 });
  for (const [k, v] of [['n', '0.013'], ['A', '6'], ['R', '1'], ['S', '0.001']]) {
    const inp = dlg.querySelector(`.mk-mx-valbox input[data-v="${k}"]`);
    await D.click(inp, { after: 80 }); inp.focus(); await D.type(v, { cps: 14 });
  }
  out = await D.wait(() => /14\.5/.test(dlg.querySelector('.mk-mx-out').textContent) && dlg.querySelector('.mk-mx-out').textContent, 30000);
  D.ring(dlg.querySelector('.mk-mx-out'), 6); await sleep(2200); D.ring(null);

  // 5. insert below
  await D.say('Insert the result under the equation', { n: 5, hold: 500 });
  await D.click(D.find('.dlg-foot .btn.primary', null, dlg), { after: 700 });
  const step = await D.wait(() => [...document.querySelectorAll('#editorHost p')].find(p => /14\.5/.test(p.textContent) || p.textContent.includes('@eq:manning') || /Putting in|values/i.test(p.textContent)) || document.querySelector('#editorHost .mk-math.display:nth-of-type(2)'), 5000).catch(() => null);
  if (step) { step.scrollIntoView({ behavior: 'smooth', block: 'center' }); await sleep(700); D.ring(step, 8); }
  await D.say('The step and its result are now part of your paper', { n: 'i', hold: 2800 }); D.ring(null);

  // 6. graph the rating curve
  const e2 = eqEl(M2); e2.scrollIntoView({ behavior: 'smooth', block: 'start' }); await sleep(900);
  await D.say('Now graph an equation: right-click, Graph this equation', { n: 6, hold: 700 });
  await D.click(e2, { right: true, after: 500 });
  const gi = await menuItem('Graph this equation');
  D.ring(gi, 2); await sleep(600); await D.click(gi, { after: 200 }); D.ring(null);
  const g = await D.wait(() => { const x = dlgOf('.mk-gr'); return x && x.querySelector('.mk-gr-plot path') && x; }, 30000);
  const yChip = g.querySelector('.mk-gr-xs .mk-mx-chip[data-var="y"]');
  if (yChip && !yChip.classList.contains('on')) await D.click(yChip, { after: 300 });
  D.ring(g.querySelector('.mk-gr-plot'), 4);
  await D.say('The points of your table are drawn too', { n: 'i', hold: 2400 }); D.ring(null);

  // 7. slider
  await D.say('Move a slider: the curve follows', { n: 7, hold: 300 });
  const row = [...g.querySelectorAll('.mk-gr-val')].find(r => r.querySelector('annotation')?.textContent.trim() === 'n') || g.querySelector('.mk-gr-val');
  const rg = row.querySelector('input[type=range]'), v0 = +rg.value;
  await D.slide(rg, v0 * 0.55, 1800); await sleep(500); await D.slide(rg, v0, 1400); await sleep(600);

  // 8. several curves
  await D.say('Compare several values at once', { n: 8, hold: 300 });
  const fam = g.querySelector('.mk-gr-fam'); await D.click(fam, { after: 300 });
  fam.value = 'n'; fam.dispatchEvent(new Event('change')); await sleep(400);
  D.ring(g.querySelector('.mk-gr-plot'), 4); await sleep(2600); D.ring(null);

  // 9. insert as figure
  await D.say('Insert the graph as a numbered figure', { n: 9, hold: 500 });
  await D.click(D.find('.dlg-foot .btn.primary', null, g), { after: 900 });
  const fig = await D.wait(() => document.querySelector('#editorHost img[src^="data:image/svg"]'), 8000).catch(() => null);
  if (fig) { fig.scrollIntoView({ behavior: 'smooth', block: 'center' }); await sleep(900); D.ring(fig.closest('figure') || fig, 8); }
  await D.say('Figure, caption and number: done', { n: 'i', hold: 2800 }); D.ring(null); await D.hush();

  const end = await D.card({ title: 'Markooj', sub: 'A free Markdown editor that works like Word, made for research writing', tags: ['Grammar checking', 'Math that calculates', 'Python in your documents'], url: 'datakeen.github.io/markooj' });
  await sleep(4200);
  const r = await D.stop();
  console.log('[demo] video ' + JSON.stringify(r));
  await end.hide();

  // ---- thumbnail (not in the video): the finished graph and its equation on a clean card
  const figImg = document.querySelector('#editorHost img[src^="data:image/svg"]');
  const eqHtml = eqEl(M2).querySelector('.katex-display')?.outerHTML || eqEl(M2).innerHTML;
  const th = document.createElement('div');
  th.style.cssText = 'position:fixed;inset:0;z-index:2147483646;pointer-events:none;display:grid;grid-template-columns:44% 56%;background:radial-gradient(900px 600px at 20% 30%,#1d3fae 0%,#0f1d52 55%,#080c1c 100%);font-family:"Segoe UI Variable Display","Segoe UI",system-ui';
  th.innerHTML = `<div style="padding:0 0 0 64px;display:flex;flex-direction:column;justify-content:center;gap:24px;color:#fff">
    <div style="display:flex;align-items:center;gap:14px"><img src="${D.logo}" style="width:62px;height:62px;border-radius:14px"><span style="font-size:32px;font-weight:600;opacity:.92">Markooj</span></div>
    <div style="font-size:96px;font-weight:800;line-height:.98;letter-spacing:-2px">SOLVE &amp;<br><span style="color:#facc15">GRAPH</span></div>
    <div style="font-size:42px;font-weight:600;line-height:1.15">equations inside<br>your paper</div>
    <div style="display:flex;gap:12px"><span style="background:#16a34a;font-size:28px;font-weight:700;padding:8px 20px;border-radius:10px">FREE</span><span style="background:rgba(255,255,255,.16);font-size:28px;font-weight:600;padding:8px 20px;border-radius:10px">No code</span></div>
  </div>
  <div style="display:flex;align-items:center;justify-content:center;padding:40px 56px 40px 8px">
    <div style="background:#fff;border-radius:22px;padding:22px 26px 18px;box-shadow:0 30px 80px rgba(0,0,0,.45);transform:rotate(-1.5deg);width:100%">
      <div style="font-size:26px;color:#111;text-align:center">${eqHtml}</div>
      <img src="${figImg ? figImg.src : ''}" style="display:block;width:100%;margin-top:4px">
    </div>
  </div>`;
  document.body.append(th); document.querySelector('#mkDemo .cur').style.opacity = '0'; await sleep(800);
  const still = await D.still('01-math-thumbnail');
  console.log('[demo] thumbnail ' + still);
  th.remove();
  await app.docs.close(d.id, { force: true });
}, { limit: 600000 });
