import { z } from 'zod';
import type {
  ContentBundle, DayItem, DictationItem, GrammarItem, P2Item, P3Item, P5Item, P7Item,
  SpeakingItem, SubQuestion, VocabItem,
} from '@lt90/core';

/** Trimmed, non-empty text with a length cap. */
const text = (max: number) =>
  z.string().min(1).max(max).refine((s) => s === s.trim(), 'must be trimmed');
const options = (n: number) => z.array(text(120)).length(n);
const answer = (n: number) => z.number().int().min(0).max(n - 1);

const SubQuestionSchema = z.object({
  id: z.string().regex(/^p[37]-\d+-\d+$/),
  stem: text(300),
  options: options(4),
  answer: answer(4),
  explanation: text(400),
});

export const DaySchema = z.object({
  n: z.number().int().min(1).max(90),
  week: z.number().int().min(1).max(13),
  phase: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  grammar: text(300),
  listening: z.string().max(300),
  reading: z.string().max(300),
  speaking: z.string().max(300),
  sunday: z.boolean(),
});
export const P5Schema = z.object({
  id: z.string().regex(/^p5-\d+$/),
  topic: text(40),
  stem: text(300),
  options: options(4),
  answer: answer(4),
  explanation: text(400),
});
export const P2Schema = z.object({
  id: z.string().regex(/^p2-\d+$/),
  prompt: text(300),
  options: options(3),
  answer: answer(3),
  explanation: text(400),
});
export const P3Schema = z.object({
  id: z.string().regex(/^p3-\d+$/),
  lines: z.array(text(300)).min(2),
  questions: z.array(SubQuestionSchema).min(1),
});
export const P7Schema = z.object({
  id: z.string().regex(/^p7-\d+$/),
  title: text(120),
  text: text(3000),
  questions: z.array(SubQuestionSchema).min(1),
});
export const DictationSchema = z.object({
  id: z.string().regex(/^dict-\d+$/),
  level: text(10),
  text: text(200),
  vi: text(300),
});
export const VocabSchema = z.object({
  id: z.string().regex(/^v-[a-z0-9-]+$/),
  word: text(60),
  pos: text(40),
  meaningVi: text(120),
  exampleEn: text(300),
});
export const GrammarSchema = z.object({
  id: text(40),
  title: text(120),
  body: text(1200),
  examples: z.array(text(300)).min(1),
});
export const SpeakingSchema = z.object({
  id: z.string().regex(/^speak-\d+$/),
  title: text(120),
  task: text(400),
  script: z.array(text(300)).min(1),
});
export const LabelsSchema = z.object({
  parts: z.record(z.string(), text(80)),
  topics: z.record(z.string(), text(80)),
});

export const BundleSchema = z.object({
  days: z.array(DaySchema),
  p2: z.array(P2Schema),
  p3: z.array(P3Schema),
  p5: z.array(P5Schema),
  p7: z.array(P7Schema),
  dictation: z.array(DictationSchema),
  vocab: z.array(VocabSchema),
  grammar: z.array(GrammarSchema),
  speaking: z.array(SpeakingSchema),
  labels: LabelsSchema,
});

// Compile-time check that the zod schemas match the types in @lt90/core.
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Assert<T extends true> = T;
export type _SchemaChecks = [
  Assert<Equal<z.infer<typeof DaySchema>, DayItem>>,
  Assert<Equal<z.infer<typeof P5Schema>, P5Item>>,
  Assert<Equal<z.infer<typeof P2Schema>, P2Item>>,
  Assert<Equal<z.infer<typeof P3Schema>, P3Item>>,
  Assert<Equal<z.infer<typeof P7Schema>, P7Item>>,
  Assert<Equal<z.infer<typeof DictationSchema>, DictationItem>>,
  Assert<Equal<z.infer<typeof VocabSchema>, VocabItem>>,
  Assert<Equal<z.infer<typeof GrammarSchema>, GrammarItem>>,
  Assert<Equal<z.infer<typeof SpeakingSchema>, SpeakingItem>>,
  Assert<Equal<z.infer<typeof SubQuestionSchema>, SubQuestion>>,
];
export type ParsedContent = z.infer<typeof BundleSchema>;
export type _BundleCheck = Assert<Equal<Omit<ParsedContent, 'labels'>, ContentBundle>>;
