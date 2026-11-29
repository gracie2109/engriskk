import { describe, expect, it } from 'vitest';
import { parseSpeakerLine } from './speaker';

describe('parseSpeakerLine', () => {
  it('parses speakers and pitch', () => {
    expect(parseSpeakerLine('Woman: Hi')).toEqual({ speaker: 'woman', text: 'Hi', pitch: 1.25 });
    expect(parseSpeakerLine('Man: Hi')).toMatchObject({ speaker: 'man', pitch: 0.8 });
    expect(parseSpeakerLine('Speaker A: Hi')).toMatchObject({ speaker: 'other', pitch: 0.8 });
    expect(parseSpeakerLine('Plain')).toEqual({ speaker: null, text: 'Plain', pitch: 1 });
  });
});
