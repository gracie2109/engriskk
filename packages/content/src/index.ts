import type { ContentBundle } from '@lt90/core';
import days from '../data/days.json';
import dictation from '../data/dictation.json';
import grammar from '../data/grammar.json';
import labels from '../data/labels.json';
import p2 from '../data/p2.json';
import p3 from '../data/p3.json';
import p5 from '../data/p5.json';
import p7 from '../data/p7.json';
import speaking from '../data/speaking.json';
import vocab from '../data/vocab.json';
import { BundleSchema, type ParsedContent } from './schema';

export { BundleSchema, type ParsedContent } from './schema';
export { validateContent, type Issue } from './validate';

export const rawContent: unknown = { days, p2, p3, p5, p7, dictation, vocab, grammar, speaking, labels };

/** Parsed and type-checked once at import. Throws if the JSON does not match the schema. */
const parsed: ParsedContent = BundleSchema.parse(rawContent);

export const labelsOf = parsed.labels;
export const content: ContentBundle = {
  days: parsed.days, p2: parsed.p2, p3: parsed.p3, p5: parsed.p5, p7: parsed.p7,
  dictation: parsed.dictation, vocab: parsed.vocab, grammar: parsed.grammar, speaking: parsed.speaking,
};
