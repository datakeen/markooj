#!/usr/bin/env node
// Markooj — download the Python packages of the math engine (SymPy) and of code blocks and the playground (numpy, scipy,
// pandas, matplotlib), with
// everything they need, for the optional Python feature.
//
//   node scripts/fetch-pywheels.js            → vendor/pywheels/*.whl (checked against pyodide-lock.json's sha256)
//
// The wheels are Pyodide's own builds from its CDN, the same files pyodide.loadPackage('sympy') would fetch, so
// Markooj loads them offline from the feature folder. scripts/make-features.js (--python) and build/portable-zip.js
// pack vendor/pywheels/*.whl next to pyodide.mjs. Each package's license text is written to licenses/ once.
'use strict';
const fs = require('fs'), path = require('path'), https = require('https'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'vendor', 'pywheels');
const WANT = ['sympy', 'numpy', 'matplotlib', 'scipy', 'pandas'];

const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'node_modules', 'pyodide', 'pyodide-lock.json'), 'utf8'));
const version = require(path.join(ROOT, 'node_modules', 'pyodide', 'package.json')).version;
const CDN = `https://cdn.jsdelivr.net/pyodide/v${version}/full/`;

function closure(names) {
  const out = new Set();
  const add = n => { const k = String(n).toLowerCase(); if (out.has(k)) return; const p = lock.packages[k]; if (!p) throw new Error(`${k} is not in pyodide-lock.json`); out.add(k); for (const d of p.depends || []) add(d); };
  names.forEach(add);
  return [...out].map(k => ({ name: k, ...lock.packages[k] }));
}
function get(url, redirects = 5) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'markooj-build' } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects) { res.resume(); return resolve(get(new URL(res.headers.location, url).href, redirects - 1)); }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error(`${url}: HTTP ${res.statusCode}`)); }
      const chunks = []; res.on('data', c => chunks.push(c)); res.on('end', () => resolve(Buffer.concat(chunks))); res.on('error', reject);
    }).on('error', reject);
  });
}
const sha = b => crypto.createHash('sha256').update(b).digest('hex');

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const p of closure(WANT)) {
    const file = path.join(OUT, p.file_name);
    if (fs.existsSync(file) && sha(fs.readFileSync(file)) === p.sha256) { console.log('kept    ', p.file_name); continue; }
    const buf = await get(CDN + p.file_name);
    if (sha(buf) !== p.sha256) throw new Error(`${p.file_name}: the checksum does not match pyodide-lock.json`);
    fs.writeFileSync(file, buf);
    console.log('fetched ', p.file_name, (buf.length / 1048576).toFixed(1) + ' MB');
    // the package's own license text, for licenses/ (written once, then kept in the repository)
    const lic = path.join(ROOT, 'licenses', `${p.name}-LICENSE.txt`);
    if (!fs.existsSync(lic)) {
      const zip = await require('jszip').loadAsync(buf);
      const entry = Object.keys(zip.files).find(n => /\.dist-info\/(licenses\/)?(LICENSE|COPYING)[^/]*$/i.test(n));
      if (entry) { fs.writeFileSync(lic, `${p.name} ${p.version} (from ${p.file_name}, ${entry})\n\n` + await zip.file(entry).async('string')); console.log('license ', path.relative(ROOT, lic)); }
      else console.warn('warning: no license file in', p.file_name);
    }
  }
})().catch(e => { console.error(e.message || e); process.exit(1); });
