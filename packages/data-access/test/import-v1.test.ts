import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { initialState } from '../src';
import { hasChanges, parseV1, planImport, stableUuid } from '../src/migrate/v1';

const sample = readFileSync(join(import.meta.dirname, 'fixtures/v1-backup.json'), 'utf8');
const load = () => {
  const r = parseV1(sample);
  if (!r.ok) throw new Error(r.message);
  return r.data;
};

describe('v1 import', () => {
  it('rejects text that is not a v1 backup', () => {
    expect(parseV1('not json').ok).toBe(false);
    expect(parseV1('{"v":2}').ok).toBe(false);
    expect(parseV1('[1]').ok).toBe(false);
  });

  it('dry run counts what would be added and skips invalid items', () => {
    const plan = planImport(initialState(), load());
    expect(plan.counts).toEqual({ tasks: 3, wrong: 2, attempts: 3, mocks: 1, cards: 1, words: 1, dictation: 2, speaking: 1, activityDays: 2 });
    expect(plan.skipped).toBe(3); // bad done key, bad question id, bad attempt date
    expect(plan.profileSet).toBe(true);
  });

  it('maps fields into the v2 state', () => {
    const s = planImport(initialState(), load()).next;
    expect(s.profile).toMatchObject({ name: 'Linh', dailyMinutes: 180, start: '2026-11-23' });
    expect(s.xp).toBe(245 + 0);
    expect(s.act['2026-11-23']).toBe(5);
    expect(s.done['2026-11-24:gram']).toBe(true);
    expect(s.wrong['p5-3']).toMatchObject({ step: 1, n: 2, due: '2026-11-27' });
    expect(s.dict['dict-3']?.acc).toBe(100);
    expect(s.speak['speak-0']?.rating).toBe(2);
    expect(s.srs.deadline?.ivl).toBe(3);
    expect(s.words[0]).toMatchObject({ word: 'invoice', source: 'import-v1' });
    expect(s.mocks[0]).toMatchObject({ mode: 'quick', lo: 475, byPart: { p5: [5, 8], p2: [2, 4] } });
    expect(s.theme).toBe('dark');
  });

  it('importing twice adds nothing the second time', () => {
    const once = planImport(initialState(), load()).next;
    const again = planImport(once, load());
    expect(hasChanges(again)).toBe(false);
    expect(again.next.attempts).toHaveLength(once.attempts.length);
    expect(again.next.xp).toBe(once.xp);
    expect(again.next.mocks).toHaveLength(1);
  });

  it('keeps existing local data over imported data and does not touch the input state', () => {
    const cur = initialState();
    cur.profile = { name: 'Mình', level: '300-400', target: 650, dailyMinutes: 60, start: '2026-12-01' as never };
    cur.wrong['p5-3'] = { step: 4, due: '2026-12-05' as never, n: 9, updatedAt: '2026-12-01T00:00:00.000Z' };
    cur.dict['dict-0'] = { acc: 95, day: '2026-12-01' as never };
    const snapshot = JSON.stringify(cur);
    const plan = planImport(cur, load());
    expect(JSON.stringify(cur)).toBe(snapshot);
    expect(plan.next.profile?.name).toBe('Mình');
    expect(plan.next.wrong['p5-3']?.step).toBe(4);
    expect(plan.next.dict['dict-0']?.acc).toBe(95);
    expect(plan.profileSet).toBe(false);
  });

  it('makes stable uuids', () => {
    expect(stableUuid('a')).toBe(stableUuid('a'));
    expect(stableUuid('a')).not.toBe(stableUuid('b'));
    expect(stableUuid('a')).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
