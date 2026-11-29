#!/usr/bin/env node
// One-time extractor: app/index.html (static web v1) `const D=...` -> packages/content/data/*.json.
// Usage: node scripts/extract-content.mjs [--check]
// After M2 the JSON files are the source of truth; do not edit D in app/index.html.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'packages/content/data');
const check = process.argv.includes('--check');

const html = readFileSync(join(root, 'app/index.html'), 'utf8').split('\n');
const grab = (prefix) => {
  const line = html.find((l) => l.startsWith(prefix));
  if (!line) throw new Error(`Line starting with "${prefix}" not found in app/index.html`);
  return line.slice(prefix.length).replace(/;\s*$/, '');
};
const D = JSON.parse(grab('const D='));

// Labels are small JS object literals (single quotes, bare keys): evaluate in an isolated Function.
const lit = (prefix) => new Function(`return (${grab(prefix)})`)();
const partNames = lit('const PARTN=');
const topicNames = lit('const TOPICN=');

const slug = (w) =>
  w.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const sub = (id, q) => ({ id, stem: q[0], options: q[1], answer: 0, explanation: q[2] });

const data = {
  days: D.days.map((d) => ({
    n: d.n, week: d.w, phase: d.p, grammar: d.g, listening: d.l, reading: d.r, speaking: d.s, sunday: d.sun === 1,
  })),
  p5: D.p5.map((q, i) => ({ id: `p5-${i}`, topic: q[3], stem: q[0], options: q[1], answer: q[2], explanation: q[4] })),
  p2: D.p2.map((q, i) => ({ id: `p2-${i}`, prompt: q[0], options: q[1], answer: 0, explanation: q[2] })),
  p3: D.p3.map((c, i) => ({ id: `p3-${i}`, lines: c.lines, questions: c.qs.map((q, j) => sub(`p3-${i}-${j}`, q)) })),
  p7: D.p7.map((c, i) => ({ id: `p7-${i}`, title: c.title, text: c.text, questions: c.qs.map((q, j) => sub(`p7-${i}-${j}`, q)) })),
  dictation: D.dict.map((d, i) => ({ id: `dict-${i}`, level: d.lv, text: d.t, vi: d.vn })),
  vocab: D.vocab.map((v) => ({ id: `v-${slug(v.w)}`, word: v.w, pos: v.p, meaningVi: v.vn, exampleEn: v.ex })),
  grammar: D.gram.map((g) => ({ id: g[0], title: g[1], body: g[2], examples: g[3] })),
  speaking: D.speak.map((s, i) => ({ id: `speak-${i}`, title: s[0], task: s[1], script: s[2] })),
  labels: { parts: partNames, topics: topicNames },
};

// Answers: v1 p3/p7 stored the answer as option 0 (UI shuffles); p5 answer is explicit.
let diffs = 0;
mkdirSync(outDir, { recursive: true });
for (const [name, value] of Object.entries(data)) {
  const file = join(outDir, `${name}.json`);
  const text = `${JSON.stringify(value, null, 2)}\n`;
  if (check) {
    if (!existsSync(file) || readFileSync(file, 'utf8') !== text) {
      console.log(`DIFF: ${name}.json`);
      diffs++;
    }
  } else {
    writeFileSync(file, text);
  }
}

const count = (k) => (Array.isArray(data[k]) ? data[k].length : Object.keys(data[k]).length);
console.table(Object.fromEntries(Object.keys(data).map((k) => [k, count(k)])));
if (check) {
  console.log(diffs ? `${diffs} file(s) differ from app/index.html` : 'content matches app/index.html');
  process.exit(diffs ? 1 : 0);
}
