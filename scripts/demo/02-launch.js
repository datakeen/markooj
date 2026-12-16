// Product Hunt launch video: writing suggestions, shorter phrases, math and a graph, with camera moves.
// Afterward, four 1270 × 760 gallery images. Run like 01-math.js.
app.tests.register('demo: launch', async () => {
  const D = window.demo, sleep = D.sleep, t = s => app.t(s);
  const M1 = 'Q = \\frac{1}{n} A R^{2/3} S^{1/2}';
  const M2 = 'Q = \\frac{1}{n} b y \\left(\\frac{b y}{b + 2 y}\\right)^{2/3} S^{1/2}';
  const PARA = 'In this study we discussed about the effect of slope on the the flow. In order to measure it, a large number of samples were tested, and their is a clear trend: the discharge grows with depth.';
  const text = `# Flow in a lined channel

${PARA}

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
  const para = () => [...document.querySelectorAll('#editorHost p')].find(p => /lined|discharge grows/.test(p.textContent) && /study/.test(p.textContent));
  const dlgOf = cls => [...document.querySelectorAll('.dlg.show')].find(x => x.querySelector(cls));
  const chipVar = (scope, v) => [...scope.querySelectorAll('.mk-mx-chip')].find(b => b.querySelector('annotation')?.textContent.trim() === v || b.dataset.var === v);
  const chipOp = (scope, label) => [...scope.querySelectorAll('.mk-mx-chip')].find(b => b.textContent.trim() === t(label));
  const menuItem = label => D.wait(() => D.find('.menu button.mi', new RegExp('^' + t(label).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))));
  const result = async (dlg, prev) => { await sleep(150); return D.wait(() => !dlg.querySelector('.mk-mx-wait') && dlg.querySelector('.mk-mx-res') && dlg.querySelector('.mk-mx-out').textContent !== prev && dlg.querySelector('.mk-mx-out').textContent, 30000); };
  const pane = () => document.querySelector('#mkwPane');
  const item = re => D.wait(() => [...(pane()?.querySelectorAll('.mkw-item:not(.mkw-done)') || [])].find(x => re.test(x.querySelector('.mkw-i-txt')?.textContent || '')), 8000);
  const openPane = async (show) => {
    if (show) {
      const tab = D.find('.rtab', t('Review'));
      if (tab) await D.click(tab, { after: 400 });
      const btn = D.find('[data-cmd="review.writingAssistant"]');
      if (btn) await D.click(btn, { after: 600 }); else await app.commands.run('review.writingAssistant');
    } else await app.commands.run('review.writingAssistant');
    return D.wait(() => pane()?.querySelector('.mkw-item'), 15000);
  };
  // pick a suggestion, show its card, accept the first fix
  const fix = async (re, line, hold = 1500) => {
    const it = await item(re);
    await D.click(it, { after: 450, fy: 0.35 });
    const card = await D.wait(() => pane()?.querySelector('.mkw-item.sel .mkw-i-card .mkw-fix') && pane().querySelector('.mkw-item.sel .mkw-i-card'), 5000);
    await D.say(line, { n: 'i', hold: 300 }); D.ring(card, 4); await sleep(hold); D.ring(null);
    await D.click(card.querySelector('.mkw-fix'), { after: 650 });
  };

  // ---- set up off camera
  await app.mathEngine.engine();
  try { await app.mathEngine.analyze(M1, 'solve', 'S'); } catch {}
  const d = app.docs.create({ text, title: 'Flow in a lined channel' });
  app.setMode('word'); await sleep(1500);
  try { await app.writing.check?.(d); } catch {}
  await sleep(800);

  await D.rec('02-launch');
  await D.kinetic(['Write.', 'Fix.', 'Calculate.', 'Graph.'], { title: 'Markooj', sub: 'One free editor for your research paper', beat: 620, hold: 2300 });

  // ---- 01 writing
  await D.chapter('01', 'Writing that checks itself');
  await D.camera(para(), 1.55, 1100);
  await D.say('Mistakes are underlined as you write', { hold: 2000 });
  await D.camera(null, 1, 800);
  await D.say('Open the Writing Assistant', { n: 1, hold: 200 });
  await openPane(true);
  await D.camera(pane(), 1.35, 900);
  await fix(/discussed about/, 'Each suggestion says what is wrong and why', 1800);
  await fix(/^their|^Their/, 'Commonly confused words, fixed in one click', 1200);
  await D.say('Wordy phrases get shorter', { n: 2, hold: 200 });
  await fix(/In order to/, '“In order to” → “To”', 1100);
  await fix(/a large number of/, '“A large number of” → “many”', 1100);
  const all = pane().querySelector('.mkw-acceptall');
  if (all) { await D.say('Or accept every safe fix at once', { n: 3, hold: 300 }); await D.click(all, { after: 700 }); }
  await D.camera(null, 1, 700);
  await D.camera(para(), 1.55, 1000);
  await D.say('Clear and correct. Nothing left your computer.', { n: 'i', hold: 2400 });
  await D.camera(null, 1, 800);
  app.writing.pane?.close?.(); await sleep(300);

  // ---- 02 math
  await D.chapter('02', 'Math that calculates');
  const e1 = eqEl(M1);
  await D.say('Right-click an equation', { n: 1, hold: 300 });
  await D.click(e1, { right: true, after: 450 });
  const mi = await menuItem('Math with this equation'); D.ring(mi, 2); await sleep(500);
  await D.click(mi, { after: 200 }); D.ring(null);
  let dlg = await D.wait(() => dlgOf('.mk-mx'));
  let out = await result(dlg, '');
  await D.camera(dlg.querySelector('.dlg') || dlg.firstElementChild || dlg, 1.3, 800);
  await D.say('Solve it for any variable', { n: 2, hold: 200 });
  await D.click(chipOp(dlg, 'Solve for'), { after: 150 }); out = dlg.querySelector('.mk-mx-out').textContent;
  await D.click(chipVar(dlg, 'S'), { after: 100 });
  out = await result(dlg, out); D.ring(dlg.querySelector('.mk-mx-out'), 6); await sleep(1800); D.ring(null);
  await D.say('Differentiate, integrate, put in values…', { n: 3, hold: 200 });
  await D.click(chipOp(dlg, 'Differentiate'), { after: 150 });
  await D.click(chipVar(dlg, 'R'), { after: 100 });
  out = await result(dlg, out); D.ring(dlg.querySelector('.mk-mx-out'), 6); await sleep(1700); D.ring(null);
  await D.say('…and insert the step into your paper', { n: 4, hold: 300 });
  await D.click(D.find('.dlg-foot .btn.primary', null, dlg), { after: 600 });
  await D.camera(null, 1, 700);

  // ---- 03 graph
  await D.chapter('03', 'Graph it, with your data');
  const e2 = eqEl(M2); e2.scrollIntoView({ behavior: 'smooth', block: 'start' }); await sleep(900);
  await D.click(e2, { right: true, after: 450 });
  const gi = await menuItem('Graph this equation'); D.ring(gi, 2); await sleep(400); await D.click(gi, { after: 200 }); D.ring(null);
  const g = await D.wait(() => { const x = dlgOf('.mk-gr'); return x && x.querySelector('.mk-gr-plot path') && x; }, 30000);
  const yChip = g.querySelector('.mk-gr-xs .mk-mx-chip[data-var="y"]');
  if (yChip && !yChip.classList.contains('on')) await D.click(yChip, { after: 300 });
  await D.camera(g.querySelector('.mk-gr-plot'), 1.45, 900);
  await D.say('Your measured points, on the curve', { n: 'i', hold: 1800 });
  await D.camera(null, 1, 600);
  await D.say('Drag a slider: the curve follows', { n: 1, hold: 200 });
  const row = [...g.querySelectorAll('.mk-gr-val')].find(r => r.querySelector('annotation')?.textContent.trim() === 'n') || g.querySelector('.mk-gr-val');
  const rg = row.querySelector('input[type=range]'), v0 = +rg.value;
  await D.slide(rg, v0 * 0.55, 1500); await sleep(300); await D.slide(rg, v0, 1100);
  await D.say('Compare several values at once', { n: 2, hold: 200 });
  const fam = g.querySelector('.mk-gr-fam'); await D.click(fam, { after: 250 });
  fam.value = 'n'; fam.dispatchEvent(new Event('change')); await sleep(300);
  await D.camera(g.querySelector('.mk-gr-plot'), 1.45, 800); await sleep(1500); await D.camera(null, 1, 600);
  await D.say('Insert it as a numbered figure', { n: 3, hold: 300 });
  await D.click(D.find('.dlg-foot .btn.primary', null, g), { after: 800 });
  const fig = await D.wait(() => document.querySelector('#editorHost img[src^="data:image/svg"]'), 8000).catch(() => null);
  if (fig) { fig.scrollIntoView({ behavior: 'smooth', block: 'center' }); await sleep(800); await D.camera(fig, 1.35, 1000); }
  await D.say('Figure, caption and number. Done.', { n: 'i', hold: 2200 }); await D.hush();
  await D.camera(null, 1, 700); await D.chapterOff();

  const end = await D.card({ title: 'Markooj', sub: 'Free and open source · Windows, macOS, Linux · Works offline', tags: ['Grammar checking', 'Math that calculates', 'Python in your documents'], url: 'datakeen.github.io/markooj' });
  await sleep(3800);
  const r = await D.stop();
  console.log('[demo] video ' + JSON.stringify(r));
  await end.hide();

  // ---- gallery images (not in the video)
  document.querySelector('#editorHost')?.scrollTo?.(0, 0); fig?.closest('#editorHost') && document.querySelector('#editorHost .mk-page')?.scrollIntoView?.({ block: 'start' });
  const hide = on => { document.getElementById('mkDemo').style.visibility = on ? 'hidden' : ''; };
  const shoot = async () => { hide(true); await sleep(250); const s = await D.grab(); hide(false); return s; };
  const box = el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  const dbox = el => { const kids = [...el.children].map(c => c.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0 && r.width < innerWidth * 0.95); if (!kids.length) return box(el); const x = Math.min(...kids.map(r => r.left)), y = Math.min(...kids.map(r => r.top)); return { x, y, w: Math.max(...kids.map(r => r.right)) - x, h: Math.max(...kids.map(r => r.bottom)) - y }; };
  const pad = (b, p) => ({ x: Math.max(0, b.x - p), y: Math.max(0, b.y - p), w: Math.min(innerWidth, b.w + 2 * p), h: Math.min(innerHeight, b.h + 2 * p) });

  // G1: the app, a paper with its figure
  eqEl(M1).scrollIntoView({ block: 'center' }); await sleep(500);
  let shot = await shoot();
  console.log('[demo] still ' + await D.gallery(shot, { x: 0, y: 0, w: 1160, h: 530 }, { name: 'ph-1-word', eyebrow: 'Free Markdown editor for research', title: 'Write like in Word. Save plain Markdown.' }));

  // G2: Writing Assistant with a card
  const d2 = app.docs.create({ text: '# Results\n\n' + PARA + '\n', title: 'Results' });
  await sleep(1200); try { await app.writing.check?.(d2); } catch {}
  await openPane(false);
  const it2 = await item(/discussed about/); it2.click(); await D.wait(() => pane().querySelector('.mkw-item.sel .mkw-i-card'), 5000); await sleep(400);
  const pr = box(pane()), pg = box(para() || document.querySelector('#editorHost p'));
  shot = await shoot();
  const gx = Math.min(pg.x, pr.x) - 20, gy = Math.max(0, Math.min(pg.y, pr.y) - 40);
  const cb = box(pane().querySelector('.mkw-item.sel') || pane()); const gb = Math.min(innerHeight, cb.y + cb.h + 16);
  console.log('[demo] still ' + await D.gallery(shot, { x: Math.max(0, gx), y: gy, w: Math.min(innerWidth - Math.max(0, gx), pr.x + pr.w - gx + 10), h: gb - gy }, { name: 'ph-2-writing', eyebrow: 'Writing Assistant · offline', title: 'Grammar suggestions that explain themselves' }));
  app.writing.pane?.close?.(); await app.docs.close(d2.id, { force: true }); await sleep(500);

  // G3: Math dialog with a result
  app.docs.activate(d.id); await sleep(600);
  eqEl(M1).scrollIntoView({ block: 'center' }); await sleep(300);
  const p3 = app.mathEngine.openPanel(eqEl(M1));
  const dl3 = await D.wait(() => dlgOf('.mk-mx'));
  let o3 = await result(dl3, '');
  chipOp(dl3, 'Solve for').click(); await sleep(100); chipVar(dl3, 'S').click(); o3 = await result(dl3, o3);
  shot = await shoot();
  console.log('[demo] still ' + await D.gallery(shot, pad(dbox(dl3), 14), { name: 'ph-3-math', eyebrow: 'Right-click any equation', title: 'Solve, differentiate and integrate in your paper' }));
  D.find('.dlg-foot .btn:not(.primary)', null, dl3)?.click(); await p3; await sleep(300);

  // G4: Graph dialog with several curves and the table points
  eqEl(M2).scrollIntoView({ block: 'start' }); await sleep(300);
  const p4 = app.mathGraph.open(eqEl(M2));
  const g4 = await D.wait(() => { const x = dlgOf('.mk-gr'); return x && x.querySelector('.mk-gr-plot path') && x; }, 30000);
  g4.querySelector('.mk-gr-xs .mk-mx-chip[data-var="y"]')?.click(); await sleep(200);
  const f4 = g4.querySelector('.mk-gr-fam'); f4.value = 'n'; f4.dispatchEvent(new Event('change')); await sleep(500);
  shot = await shoot();
  console.log('[demo] still ' + await D.gallery(shot, pad(dbox(g4), 14), { name: 'ph-4-graph', eyebrow: 'Graph this equation', title: 'Plot it with your measured data, then insert it' }));
  D.find('.dlg-foot .btn:not(.primary)', null, g4)?.click(); await p4; await sleep(300);
  await app.docs.close(d.id, { force: true });
}, { limit: 600000 });
