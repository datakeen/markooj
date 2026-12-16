// @name US ⇄ UK English
// @description Convert a document or a selection between US and UK English, with a list of every change and why
// @version 1.0
// @author Markooj
// @icon mkw-globe
// @color #5856d6
//
// A view of the Writing Assistant pane (Review → US ⇄ UK). Pick "To UK English" or "To US English": the pane lists every
// word that would change (old → new, how often, and why: "-our words", "-re words", "-ise", "sulphur and sulfur" …),
// ticked and ready. One click converts; one Undo takes it all back; the list stays as a record you can copy or open as
// a document. It works on the selection, else the whole document.
//   How it knows: spelling rules (-or/-our, -er/-re, -ize/-ise, -yze/-yse, doubled l, -og/-ogue, -ense/-ence, ae/oe)
//   make a candidate that the target dictionary must accept, and a word changes only when the target dictionary does not
//   know it ("meter", "program", "humorous" stay). Fixed pairs cover the rest (data/us-uk-en.json).
//   Careful by default: names (a capital in mid-sentence: "World Health Organization"), quotations and the reference
//   list are listed but not ticked; code, math, links, citations and front matter are never touched; words that differ
//   in meaning (program/programme, license/licence) and everyday words (apartment/flat) are offered, not ticked.
//   It learns: "Never change" keeps a word as it is; editing the new word keeps your own rule; both apply next time.

const Wp = () => app.writing && app.writing.pane;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const spell = () => window.mk && window.mk.spell;
let data = null, loading = null;
function load() {
  if (data) return Promise.resolve(data);
  if (loading) return loading;
  loading = fetch(new URL('../data/us-uk-en.json', location.href)).then(r => (r.ok ? r.json() : null)).catch(() => null).then(d => { data = prepare(d || {}); loading = null; return data; });
  return loading;
}
// word maps per direction from the pairs (with their endings), one-way words, check words and everyday words
function prepare(d) {
  const out = { why: d.why || {}, toUK: new Map(), toUS: new Map(), vocabUK: [], vocabUS: [] };
  const add = (m, from, to, why, check) => { if (from && to && !m.has(from)) m.set(from, { to, why, check: !!check }); };
  for (const [us, uk, sfx, why] of d.pairs || []) for (const s of String(sfx).split('|')) { add(out.toUK, us + s, uk + s, why); add(out.toUS, uk + s, us + s, why); }
  for (const [us, uk, sfx, why] of d.check || []) for (const s of String(sfx).split('|')) { add(out.toUK, us + s, uk + s, why, true); add(out.toUS, uk + s, us + s, why, true); }
  for (const [from, to, why, check] of (d.oneway && d.oneway.toUS) || []) add(out.toUS, from, to, why, check === 'check');
  for (const [from, to, why, check] of (d.oneway && d.oneway.toUK) || []) add(out.toUK, from, to, why, check === 'check');
  const phrase = (from, to, sfx) => String(sfx).split('|').map(s => ({ from: from + s, to: to + (s && !/s$/.test(to) ? (/(ch|sh|x|s)$/.test(to) ? 'es' : 's') : '') }));
  for (const [us, uk, sfx] of d.vocab || []) { out.vocabUK.push(...phrase(us, uk, sfx)); out.vocabUS.push(...phrase(uk, us, sfx)); }
  return out;
}

// ---- spelling rules: each makes candidates for a lower-case word; the target dictionary decides
const SUF_OR = '(s|ed|ing|ful|fully|less|able|ably|ite|ites|ist|ists|er|ers|al|ally|ism|isms|ize|ized|izes|izing|ise|ised|ises|ising|y|hood|hoods|ed)?';
const RE_SFX = { '': 're', s: 'res', ed: 'red', ing: 'ring' };
const RULES = {
  uk: [
    ['our', w => { const m = new RegExp('^(.+?)or' + SUF_OR + '$').exec(w); return m ? [m[1] + 'our' + (m[2] || '')] : []; }],
    ['re', w => { const m = /^(.*[^aeiou])er(s|ed|ing)?$/.exec(w); return m ? [m[1] + RE_SFX[m[2] || '']] : []; }],
    ['yse', w => { const m = /^(.*)yz(e|es|ed|ing|er|ers)$/.exec(w); return m ? [m[1] + 'ys' + m[2]] : []; }],
    ['ll', w => { const m = /^(.*[aeiou])l(ed|ing|er|ers|or|ors)$/.exec(w); return m ? [m[1] + 'll' + m[2]] : []; }],
    ['l', w => { const m = /^(.*)ll(s|ment|ments|ful|fully|ness)?$/.exec(w); return m ? [m[1] + 'l' + (m[2] || '')] : []; }],
    ['ogue', w => { const m = /^(.*)og(s|ed|ing)?$/.exec(w); return m ? [m[1] + 'ogue' + ({ '': '', s: 's', ed: 'd', ing: 'uing' })[m[2] || '']].map(x => x.replace('ogueuing', 'oguing')) : []; }],
    ['ence', w => { const m = /^(.*)ense(s)?$/.exec(w); return m ? [m[1] + 'ence' + (m[2] || '')] : []; }],
    ['ae', w => { const out = []; for (let i = 0; i < Math.min(w.length - 2, 7); i++) if (w[i] === 'e' && !/[aeo]/.test(w[i - 1] || '')) out.push(w.slice(0, i) + 'a' + w.slice(i), w.slice(0, i) + 'o' + w.slice(i)); return out; }],
  ],
  us: [
    ['our', w => { const m = new RegExp('^(.+?)our' + SUF_OR + '$').exec(w); return m ? [m[1] + 'or' + (m[2] || '')] : []; }],
    ['re', w => { let m = /^(.*[^aeiou])re(s|d)?$/.exec(w); if (m) return [m[1] + 'er' + ({ '': '', s: 's', d: 'ed' })[m[2] || '']]; m = /^(.*[^aeiou])ring$/.exec(w); return m ? [m[1] + 'ering'] : []; }],
    ['ise', w => { const m = /^(.*)is(e|es|ed|ing|er|ers|ation|ations|able|ational|ationally)$/.exec(w); return m ? [m[1] + 'iz' + m[2]] : []; }],
    ['yse', w => { const m = /^(.*)ys(e|es|ed|ing|er|ers)$/.exec(w); return m ? [m[1] + 'yz' + m[2]] : []; }],
    ['ll', w => { const m = /^(.*[aeiou])ll(ed|ing|er|ers|or|ors)$/.exec(w); return m ? [m[1] + 'l' + m[2]] : []; }],
    ['l', w => { let m = /^(.*[aeiou])l(s|ment|ments)?$/.exec(w); const out = m ? [m[1] + 'll' + (m[2] || '')] : []; m = /^(.*[^l])lful(ly|ness)?$/.exec(w); if (m) out.push(m[1] + 'llful' + (m[2] || '')); return out; }],
    ['ogue', w => { const m = /^(.*)og(ue|ues|ued|uing)$/.exec(w); return m ? [m[1] + 'og' + ({ ue: '', ues: 's', ued: 'ed', uing: 'ing' })[m[2]]] : []; }],
    ['ence', w => { const m = /^(.*)ence(s)?$/.exec(w); return m ? [m[1] + 'ense' + (m[2] || '')] : []; }],
    ['ae', w => { const out = []; for (let i = 0; i < Math.min(w.length - 2, 8); i++) if ((w[i] === 'a' || w[i] === 'o') && w[i + 1] === 'e') out.push(w.slice(0, i) + w.slice(i + 1)); return out; }],
  ],
};
// -ize words that are not -ise in the UK, or mean something else with -ise
const ISE_NOT = new Set('size sizes sized sizing resize resized resizes resizing downsize downsized downsizing oversize oversized upsize capsize capsized capsizing seize seized seizes seizing prize prizes prized prizing baize maize assize assizes outsize'.split(' '));
const ISE_RE = /^(.*)iz(e|es|ed|ing|er|ers|ation|ations|able|ational|ationally)$/;

function known(code, words) {
  const list = [...new Set(words)].filter(Boolean); if (!list.length) return new Set();
  let bad = []; try { bad = spell().check(code, list) || []; } catch { return new Set(); }
  const b = new Set(bad.map(i => list[i])); return new Set(list.filter(w => !b.has(w)));
}
function caseLike(src, rep) {
  if (src.length > 1 && src === src.toUpperCase() && src !== src.toLowerCase()) return rep.toUpperCase();
  if (src[0] !== src[0].toLowerCase()) return rep[0].toUpperCase() + rep.slice(1);
  return rep;
}
const settings = () => { const v = app.settings.get('usuk', {}); return v && typeof v === 'object' ? v : {}; };
const saveSettings = patch => app.settings.set('usuk', { ...settings(), ...patch });
const userRules = target => (settings().rules || []).filter(r => r && r.target === target && r.from && r.to);
const keepWords = target => new Set((settings().keep || []).filter(k => k && k.target === target).map(k => k.word));

// text that is not prose: front matter, code, math, pictures, link addresses, citations, HTML, comments, attributes
function protectedRanges(text) {
  const out = [];
  try {
    const A = app.research && app.research.analyze ? app.research.analyze(text) : null;
    if (A) for (const k of ['front', 'fenced', 'inlineCode', 'displayMath', 'inlineMath', 'images', 'cites', 'comments', 'html', 'urls']) for (const r of A[k] || []) out.push([r[0], r[1]]);
  } catch {}
  for (const re of [/\]\([^)\n]*\)/g, /<[^>\n]+>/g, /\{[#.][^}\n]*\}/g, /https?:\/\/\S+/g, /^---\n[\s\S]*?\n---\n/g, /```[\s\S]*?```/g, /`[^`\n]+`/g, /\$\$[\s\S]+?\$\$/g, /\$[^$\n]+\$/g, /\[@[^\]\n]*\]/g]) for (const m of text.matchAll(re)) out.push([m.index, m.index + m[0].length]);
  return out.sort((a, b) => a[0] - b[0]);
}
const inRanges = (rs, a, b) => rs.some(r => a < r[1] && b > r[0]);

/**
 * What would change: {target, changes: [{start, end, from, to, rule, why, flag}], groups: [...]} for text[from, to).
 * flag: '' (ticked), 'name', 'quote', 'refs', 'check' (shown, not ticked).
 */
function plan(text, target, o = {}) {
  const D = data || prepare({});
  const from = Math.max(0, o.from ?? 0), to = Math.min(text.length, o.to ?? text.length);
  const tCode = target === 'uk' ? 'en-GB' : 'en-US', sCode = target === 'uk' ? 'en-US' : 'en-GB';
  const ise = o.ise !== false, keep = o.keep || keepWords(target), mine = new Map((o.rules || userRules(target)).map(r => [r.from.toLowerCase(), r.to]));
  const fixed = target === 'uk' ? D.toUK : D.toUS;
  const prot = protectedRanges(text);
  const toks = [];
  for (const m of text.slice(from, to).matchAll(/[A-Za-z]+/g)) { const a = from + m.index, b = a + m[0].length; if (!inRanges(prot, a, b)) toks.push({ w: m[0], start: a, end: b }); }
  const lower = [...new Set(toks.map(t => t.w.toLowerCase()))];
  // the conversion of each lower-case word
  const conv = new Map();
  for (const w of lower) {
    if (keep.has(w)) continue;
    if (mine.has(w)) { conv.set(w, { to: mine.get(w), rule: 'mine' }); continue; }
    if (fixed.has(w)) { const f = fixed.get(w); conv.set(w, { to: f.to, rule: f.why, check: f.check }); }
  }
  const rest = lower.filter(w => !conv.has(w) && !keep.has(w) && w.length > 2);
  const knownT = known(tCode, rest);
  const rejected = rest.filter(w => !knownT.has(w));
  const knownS = known(sCode, rejected);
  const cands = [];
  for (const w of rejected) { if (!knownS.has(w)) continue; for (const [id, fn] of RULES[target]) for (const c of fn(w)) if (c && c !== w) cands.push({ w, id, c }); }
  if (target === 'uk' && ise) for (const w of rest) { if (conv.has(w) || ISE_NOT.has(w) || !knownT.has(w)) continue; const m = ISE_RE.exec(w); if (m && m[1].length > 1) cands.push({ w, id: 'ise', c: m[1] + 'is' + m[2] }); }
  const okC = known(tCode, cands.map(x => x.c));
  for (const x of cands) if (!conv.has(x.w) && okC.has(x.c)) conv.set(x.w, { to: x.c, rule: x.id });
  // occurrences, with care for names, quotations and the reference list
  const quotes = [...text.matchAll(/“[^”\n]*”|"[^"\n]{2,}"/g)].map(m => [m.index, m.index + m[0].length]);
  const refsAt = (() => { const m = /^#{1,6}[ \t]*(references|bibliography|works cited|literature cited|reference list|sources)[ \t]*$/im.exec(text); return m ? m.index : Infinity; })();
  const sentenceStart = i => { let k = i - 1; while (k >= 0 && /[ \t*_\[("“‘'>#-]/.test(text[k])) k--; return k < 0 || /[.!?:\n]/.test(text[k]) || /^\d+\.$/.test(text.slice(Math.max(0, k - 3), k + 1).trim()); };
  // names: a capital mid-sentence is a hint only outside headings and title-case lines (contents lists); a word the
  // text also uses in lower case is an ordinary word, unless it sits in a run of capitals (World Health Organization)
  const lowerSeen = new Set(text.match(/(?<![A-Za-z])[a-z]+(?![A-Za-z])/g) || []);
  const lineOf = i => { const a = text.lastIndexOf('\n', i - 1) + 1; let b = text.indexOf('\n', i); if (b < 0) b = text.length; return [a, b]; };
  const titleMemo = new Map();
  const titleLine = i => {
    const [a, b] = lineOf(i); if (titleMemo.has(a)) return titleMemo.get(a);
    const line = text.slice(a, b); let r = /^\s{0,3}#{1,6}\s/.test(line);
    if (!r) { const ws = line.match(/[A-Za-z]{4,}/g) || []; r = ws.length >= 2 && ws.filter(w => /^[A-Z]/.test(w)).length / ws.length >= 0.6; }
    titleMemo.set(a, r); return r;
  };
  const CONNECT = /^(of|and|for|the|on|de|du|van|von|der)$/;
  const runCap = t => {
    const [la, lb] = lineOf(t.start);
    const before = [...text.slice(la, t.start).matchAll(/[A-Za-z]+/g)].slice(-2).reverse().map(m => ({ w: m[0], at: la + m.index }));
    const after = [...text.slice(t.end, lb).matchAll(/[A-Za-z]+/g)].slice(0, 2).map(m => ({ w: m[0], at: t.end + m.index }));
    const cap = x => x && /^[A-Z]/.test(x.w) && !sentenceStart(x.at);
    const side = arr => cap(arr[0]) || (!!arr[0] && CONNECT.test(arr[0].w) && cap(arr[1]));
    return side(before) || side(after);
  };
  const changes = [];
  for (const t of toks) {
    const c = conv.get(t.w.toLowerCase()); if (!c) continue;
    const rep = caseLike(t.w, c.to); if (rep === t.w) continue;
    let flag = c.check ? 'check' : '';
    if (!flag && t.start >= refsAt) flag = 'refs';
    else if (!flag && inRanges(quotes, t.start, t.end)) flag = 'quote';
    else if (!flag && /^[A-Z]/.test(t.w) && !titleLine(t.start)) {
      const caps = t.w.length > 1 && t.w === t.w.toUpperCase();
      if (caps || (!sentenceStart(t.start) && (runCap(t) || !lowerSeen.has(t.w.toLowerCase())))) flag = 'name';
    }
    changes.push({ start: t.start, end: t.end, from: t.w, to: rep, rule: c.rule, flag });
  }
  // everyday words (phrases), offered but not ticked
  if (o.vocab !== false) {
    for (const v of target === 'uk' ? D.vocabUK : D.vocabUS) {
      const re = new RegExp('(?<![A-Za-z])' + v.from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+') + '(?![A-Za-z])', 'gi');
      for (const m of text.slice(from, to).matchAll(re)) { const a = from + m.index, b = a + m[0].length; if (!inRanges(prot, a, b) && !changes.some(c => c.start < b && c.end > a)) changes.push({ start: a, end: b, from: m[0], to: caseLike(m[0], v.to), rule: 'vocab', flag: 'check' }); }
    }
  }
  changes.sort((a, b) => a.start - b.start);
  const groups = new Map();
  for (const c of changes) {
    const key = c.from.toLowerCase() + '→' + c.to.toLowerCase() + '|' + c.flag;
    if (!groups.has(key)) groups.set(key, { key, from: c.from.toLowerCase(), to: c.to.toLowerCase(), shown: c.to, shownFrom: c.from, rule: c.rule, flag: c.flag, why: whyText(c.rule), count: 0, on: !c.flag, items: [] });
    const g = groups.get(key); g.count++; g.items.push(c);
  }
  return { target, text, from, to, changes, groups: [...groups.values()] };
}
function whyText(rule) {
  if (rule === 'mine') return app.t('Your own rule.');
  return (data && data.why && data.why[rule]) || (data && data.why && data.why.word) || '';
}
const FLAG = {
  name: () => app.t('Looks like a name: names keep their own spelling (World Health Organization). Tick it if it is an ordinary word.'),
  quote: () => app.t('Inside a quotation: quotations keep the spelling of the source.'),
  refs: () => app.t('In the reference list: titles keep the spelling they were published with.'),
  check: () => app.t('Changes the word or depends on the meaning. Tick it if it fits.'),
};
// ---- changes made this session: each keeps the places it changed, so it can be undone on its own later
const sessions = new Map(); // doc id → { text, changed: [entry], kept: [entry] }
let seq = 0;
function sess(doc) { let s = sessions.get(doc.id); if (!s) { s = { text: doc.text, changed: [], kept: [] }; sessions.set(doc.id, s); } return s; }
/** Follow an edit made elsewhere (typing, Undo): places before it stay, places after it move, places inside it are lost. */
function follow(s, text) {
  if (text === s.text) return;
  const o = s.text, n = Math.min(o.length, text.length); let a = 0, z = 0;
  while (a < n && o.charCodeAt(a) === text.charCodeAt(a)) a++;
  while (z < n - a && o.charCodeAt(o.length - 1 - z) === text.charCodeAt(text.length - 1 - z)) z++;
  const oEnd = o.length - z, d = text.length - o.length;
  for (const e of s.changed) e.spans = e.spans.map(sp => (!sp ? null : sp.b <= a ? sp : sp.a >= oEnd ? { ...sp, a: sp.a + d, b: sp.b + d } : null));
  s.text = text;
}
/** Make edits [{a, b, to}] (positions in the current text, no overlaps) in one step: one Undo. Returns old → new position. */
function edit(doc, edits) {
  const s = sess(doc); follow(s, doc.text);
  const es = [...edits].sort((x, y) => x.a - y.a);
  const map = x => { let d = 0; for (const e of es) { if (e.b <= x) d += e.to.length - (e.b - e.a); else break; } return x + d; };
  for (const e of s.changed) e.spans = e.spans.map(sp => (!sp || es.some(x => x.a < sp.b && x.b > sp.a) ? null : { ...sp, a: map(sp.a), b: map(sp.b) }));
  let t = doc.text; for (let i = es.length - 1; i >= 0; i--) t = t.slice(0, es[i].a) + es[i].to + t.slice(es[i].b);
  if (S.scope && S.scope.text === doc.text) S.scope = { ...S.scope, from: map(S.scope.from), to: map(S.scope.to), text: t };
  s.text = t; doc.setText(t, 'usuk');
  return map;
}
const flush = doc => { try { if (doc === app.docs.active()) app.editors.active()?.flush?.(); } catch {} };
/** Change every place of the given cards in one step. Returns { n, entries } or null when the text moved on. */
function accept(doc, p, groups) {
  if (!doc || doc.readOnly || !p) return null;
  flush(doc);
  if (doc.text !== p.text) return null;
  const edits = [], taken = [];
  for (const g of groups) {
    const its = g.items.filter(c => doc.text.slice(c.start, c.end) === c.from && !edits.some(e => e.a < c.end && e.b > c.start));
    if (!its.length) continue;
    its.forEach(c => edits.push({ a: c.start, b: c.end, to: c.to })); taken.push([g, its]);
  }
  if (!edits.length) return { n: 0, entries: [] };
  const map = edit(doc, edits), s = sess(doc), entries = [];
  for (const [g, its] of taken) {
    const e = { id: ++seq, key: g.key, from: g.shownFrom, to: g.shown, fromL: g.from, toL: g.to, why: g.why, flag: g.flag, target: p.target, count: its.length, at: its[0].start,
      spans: its.map(c => { const a = map(c.start); return { a, b: a + c.to.length, was: c.from, now: c.to }; }) };
    s.changed.push(e); entries.push(e);
  }
  app.events.emit('usuk:converted', { target: p.target, n: edits.length, groups: entries.map(e => ({ from: e.from, to: e.to, count: e.count, why: e.why })), doc: doc.id });
  return { n: edits.length, entries };
}
/** Put the old words back for these session entries (any order, any time). Returns how many places changed back. */
function undoEntries(doc, entries) {
  flush(doc);
  const s = sess(doc); follow(s, doc.text);
  const edits = [];
  for (const e of entries) for (const sp of e.spans) if (sp && doc.text.slice(sp.a, sp.b) === sp.now && !edits.some(x => x.a < sp.b && x.b > sp.a)) edits.push({ a: sp.a, b: sp.b, to: sp.was });
  s.changed = s.changed.filter(e => !entries.includes(e));
  if (edits.length) edit(doc, edits);
  return edits.length;
}
const sessionRecord = (s, target) => { const list = s.changed.filter(e => e.target === target); return { target, n: list.reduce((k, e) => k + e.count, 0), groups: list.map(e => ({ from: e.from, to: e.to, count: e.count, why: e.why })) }; };
function recordMarkdown(r) {
  const title = r.target === 'uk' ? app.t('Changes from US to UK English') : app.t('Changes from UK to US English');
  const cell = s => String(s).replace(/\|/g, '\\|');
  return `# ${title}\n\n${app.tn('{count} changes.', r.n)}\n\n| ${app.t('Before')} | ${app.t('After')} | ${app.t('Times')} | ${app.t('Why')} |\n|---|---|---:|---|\n` + r.groups.map(g => `| ${cell(g.from)} | ${cell(g.to)} | ${g.count} | ${cell(g.why)} |`).join('\n') + '\n';
}

// ---- where to convert: the selection (as offsets in the Markdown source), else the whole document
function selectionRange(doc) {
  const ed = app.editors.active(); let s = null; try { s = ed && ed.getSelection && ed.getSelection(); } catch {}
  if (!s || !s.text || !s.text.trim()) return null;
  if (Number.isFinite(s.start) && Number.isFinite(s.end) && s.end > s.start) return { from: s.start, to: s.end, words: (s.text.match(/[A-Za-z]+/g) || []).length };
  // Word view: find the selected words in the source (markup may sit between them)
  const words = s.text.match(/[\p{L}\p{N}]+/gu) || []; if (!words.length) return null;
  const pat = ws => new RegExp(ws.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[^\\p{L}\\p{N}]+'), 'gu');
  const head = pat(words.slice(0, 6)).exec(doc.text); if (!head) return null;
  const re = pat(words.slice(-6)); re.lastIndex = head.index; const tail = re.exec(doc.text);
  return { from: head.index, to: tail ? tail.index + tail[0].length : head.index + head[0].length, words: words.length };
}

// ---- the pane: a fixed top and a scrolling list of cards. Accepted and kept cards stay, with Undo, for this session.
const S = { target: null, scope: null, plan: null, editing: null, docId: null, tab: 'review', focus: null, wantFocus: false, keepTicks: null, body: null };
let viewAdded = false;
function addView() { const P = Wp(); if (viewAdded || !P || !P.addView) return !!viewAdded; P.addView('usuk', { title: () => app.t('US ⇄ UK English'), render: body => render(body) }); viewAdded = true; return true; }
function defaultTarget(doc) { const s = settings().target; if (s === 'uk' || s === 'us') return s; try { return app.writing.languageFor(doc).dialect === 'UK' ? 'us' : 'uk'; } catch { return 'uk'; } }
function replan() {
  const doc = app.docs.active(); if (!doc || doc.kind !== 'markdown') { S.plan = null; return; }
  if (S.docId !== doc.id) { S.scope = null; S.docId = doc.id; S.focus = null; S.keepTicks = null; }
  if (S.scope && S.scope.text !== doc.text) S.scope = null;
  const st = settings();
  S.plan = plan(doc.text, S.target || defaultTarget(doc), { from: S.scope ? S.scope.from : 0, to: S.scope ? S.scope.to : doc.text.length, ise: st.ise !== false, vocab: st.vocab !== false });
  if (S.keepTicks) S.plan.groups.forEach(g => { if (S.keepTicks.has(g.key)) g.on = S.keepTicks.get(g.key); });
  // a change taken back another way (Ctrl+Z) leaves the session once its suggestion is back in the list
  const s = sess(doc); follow(s, doc.text);
  const pending = new Set(S.plan.groups.map(g => g.from + '→' + g.to));
  s.changed = s.changed.filter(e => e.spans.some(Boolean) || !pending.has(e.fromL + '→' + e.toL));
}
const cnt = n => (n > 1 ? `<small>×${n}</small>` : '');
const rowKey = r => (r.dataset.k != null ? `[data-k="${CSS.escape(r.dataset.k)}"]` : r.dataset.c ? `[data-c="${r.dataset.c}"]` : r.dataset.kp ? `[data-kp="${r.dataset.kp}"]` : r.dataset.w != null ? `[data-w="${CSS.escape(r.dataset.w)}"]` : null);
function cardG(g) {
  const word = S.editing === g.key ? `<input class="mkuk-edit" value="${esc(g.shown)}" aria-label="${esc(app.t('Your spelling'))}">` : `<b>${esc(g.shown)}</b>`;
  return `<div class="mkuk-row${g.on ? '' : ' off'}" role="listitem" tabindex="-1" data-k="${esc(g.key)}">
    <input type="checkbox" class="mkuk-on" ${g.on ? 'checked' : ''} aria-label="${esc(app.t('Change “{from}” to “{to}”', { from: g.shownFrom, to: g.shown }))}">
    <div class="mkuk-main"><div class="mkuk-w"><button type="button" class="mkuk-jump" data-a="jump" title="${esc(app.t('Show it in the text'))}">${esc(g.shownFrom)}</button><span class="mkuk-arr">→</span>${word}${cnt(g.count)}</div>
    <div class="mkuk-why">${esc(g.why)}</div>${g.flag ? `<div class="mkuk-flag">${esc(FLAG[g.flag]())}</div>` : ''}
    <div class="mkuk-acts"><button type="button" class="mkuk-acc" data-a="accept" title="${esc(app.tn('Change it now ({count} places). You can undo it here later.', g.count))}">${esc(app.t('Accept'))}</button><button type="button" class="mkuk-a" data-a="edit" title="${esc(app.t('Write the new word yourself; Markooj keeps it as your rule'))}">${esc(app.t('Edit'))}</button><button type="button" class="mkuk-a" data-a="never" title="${esc(app.t('Never change this word when converting'))}">${esc(app.t('Never change'))}</button></div></div></div>`;
}
function cardC(e) {
  const live = e.spans.some(Boolean);
  return `<div class="mkuk-row done" role="listitem" tabindex="-1" data-c="${e.id}"><span class="mkuk-ic" aria-hidden="true">✓</span>
    <div class="mkuk-main"><div class="mkuk-w"><button type="button" class="mkuk-jump" data-a="jump" title="${esc(app.t('Show it in the text'))}">${esc(e.from)}</button><span class="mkuk-arr">→</span><b>${esc(e.to)}</b>${cnt(e.count)}</div>
    <div class="mkuk-why">${esc(e.why)}</div>
    <div class="mkuk-st"><span>${esc(live ? app.t('Changed') : app.t('Changed. The text was edited there since.'))}</span>${live ? `<button type="button" class="mkuk-a" data-a="undo" title="${esc(app.t('Put the old spelling back'))}">${esc(app.t('Undo'))}</button>` : ''}</div></div></div>`;
}
function cardK(k) {
  return `<div class="mkuk-row kept" role="listitem" tabindex="-1" data-kp="${k.id}"><span class="mkuk-ic" aria-hidden="true">–</span>
    <div class="mkuk-main"><div class="mkuk-w"><b>${esc(k.from)}</b><span class="mkuk-arr">≠</span><span class="mkuk-not">${esc(k.to)}</span>${cnt(k.count)}</div>
    <div class="mkuk-st"><span>${esc(app.t('Kept as it is. Markooj will not offer this change again.'))}</span><button type="button" class="mkuk-a" data-a="unkeep">${esc(app.t('Undo'))}</button></div></div></div>`;
}
const cardW = w => `<div class="mkuk-row kept" role="listitem" tabindex="-1" data-w="${esc(w)}"><span class="mkuk-ic" aria-hidden="true">–</span><div class="mkuk-main"><div class="mkuk-w"><b>${esc(w)}</b></div><div class="mkuk-st"><span>${esc(app.t('Never changed'))}</span><button type="button" class="mkuk-a" data-a="unkeep">${esc(app.t('Allow changes'))}</button></div></div></div>`;
const cardR = r => `<div class="mkuk-row rule" role="listitem" tabindex="-1" data-w="${esc('rule:' + r.from)}"><span class="mkuk-ic" aria-hidden="true">✎</span><div class="mkuk-main"><div class="mkuk-w"><span>${esc(r.from)}</span><span class="mkuk-arr">→</span><b>${esc(r.to)}</b></div><div class="mkuk-st"><span>${esc(app.t('Your rule'))}</span><button type="button" class="mkuk-a" data-a="unrule">${esc(app.t('Remove'))}</button></div></div></div>`;

function render(body) {
  if (!body) return; S.body = body;
  if (!data) { body.innerHTML = `<p class="mkuk-note">${esc(app.t('Opening US ⇄ UK English…'))}</p>`; load().then(() => render(body)); return; }
  const doc = app.docs.active();
  if (!doc || doc.kind !== 'markdown') { body.innerHTML = `<p class="mkuk-note">${esc(app.t('Open a Markdown document to convert it between US and UK English.'))}</p>`; return; }
  if (!S.target) S.target = defaultTarget(doc);
  const old = body.querySelector('.mkuk-list'), scroll = old ? old.scrollTop : 0;
  const focusBack = S.wantFocus || !!(old && old.contains(document.activeElement)); S.wantFocus = false;
  replan();
  const st = settings(), p = S.plan, s = sess(doc), T = S.target;
  const nOn = p.groups.filter(g => g.on).reduce((k, g) => k + g.count, 0);
  const changed = s.changed.filter(e => e.target === T);
  const keeps = (st.keep || []).filter(k => k && k.target === T).map(k => k.word), rules = (st.rules || []).filter(r => r && r.target === T && r.from && r.to);
  const lang = (() => { try { return app.writing.languageFor(doc).dialect; } catch { return null; } })();
  const tab = (id, label, n) => `<button type="button" role="tab" class="mkw-tab${S.tab === id ? ' on' : ''}" data-tab="${id}" aria-selected="${S.tab === id}"><span>${esc(label)}</span><em>${n}</em></button>`;
  const scopeTxt = S.scope ? app.tn('The selection ({count} words)', S.scope.words) : app.t('The whole document');
  let top = `<div class="mkuk-seg" role="radiogroup" aria-label="${esc(app.t('Convert to'))}">
      <button type="button" role="radio" data-t="uk" aria-checked="${T === 'uk'}" class="${T === 'uk' ? 'on' : ''}">${esc(app.t('To UK English'))}</button>
      <button type="button" role="radio" data-t="us" aria-checked="${T === 'us'}" class="${T === 'us' ? 'on' : ''}">${esc(app.t('To US English'))}</button></div>
    <p class="mkuk-scope">${esc(scopeTxt)} · ${S.scope ? `<button type="button" class="mkuk-link" data-a="whole">${esc(app.t('Use the whole document'))}</button>` : `<button type="button" class="mkuk-link" data-a="sel" title="${esc(app.t('Select some text first, then click here'))}">${esc(app.t('Only the selection'))}</button>`}</p>
    <details class="mkuk-opts"${S.optsOpen ? ' open' : ''}><summary>${esc(app.t('Options'))}</summary>
      ${T === 'uk' ? `<label class="mkuk-opt"><input type="checkbox" data-o="ise" ${st.ise !== false ? 'checked' : ''}> ${esc(app.t('Write -ise (organise); off keeps -ize (Oxford spelling)'))}</label>` : ''}
      <label class="mkuk-opt"><input type="checkbox" data-o="vocab" ${st.vocab !== false ? 'checked' : ''}> ${esc(app.t('Also offer everyday words (apartment → flat)'))}</label></details>
    <div class="mkw-tabs" role="tablist" aria-label="${esc(app.t('Show'))}">${tab('review', app.t('To review'), p.groups.length)}${tab('changed', app.t('Changed'), changed.length)}${tab('kept', app.t('Kept'), keeps.length + rules.length)}</div>`;
  if (S.tab === 'review' && p.groups.length) top += `<div class="mkuk-bar"><button type="button" class="mkuk-go" data-a="convert" ${nOn ? '' : 'disabled'}>${esc(T === 'uk' ? app.t('Convert to UK English') : app.t('Convert to US English'))}</button><span class="mkuk-sum" aria-live="polite">${esc(app.tn('{count} changes are ticked.', nOn))}</span></div>
    <div class="mkuk-bar mkuk-small"><button type="button" class="mkuk-link" data-a="all">${esc(app.t('Tick all'))}</button><button type="button" class="mkuk-link" data-a="none">${esc(app.t('Tick none'))}</button></div>`;
  if (S.tab === 'changed' && changed.length) top += `<div class="mkuk-bar mkuk-small"><button type="button" class="mkuk-link" data-a="undoall">${esc(app.t('Undo all'))}</button><button type="button" class="mkuk-link" data-a="copy">${esc(app.t('Copy the list'))}</button><button type="button" class="mkuk-link" data-a="doc">${esc(app.t('Open the list as a document'))}</button></div>`;
  if (changed.length && lang && lang !== (T === 'uk' ? 'UK' : 'US')) top += `<button type="button" class="mkuk-tip" data-a="lang">${esc(T === 'uk' ? app.t('Check spelling in English (UK) from now on') : app.t('Check spelling in English (US) from now on'))}</button>`;
  let list = '';
  if (S.tab === 'review') {
    const items = p.groups.map(g => ({ at: g.items[0].start, html: () => cardG(g) }));
    for (const e of changed) items.push({ at: (e.spans.find(Boolean) || { a: e.at }).a, html: () => cardC(e) });
    for (const k of s.kept) if (k.target === T) items.push({ at: k.at, html: () => cardK(k) });
    items.sort((a, b) => a.at - b.at);
    list = items.map(x => x.html()).join('') || `<div class="mkuk-empty">${esc(T === 'uk' ? app.t('Nothing to change: the text is already UK English.') : app.t('Nothing to change: the text is already US English.'))}</div>`;
    if (items.length && !p.groups.length) list = `<div class="mkuk-empty mkuk-ok">${esc(app.t('All done: nothing left to review.'))}</div>` + list;
  } else if (S.tab === 'changed') {
    list = changed.map(cardC).join('') || `<div class="mkuk-empty">${esc(app.t('Nothing changed yet. Click Accept on a card, or Convert to change every ticked card.'))}</div>`;
  } else {
    list = (keeps.length ? `<div class="mkuk-sec">${esc(app.t('Never change'))}</div>` + keeps.map(cardW).join('') : '') + (rules.length ? `<div class="mkuk-sec">${esc(app.t('Your rules'))}</div>` + rules.map(cardR).join('') : '')
      || `<div class="mkuk-empty">${esc(app.t('No kept words yet. Click Never change on a card to keep a word as it is, or Edit to write your own new word.'))}</div>`;
  }
  body.innerHTML = `<div class="mkuk"><div class="mkuk-top">${top}</div><div class="mkuk-list" role="list" tabindex="0" aria-label="${esc(app.t('Changes'))}">${list}</div>
    <p class="mkuk-foot">${esc(app.t('↑↓ move, Enter accepts or undoes, Space ticks, Delete keeps the word. Code, math, links and citations are never changed.'))}</p></div>`;
  const L = body.querySelector('.mkuk-list'); L.scrollTop = scroll;
  if (focusBack) { const r = (S.focus && L.querySelector(S.focus)) || L.querySelector('.mkuk-row'); (r || L).focus({ preventScroll: true }); r?.scrollIntoView({ block: 'nearest' }); }
  wire(body, doc);
}
function reveal(doc, a, b) {
  try { const ed = app.editors.active(); const ta = document.querySelector('#editorHost textarea.mk-src-ta'); if (ta) { ta.focus({ preventScroll: true }); ta.setSelectionRange(a, b); } else ed?.setSelection?.(a, b); ed?.scrollToLine?.(doc.text.slice(0, a).split('\n').length - 1); } catch {}
}
function acceptCards(groups) {
  const doc = app.docs.active();
  const r = accept(doc, S.plan, groups);
  if (!r) { app.ui.toast(app.t('The text changed. Markooj checked it again: look at the list once more, then convert.'), { kind: 'info' }); S.keepTicks = null; render(S.body); return null; }
  if (S.keepTicks) for (const g of groups) S.keepTicks.delete(g.key);
  render(S.body);
  return r;
}
function convertNow() {
  const doc = app.docs.active(), p = S.plan; if (!doc || !p) return null;
  const r = acceptCards(p.groups.filter(g => g.on)); if (!r || !r.n) return r;
  app.ui.toast(p.target === 'uk' ? app.tn('Converted to UK English: {count} changes.', r.n) : app.tn('Converted to US English: {count} changes.', r.n), { kind: 'success', actions: [{ label: app.t('Undo'), run: () => { undoEntries(doc, r.entries); render(S.body); } }] });
  return r;
}
function neverChange(g) {
  const doc = app.docs.active(), st = settings();
  saveSettings({ keep: [...(st.keep || []).filter(k => !(k.word === g.from && k.target === S.target)), { word: g.from, target: S.target }] });
  sess(doc).kept.push({ id: ++seq, word: g.from, from: g.shownFrom, to: g.shown, count: g.count, at: g.items[0].start, target: S.target });
  render(S.body);
}
function unkeep(word) {
  const st = settings(); saveSettings({ keep: (st.keep || []).filter(k => !(k.word === word && k.target === S.target)) });
  const doc = app.docs.active(); if (doc) { const s = sess(doc); s.kept = s.kept.filter(k => !(k.word === word && k.target === S.target)); }
  render(S.body);
}
function wire(body, doc) {
  const p = S.plan, s = sess(doc), L = body.querySelector('.mkuk-list');
  body.querySelectorAll('button').forEach(b => b.addEventListener('mousedown', e => e.preventDefault()));
  body.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => { S.target = b.dataset.t; saveSettings({ target: S.target }); S.editing = null; S.keepTicks = null; render(body); }));
  body.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { S.tab = b.dataset.tab; S.editing = null; L.scrollTop = 0; render(body); body.querySelector('.mkuk-list').scrollTop = 0; }));
  body.querySelector('.mkuk-opts')?.addEventListener('toggle', e => { S.optsOpen = e.target.open; });
  body.querySelectorAll('[data-o]').forEach(c => c.addEventListener('change', () => { saveSettings({ [c.dataset.o]: c.checked }); render(body); }));
  const remember = () => { S.keepTicks = new Map(p.groups.map(g => [g.key, g.on])); paintTicks(body); };
  const top = { all: () => { p.groups.forEach(g => { g.on = true; }); remember(); }, none: () => { p.groups.forEach(g => { g.on = false; }); remember(); },
    whole: () => { S.scope = null; render(body); },
    sel: () => { const r = selectionRange(doc); if (!r) { app.ui.toast(app.t('Select the words to convert in your text, then click Only the selection.'), { kind: 'info' }); return; } S.scope = { ...r, text: doc.text }; render(body); },
    convert: () => convertNow(),
    undoall: () => { const n = undoEntries(doc, s.changed.filter(e => e.target === S.target)); if (n) app.ui.toast(app.tn('Put back {count} old spellings.', n), { kind: 'success' }); render(body); },
    copy: async () => { try { await navigator.clipboard.writeText(recordMarkdown(sessionRecord(s, S.target))); app.ui.toast(app.t('The list of changes is on the clipboard.'), { kind: 'success' }); } catch { app.ui.toast(app.t('Copying did not work. Use Open the list as a document instead.'), { kind: 'warn' }); } },
    doc: () => { const r = sessionRecord(s, S.target); app.docs.create({ text: recordMarkdown(r), title: r.target === 'uk' ? app.t('Changes to UK English') : app.t('Changes to US English') }); },
    lang: () => { app.commands.run('writing.setLanguage', { value: S.target === 'uk' ? 'en-GB' : 'en-US' }); setTimeout(() => render(body), 150); } };
  body.querySelector('.mkuk-top').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && top[b.dataset.a]) top[b.dataset.a](); });
  const itemOf = row => ({ g: row.dataset.k != null ? p.groups.find(g => g.key === row.dataset.k) : null, e: row.dataset.c ? s.changed.find(e => e.id === +row.dataset.c) : null, k: row.dataset.kp ? s.kept.find(k => k.id === +row.dataset.kp) : null, w: row.dataset.w });
  const act = (a, row) => {
    const { g, e, k, w } = itemOf(row);
    if (a === 'jump') { const sp = g ? { a: g.items[0].start, b: g.items[0].end } : e ? e.spans.find(Boolean) : null; if (sp) reveal(doc, sp.a, sp.b); }
    else if (a === 'accept' && g) acceptCards([g]);
    else if (a === 'never' && g) neverChange(g);
    else if (a === 'edit' && g) { S.editing = g.key; render(body); const inp = body.querySelector('.mkuk-edit'); inp?.focus(); inp?.select(); }
    else if (a === 'undo' && e) { if (!undoEntries(doc, [e])) app.ui.toast(app.t('Nothing to undo here: the text was edited at those places since.'), { kind: 'info' }); render(body); }
    else if (a === 'unkeep') unkeep(k ? k.word : w);
    else if (a === 'unrule' && w) { const from = w.slice(5), st = settings(); saveSettings({ rules: (st.rules || []).filter(r => !(r.from === from && r.target === S.target)) }); render(body); }
  };
  L.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); const row = ev.target.closest('.mkuk-row'); if (row) S.focus = rowKey(row); if (b && row) act(b.dataset.a, row); });
  L.addEventListener('change', ev => { const c = ev.target.closest('.mkuk-on'); if (!c) return; const { g } = itemOf(c.closest('.mkuk-row')); if (g) { g.on = c.checked; remember(); } });
  L.addEventListener('keydown', ev => {
    if (ev.target.closest('.mkuk-edit')) return;
    const rows = [...L.querySelectorAll('.mkuk-row')]; if (!rows.length) return;
    const row = ev.target.closest('.mkuk-row'), i = row ? rows.indexOf(row) : -1;
    const go = j => { const r = rows[Math.max(0, Math.min(rows.length - 1, j))]; S.focus = rowKey(r); r.focus(); r.scrollIntoView({ block: 'nearest' }); };
    const after = () => { const nx = rows[i + 1] || rows[i - 1]; S.focus = nx ? rowKey(nx) : null; S.wantFocus = true; };
    if (ev.key === 'ArrowDown') { ev.preventDefault(); go(i + 1); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); go(i < 0 ? 0 : i - 1); }
    else if (ev.key === 'Home') { ev.preventDefault(); go(0); }
    else if (ev.key === 'End') { ev.preventDefault(); go(rows.length - 1); }
    else if (!row) return;
    else if (ev.key === 'Enter') { ev.preventDefault(); const { g, e, k } = itemOf(row); S.wantFocus = true; if (g) { after(); act('accept', row); } else if (e) act('undo', row); else if (k || row.dataset.w) { after(); act(row.dataset.w?.startsWith('rule:') ? 'unrule' : 'unkeep', row); } }
    else if (ev.key === ' ') { const c = row.querySelector('.mkuk-on'); if (c) { ev.preventDefault(); c.checked = !c.checked; c.dispatchEvent(new Event('change', { bubbles: true })); } }
    else if (ev.key === 'Delete') { const { g } = itemOf(row); if (g) { ev.preventDefault(); after(); act('never', row); } }
  });
  const inp = body.querySelector('.mkuk-edit');
  if (inp) {
    const g = p.groups.find(x => x.key === S.editing);
    const save = () => { const v = inp.value.trim(); S.editing = null; if (g && v && v.toLowerCase() !== g.to) { const st = settings(); saveSettings({ rules: [...(st.rules || []).filter(r => !(r.from === g.from && r.target === S.target)), { from: g.from, to: v, target: S.target }] }); app.ui.toast(app.t('Saved as your rule: {from} → {to}.', { from: g.from, to: v }), { kind: 'success' }); } render(body); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); save(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); S.editing = null; render(body); } });
    inp.addEventListener('blur', () => { if (S.editing != null) save(); });
  }
}
function paintTicks(body) {
  const p = S.plan; if (!p) return;
  body.querySelectorAll('.mkuk-row[data-k]').forEach(r => { const g = p.groups.find(x => x.key === r.dataset.k); if (!g) return; const c = r.querySelector('.mkuk-on'); c.checked = !!g.on; r.classList.toggle('off', !g.on); });
  const n = p.groups.filter(g => g.on).reduce((s, g) => s + g.count, 0);
  const sum = body.querySelector('.mkuk-sum'); if (sum) sum.textContent = app.tn('{count} changes are ticked.', n);
  const go = body.querySelector('[data-a="convert"]'); if (go) go.disabled = !n;
}
function open(target, useSelection) {
  const doc = app.docs.active();
  if (!doc || doc.kind !== 'markdown') { app.ui.toast(app.t('Open a Markdown document to convert it between US and UK English.'), { kind: 'info' }); return; }
  if (target) { S.target = target; saveSettings({ target }); }
  S.keepTicks = null; S.editing = null; S.docId = doc.id; S.tab = 'review'; S.focus = null;
  const r = useSelection !== false ? selectionRange(doc) : null;
  S.scope = r ? { ...r, text: doc.text } : null;
  load().then(() => { addView(); Wp().open('usuk'); });
}

const style = document.createElement('style');
style.textContent = `.mkuk{display:flex;flex-direction:column;gap:8px;font-size:13px;flex:1;min-height:0}
.mkuk-top{flex:none;display:flex;flex-direction:column;gap:8px}
.mkuk-seg{display:flex;gap:2px;padding:2px;border-radius:9px;background:var(--hover)}.mkuk-seg button{flex:1;height:28px;border:0;border-radius:7px;background:none;font:inherit;font-weight:500;color:var(--text-2);cursor:pointer;transition:background .15s,color .15s}.mkuk-seg button:hover{color:var(--text)}.mkuk-seg button.on{background:var(--surface);color:var(--text);font-weight:600;box-shadow:0 0 0 .5px var(--line-2),0 1px 2px rgba(0,0,0,.08)}
.mkuk-scope,.mkuk-note{margin:0;color:var(--text-2);font-size:12px}.mkuk-foot{flex:none;margin:0;color:var(--text-3);font-size:11px;line-height:1.45}
.mkuk-opts summary{cursor:pointer;color:var(--text-2);font-size:12px}.mkuk-opts[open]{display:flex;flex-direction:column;gap:5px}.mkuk-opt{display:flex;gap:6px;align-items:flex-start;font-size:12px;color:var(--text-2)}
.mkuk-link{border:0;background:none;color:var(--accent);font:inherit;padding:0 2px;cursor:pointer}.mkuk-link:hover{text-decoration:underline}
.mkuk-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.mkuk-small{font-size:12px;gap:12px}.mkuk-sum{font-size:12px;color:var(--text-2)}
.mkuk-go{height:30px;border:0;border-radius:9px;background:var(--accent);color:#fff;font:inherit;font-weight:600;padding:0 14px;cursor:pointer;transition:filter .15s,transform .12s}.mkuk-go:hover{filter:brightness(1.08)}.mkuk-go:active{transform:scale(.98)}.mkuk-go:disabled{opacity:.45;cursor:default;filter:none;transform:none}
.mkuk-tip{border:0;border-radius:8px;padding:6px 10px;background:color-mix(in srgb,var(--accent) 12%,transparent);color:var(--accent);font:inherit;font-size:12px;font-weight:600;text-align:start;cursor:pointer}
.mkuk-list{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:6px;padding:2px 2px 8px;outline:0;overscroll-behavior:contain}
.mkuk-list:focus-visible{box-shadow:inset 0 0 0 2px var(--accent-ring,var(--accent));border-radius:10px}
.mkuk-row{flex:none;display:flex;gap:9px;align-items:flex-start;padding:9px 11px;border-radius:10px;background:var(--surface);box-shadow:0 0 0 .5px var(--line);transition:box-shadow .15s,background .2s;outline:0}
.mkuk-row:hover{box-shadow:0 0 0 .5px var(--line-2),0 2px 8px rgba(0,0,0,.06)}.mkuk-row:focus{box-shadow:0 0 0 1.5px var(--accent),0 4px 14px rgba(0,0,0,.08)}
.mkuk-row.off .mkuk-main{opacity:.6}
.mkuk-row.done{background:color-mix(in srgb,var(--surface) 90%,var(--mkw-green,#1a9e55))}.mkuk-row.kept,.mkuk-row.rule{background:color-mix(in srgb,var(--surface) 94%,var(--text-3,#888))}
.mkuk-ic{flex:none;width:18px;height:18px;margin-top:1px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:700;color:#fff;background:var(--mkw-green,#1a9e55)}.mkuk-row.kept .mkuk-ic,.mkuk-row.rule .mkuk-ic{background:var(--text-3,#999)}
.mkuk-on{margin-top:3px;accent-color:var(--accent);flex:none}
.mkuk-main{flex:1;min-width:0}.mkuk-w{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px;font-size:13.5px}.mkuk-w small{color:var(--text-3);font-size:11.5px}.mkuk-arr{color:var(--text-3)}
.mkuk-w b{font-weight:600;color:var(--accent)}.mkuk-row.done .mkuk-w b{color:var(--mkw-green,#1a9e55)}.mkuk-row.kept .mkuk-w b,.mkuk-row.rule .mkuk-w b{color:var(--text)}.mkuk-not{color:var(--text-3);text-decoration:line-through}
.mkuk-jump{border:0;background:none;padding:0;font:inherit;color:var(--text-2);text-decoration:line-through;text-decoration-color:var(--mkw-red,#d9534f);cursor:pointer}.mkuk-jump:hover{color:var(--text)}.mkuk-row.done .mkuk-jump{text-decoration-color:var(--text-3)}
.mkuk-why{color:var(--text-2);font-size:12px;margin-top:3px;line-height:1.45}.mkuk-flag{color:#b25000;font-size:12px;margin-top:3px;line-height:1.45}
.mkuk-acts,.mkuk-st{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:7px;font-size:12px}.mkuk-st span{color:var(--mkw-green,#1a9e55);font-weight:600}.mkuk-row.kept .mkuk-st span,.mkuk-row.rule .mkuk-st span{color:var(--text-2)}
.mkuk-acc{height:24px;border:0;border-radius:7px;background:var(--accent);color:#fff;font:inherit;font-size:12px;font-weight:600;padding:0 12px;cursor:pointer;transition:filter .15s}.mkuk-acc:hover{filter:brightness(1.08)}
.mkuk-a{border:0;background:none;padding:0;color:var(--accent);font:inherit;font-size:12px;cursor:pointer}.mkuk-a:hover{text-decoration:underline}
.mkuk-edit{font:inherit;width:9em;border:1px solid var(--accent);border-radius:5px;padding:1px 4px}
.mkuk-empty{color:var(--text-3);text-align:center;padding:24px 10px;font-size:12.5px;line-height:1.5}.mkuk-ok{padding:10px;color:var(--mkw-green,#1a9e55);font-weight:600}
.mkuk-sec{font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--text-3);margin:6px 2px 0}`;
document.head.appendChild(style);

// ---- commands, ribbon, right-click
app.commands.register('usuk.open', { label: app.tm('US ⇄ UK English'), icon: 'mkw-globe', category: 'Review',
  description: app.tm('Convert the document or the selection between US and UK English, with a list of every change and why.'),
  isActive: () => Wp()?.view === 'usuk', run: () => { if (Wp()?.view === 'usuk') { Wp().close(); return; } open(null); } });
app.commands.register('usuk.toUK', { label: app.tm('Convert to UK English'), icon: 'mkw-globe', category: 'Review',
  description: app.tm('List the US spellings in the selection or the document (color, center, analyze …) with their UK forms, ready to convert in one click.'), run: () => open('uk') });
app.commands.register('usuk.toUS', { label: app.tm('Convert to US English'), icon: 'mkw-globe', category: 'Review',
  description: app.tm('List the UK spellings in the selection or the document (colour, centre, analyse …) with their US forms, ready to convert in one click.'), run: () => open('us') });
app.ribbon.addGroup('review', { id: 'rev-usuk', label: app.tm('US ⇄ UK'), order: 27, items: [
  { type: 'big', command: 'usuk.open', label: app.tm('US ⇄ UK'), icon: 'mkw-globe' },
  { type: 'col', items: [{ type: 'small', command: 'usuk.toUK', label: app.tm('To UK English'), icon: 'mkw-globe', showLabel: true }, { type: 'small', command: 'usuk.toUS', label: app.tm('To US English'), icon: 'mkw-globe', showLabel: true }] },
] });
{
  let removeCtx = null;
  const hook = () => { if (removeCtx || !app.writing?.addContextItems) return; removeCtx = app.writing.addContextItems(({ selection }) => (selection && /[A-Za-z]{3}/.test(selection) ? [
    { label: app.t('Convert the selection to UK English…'), icon: 'mkw-globe', run: () => open('uk') },
    { label: app.t('Convert the selection to US English…'), icon: 'mkw-globe', run: () => open('us') }] : [])); };
  hook(); app.events?.on?.('ready', hook);
  let t = 0; app.docs && app.events?.on?.('doc:changed', ev => { const d = ev && ev.doc; if (d && sessions.has(d.id)) follow(sessions.get(d.id), d.text); if (Wp()?.view !== 'usuk' || S.editing != null) return; clearTimeout(t); t = setTimeout(() => { const body = Wp()?.el?.querySelector('.mkw-p-body'); if (body) render(body); }, 700); });
}

// ---- self-test (smoke mode)
app.tests.register('add-in us-uk: rules with the dictionary, pairs, names and quotations kept, one-step convert and undo, a record of changes', async () => {
  const A = app.assert, sleep = ms => new Promise(r => setTimeout(r, ms));
  await load();
  const conv = (t, target, o) => { const p = plan(t, target, { keep: new Set(), rules: [], ...o }); const m = {}; for (const c of p.changes) m[c.from] = c.to + (c.flag ? '?' + c.flag : ''); return m; };
  const uk = conv('The color of the center was analyzed. We traveled to the theater and cataloged the fiber samples; the defense used sulfur and aluminum, gray tones, an anemia study and fulfill skillful modeling.', 'uk');
  const wantUk = { color: 'colour', center: 'centre', analyzed: 'analysed', traveled: 'travelled', theater: 'theatre', cataloged: 'catalogued', fiber: 'fibre', defense: 'defence', sulfur: 'sulphur', aluminum: 'aluminium', gray: 'grey', anemia: 'anaemia', fulfill: 'fulfil', skillful: 'skilful', modeling: 'modelling' };
  for (const [a, b] of Object.entries(wantUk)) A(uk[a] === b, `to UK: ${a} → ${b}, got ${uk[a]}`);
  const stay = conv('The meter, the parameter, a humorous program and the size of the prize stay. Organize it.', 'uk');
  A(!stay.meter && !stay.parameter && !stay.humorous && !stay.size && !stay.prize, 'words both varieties share stay: ' + JSON.stringify(stay));
  A(stay.program === 'programme?check', 'program/programme is offered, not ticked: ' + stay.program);
  A(stay.Organize === 'Organise', '-ize → -ise (capital kept): ' + stay.Organize);
  A(!conv('Organize it.', 'uk', { ise: false }).Organize, 'Oxford -ize kept when -ise is off');
  const us = conv('The colour of the centre was analysed; we travelled and catalogued the fibre. Whilst learnt, the defence used sulphur and grey anaemia data, fulfil and skilful. Organise it.', 'us');
  const wantUs = { colour: 'color', centre: 'center', analysed: 'analyzed', travelled: 'traveled', catalogued: 'cataloged', fibre: 'fiber', Whilst: 'While', learnt: 'learned', defence: 'defense', sulphur: 'sulfur', grey: 'gray', anaemia: 'anemia', fulfil: 'fulfill', skilful: 'skillful', Organise: 'Organize' };
  for (const [a, b] of Object.entries(wantUs)) A(us[a] === b, `to US: ${a} → ${b}, got ${us[a]}`);
  const care = conv('We cite the World Health Organization here. He said “the color is fine” and kept `color` and $center$ and [the center](https://center.example).\n\n# References\n\nSmith (2020). Color in rivers.', 'uk');
  A(care.Organization === 'Organisation?name', 'a name is offered, not ticked: ' + care.Organization);
  const p = plan('He said “the color is fine” and kept `color` and $center$.\n', 'uk', { keep: new Set(), rules: [] });
  A(p.changes.length === 1 && p.changes[0].flag === 'quote', 'quotation offered, code and math untouched: ' + JSON.stringify(p.changes.map(c => [c.from, c.flag])));
  A(care.Color === 'Colour?refs', 'reference list offered, not ticked: ' + care.Color);
  A(conv('We rent an apartment.', 'uk').apartment === 'flat?check', 'everyday words offered: ' + JSON.stringify(conv('We rent an apartment.', 'uk')));
  A(conv('The color.', 'uk', { keep: new Set(['color']) }).color === undefined && conv('The color.', 'uk', { rules: [{ from: 'color', to: 'hue' }] }).color === 'hue', 'never-change words and your rules');
  // names: headings and title-case lines are not evidence; a word also used in lower case is ordinary, unless in a run of capitals
  const nm = conv('# Writing Acknowledgements\n\nIndicating Shared Knowledge ...... 121\nSignalling Transition ........ 125\n\nThe Signalling step and signalling data. We thank the National Organisation of Rivers for the colour.', 'us');
  A(nm.Acknowledgements === 'Acknowledgments' && nm.Signalling === 'Signaling', 'headings and contents lines are ordinary words: ' + JSON.stringify(nm));
  A(nm.Organisation === 'Organization?name', 'a run of capitals is still a name: ' + nm.Organisation);
  // the pane: Accept per card, cards stay with Undo, Never change and its Undo, Convert, Undo all, places follow edits
  const m0 = app.mode, st0 = app.settings.get('usuk', {}), text = '# Notes\n\nThe color of the center was analyzed.\n';
  const d = app.docs.create({ text, title: 'usuk-test' });
  try {
    app.settings.set('usuk', { ...st0, keep: [], rules: [] });
    app.setMode('simple'); await sleep(700);
    open('uk', false); await sleep(400);
    const body = Wp().el.querySelector('.mkw-p-body');
    const L = () => body.querySelector('.mkuk-list'), row = k => body.querySelector(`.mkuk-row[data-k^="${k}→"]`);
    A(Wp().view === 'usuk' && body.querySelectorAll('.mkuk-row[data-k]').length === 3, 'pane lists 3 changes: ' + body.textContent.slice(0, 200));
    A(getComputedStyle(L()).overflowY === 'auto' && getComputedStyle(body.querySelector('.mkuk-top')).flexShrink === '0', 'the list scrolls under a fixed top');
    try { await app.mk.invoke('smoke-shot', 'usuk'); } catch {}
    row('color').querySelector('[data-a="accept"]').click(); await sleep(250);
    A(d.text === '# Notes\n\nThe colour of the center was analyzed.\n', 'Accept changes one card: ' + JSON.stringify(d.text));
    A(body.querySelectorAll('.mkuk-row.done').length === 1 && body.querySelectorAll('.mkuk-row[data-k]').length === 2, 'the accepted card stays, marked Changed');
    row('center').querySelector('[data-a="never"]').click(); await sleep(250);
    A(keepWords('uk').has('center') && body.querySelector('.mkuk-row.kept') && body.querySelectorAll('.mkuk-row[data-k]').length === 1, 'Never change keeps a card with Undo');
    body.querySelector('.mkuk-row.kept [data-a="unkeep"]').click(); await sleep(250);
    A(!keepWords('uk').has('center') && row('center'), 'Undo of Never change brings the card back');
    body.querySelector('[data-a="convert"]').click(); await sleep(300);
    A(d.text === '# Notes\n\nThe colour of the centre was analysed.\n', 'Convert changes the ticked cards: ' + JSON.stringify(d.text));
    try { await app.mk.invoke('smoke-shot', 'usuk-done'); } catch {}
    d.setText('Intro.\n' + d.text, 'test'); await sleep(100);
    body.querySelector('.mkuk-row.done[data-c] [data-a="undo"]').click(); await sleep(250);
    A(d.text === 'Intro.\n# Notes\n\nThe color of the centre was analysed.\n', 'Undo one card later, after other edits: ' + JSON.stringify(d.text));
    body.querySelector('[data-tab="changed"]').click(); await sleep(150);
    const s = sessions.get(d.id);
    A(body.querySelectorAll('.mkuk-row.done').length === 2 && /centre/.test(recordMarkdown(sessionRecord(s, 'uk'))), 'Changed tab and the record');
    body.querySelector('[data-a="undoall"]').click(); await sleep(250);
    A(d.text === 'Intro.\n' + text, 'Undo all: ' + JSON.stringify(d.text));
    // keyboard: Enter accepts the focused card
    body.querySelector('[data-tab="review"]').click(); await sleep(150);
    const r0 = body.querySelector('.mkuk-row[data-k]'); r0.focus(); r0.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await sleep(250);
    A(/colour/.test(d.text), 'Enter accepts: ' + JSON.stringify(d.text));
  } finally { app.settings.set('usuk', st0); sessions.delete(d.id); Wp()?.close?.(); await app.docs.close(d.id, { force: true }); app.setMode(m0); }
});
