import { describe, expect, it } from 'vitest';
import { dictationScore, lcsDiff, normalizeWords } from './diff';

describe('dictation diff', () => {
  it('normalizes case and punctuation', () => {
    expect(normalizeWords("Hello,  World! It's 5")).toEqual(['hello', 'world', "it's", '5']);
  });
  it('scores identical text 100', () => {
    expect(dictationScore('I am here.', 'i AM here').acc).toBe(100);
  });
  it('handles empty input without dividing by zero', () => {
    expect(dictationScore('', 'abc').acc).toBe(0);
    expect(dictationScore('a b', '').acc).toBe(0);
  });
  it('flags missing and extra words', () => {
    const r = dictationScore('send the report today', 'send report now today');
    expect(r.tokens).toEqual([['ok', 'send'], ['miss', 'the'], ['ok', 'report'], ['no', 'now'], ['ok', 'today']]);
    expect(r.acc).toBe(75);
    expect(r.missed).toEqual(['the']);
  });
  it('ignores short missed words', () => {
    expect(dictationScore('go to it', 'go').missed).toEqual([]);
    expect(lcsDiff([], ['a'])).toEqual([['no', 'a']]);
  });
});
