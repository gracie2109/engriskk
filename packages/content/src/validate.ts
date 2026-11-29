import type { ParsedContent } from './schema';

export type Issue = { level: 'error' | 'warning'; message: string };

const norm = (s: string) => s.trim().toLowerCase();
const hasViet = (s: string) => /[ăâđêôơưàáạảãèéẹẻẽìíịỉĩòóọỏõùúụủũỳýỵỷỹ]/i.test(s);
const countWords = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Cross-file rules (ids, references, shapes). Pure: no I/O. */
export const validateContent = (c: ParsedContent): Issue[] => {
  const issues: Issue[] = [];
  const err = (message: string) => issues.push({ level: 'error', message });
  const warn = (message: string) => issues.push({ level: 'warning', message });

  // Unique ids across everything.
  const seen = new Set<string>();
  const claim = (id: string) => {
    if (seen.has(id)) err(`Duplicate id: ${id}`);
    seen.add(id);
  };
  [...c.p2, ...c.p3, ...c.p5, ...c.p7, ...c.dictation, ...c.vocab, ...c.speaking].forEach((x) => claim(x.id));
  [...c.p3, ...c.p7].forEach((s) => s.questions.forEach((q) => claim(q.id)));

  // Question ids follow their parent; options must differ.
  const checkOptions = (id: string, opts: string[]) => {
    if (new Set(opts.map(norm)).size !== opts.length) err(`${id}: duplicate options`);
  };
  c.p5.forEach((q) => checkOptions(q.id, q.options));
  c.p2.forEach((q) => checkOptions(q.id, q.options));
  for (const set of [...c.p3, ...c.p7]) {
    set.questions.forEach((q, j) => {
      if (q.id !== `${set.id}-${j}`) err(`${q.id}: expected id ${set.id}-${j}`);
      checkOptions(q.id, q.options);
    });
  }

  // Days: exactly 90, consecutive.
  if (c.days.length !== 90) err(`days: expected 90 items, got ${c.days.length}`);
  c.days.forEach((d, i) => {
    if (d.n !== i + 1) err(`days[${i}]: n should be ${i + 1}, got ${d.n}`);
  });

  // Topics must exist in grammar and labels.
  const grammarIds = new Set(c.grammar.map((g) => g.id));
  for (const t of new Set(c.p5.map((q) => q.topic))) {
    if (!grammarIds.has(t)) err(`p5 topic "${t}" missing in grammar.json`);
    if (!(t in c.labels.topics)) err(`p5 topic "${t}" missing in labels.json`);
  }
  if (grammarIds.size !== c.grammar.length) err('grammar: duplicate ids');

  // Dictation: 3..30 words.
  for (const d of c.dictation) {
    const n = countWords(d.text);
    if (n < 3 || n > 30) err(`${d.id}: ${n} words (need 3-30)`);
  }

  // Vocab words unique (case-insensitive): SRS is keyed by word.
  const words = new Set<string>();
  for (const v of c.vocab) {
    if (words.has(norm(v.word))) err(`vocab: duplicate word "${v.word}"`);
    words.add(norm(v.word));
  }

  // Warnings.
  const noViet = (id: string, s: string) => {
    if (!hasViet(s)) warn(`${id}: explanation has no Vietnamese diacritics`);
  };
  c.p5.forEach((q) => noViet(q.id, q.explanation));
  c.p2.forEach((q) => noViet(q.id, q.explanation));
  for (const set of [...c.p3, ...c.p7]) set.questions.forEach((q) => noViet(q.id, q.explanation));
  for (const set of c.p3) {
    set.lines.forEach((l, i) => {
      if (!/^(Woman|Man|Speaker \w+):/.test(l)) warn(`${set.id}.lines[${i}]: no speaker prefix`);
    });
  }
  return issues;
};
