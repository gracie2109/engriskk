import { buildQuestionBank } from '@lt90/core';
import { describe, expect, it } from 'vitest';
import { BundleSchema, content, rawContent, validateContent, type ParsedContent } from '../src/index';

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const fresh = (): ParsedContent => clone(BundleSchema.parse(rawContent));
const errors = (c: ParsedContent) => validateContent(c).filter((i) => i.level === 'error');

describe('bundled content', () => {
  it('has the expected counts', () => {
    expect(content.days).toHaveLength(90);
    expect([content.p5, content.p2, content.p3, content.p7].map((a) => a.length)).toEqual([40, 15, 4, 4]);
    expect(content.dictation).toHaveLength(40);
    expect(content.vocab).toHaveLength(100);
    expect(content.grammar).toHaveLength(17);
    expect(content.speaking).toHaveLength(6);
  });
  it('builds a 75-question bank with v1 ids', () => {
    const bank = buildQuestionBank(content);
    expect(Object.keys(bank)).toHaveLength(75);
    expect(bank['p3-3-1']).toBeDefined();
    expect(bank['p7-0-2']).toBeDefined();
  });
  it('has no validation errors', () => {
    expect(errors(fresh())).toEqual([]);
  });
});

describe('validator catches mistakes', () => {
  it('duplicate id', () => {
    const c = fresh();
    c.p5[1] = { ...c.p5[1]!, id: 'p5-0' };
    expect(errors(c).some((i) => i.message.includes('Duplicate id'))).toBe(true);
  });
  it('duplicate options', () => {
    const c = fresh();
    c.p5[0]!.options = ['a', 'A ', 'b', 'c'];
    expect(errors(c).some((i) => i.message.includes('duplicate options'))).toBe(true);
  });
  it('unknown topic', () => {
    const c = fresh();
    c.p5[0]!.topic = 'nope';
    expect(errors(c).length).toBeGreaterThan(0);
  });
  it('wrong day count and numbering', () => {
    const c = fresh();
    c.days.pop();
    expect(errors(c).some((i) => i.message.includes('expected 90'))).toBe(true);
  });
  it('dictation length', () => {
    const c = fresh();
    c.dictation[0]!.text = 'Hi';
    expect(errors(c).some((i) => i.message.includes('words'))).toBe(true);
  });
  it('duplicate vocab word', () => {
    const c = fresh();
    c.vocab[1] = { ...c.vocab[1]!, word: c.vocab[0]!.word.toUpperCase() };
    expect(errors(c).some((i) => i.message.includes('duplicate word'))).toBe(true);
  });
  it('schema rejects out-of-range answers and untrimmed text', () => {
    const raw = clone(rawContent) as { p5: { answer: number; stem: string }[] };
    raw.p5[0]!.answer = 7;
    expect(BundleSchema.safeParse(raw).success).toBe(false);
    const raw2 = clone(rawContent) as { p5: { stem: string }[] };
    raw2.p5[0]!.stem = ' x';
    expect(BundleSchema.safeParse(raw2).success).toBe(false);
  });
});
