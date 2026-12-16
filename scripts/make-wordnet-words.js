#!/usr/bin/env node
// Markooj — real English words from WordNet 3.0 that the bundled spelling dictionary (SCOWL, dictionary-en) lacks.
//
//   node scripts/make-wordnet-words.js   → data/words-wordnet-en.txt
//
// Single words only (no phrases, digits or capitals), 4 to 24 letters, with the regular plural of nouns (/p) and the
// regular forms of verbs (/v): the Writing Assistant reads the file like data/words-technical-en.txt and skips the
// words the dictionary already knows. WordNet 3.0 license: licenses/wordnet-LICENSE.txt (Princeton University).
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const DICT = path.join(ROOT, 'node_modules', 'wordnet-db', 'dict');
const nspell = require('nspell');
const en = path.join(ROOT, 'node_modules', 'dictionary-en');
const sp = nspell(fs.readFileSync(path.join(en, 'index.aff')), fs.readFileSync(path.join(en, 'index.dic')));
// British spellings stay out of this shared list: the UK dictionary knows them, and a US document must still mark them
// (colour, centre, analyse, organisation …); British forms neither dictionary knows go in data/words-uk-en.txt
const gbDir = path.join(ROOT, 'node_modules', 'dictionary-en-gb');
const gb = nspell(fs.readFileSync(path.join(gbDir, 'index.aff')), fs.readFileSync(path.join(gbDir, 'index.dic')));
const US_FORMS = [[/our/, 'or'], [/([^aeiou])re(s|d)?$/, '$1er$2'], [/is(e|es|ed|ing|ation|ations|er|ers)$/, 'iz$1'], [/ys(e|es|ed|ing)$/, 'yz$1'], [/ogue(s)?$/, 'og$1'], [/ence(s)?$/, 'ense$1'], [/ae/, 'e'], [/oe/, 'e'], [/([aeiou])ll(ed|ing|er|ers)$/, '$1l$2']];
const british = w => gb.correct(w) || US_FORMS.some(([re, to]) => { const c = w.replace(re, to); return c !== w && sp.correct(c); });

const lemmas = file => fs.readFileSync(path.join(DICT, file), 'utf8').split('\n').filter(l => l && l[0] !== ' ').map(l => l.split(' ')[0]);
// the index lowercases everything: the data files keep the real case, so names (Aachen, Aaron) and abbreviations
// (AARP) are left out — only words WordNet itself writes in lowercase are kept
const lower = new Set();
for (const f of ['data.noun', 'data.verb', 'data.adj', 'data.adv']) {
  for (const line of fs.readFileSync(path.join(DICT, f), 'utf8').split('\n')) {
    if (!line || line[0] === ' ') continue;
    const p = line.split(' '); const n = parseInt(p[3], 16);
    for (let k = 0; k < n; k++) { const w = p[4 + k * 2].replace(/\(.*\)$/, ''); if (/^[a-z]+$/.test(w)) lower.add(w); }
  }
}
const ok = w => /^[a-z]{5,24}$/.test(w) && lower.has(w);
const nouns = new Set(lemmas('index.noun').filter(ok));
const verbs = new Set(lemmas('index.verb').filter(ok));
const other = new Set([...lemmas('index.adj'), ...lemmas('index.adv')].filter(ok));
const out = new Map();
for (const w of [...nouns, ...verbs, ...other]) {
  if (sp.correct(w)) continue; // the dictionary knows it already
  if (british(w)) continue; // a British spelling (see above)
  const f = (nouns.has(w) ? 'p' : '') + (verbs.has(w) ? 'v' : '');
  out.set(w, f);
}
const lines = [...out.keys()].sort().map(w => (out.get(w) ? w + '/' + out.get(w) : w));
const head = '# Markooj — English words from Princeton WordNet 3.0 that the bundled spelling dictionary lacks (made by\n# scripts/make-wordnet-words.js; WordNet 3.0 license, licenses/wordnet-LICENSE.txt). "/p" plural, "/v" verb forms.\n';
const body = []; for (let i = 0; i < lines.length; i += 12) body.push(lines.slice(i, i + 12).join(' '));
fs.writeFileSync(path.join(ROOT, 'data', 'words-wordnet-en.txt'), head + body.join('\n') + '\n');
console.log(`${lines.length} words → data/words-wordnet-en.txt (${(fs.statSync(path.join(ROOT, 'data', 'words-wordnet-en.txt')).size / 1024).toFixed(0)} KB)`);
