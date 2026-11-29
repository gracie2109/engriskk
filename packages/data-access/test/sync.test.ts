import type { Question } from '@lt90/core';
import { describe, expect, it } from 'vitest';
import { createStore, createSyncEngine, initialState, type KeyValueStorage } from '../src';
import { createFakeRemote } from './fakeRemote';

const mem = (): KeyValueStorage => {
  const m = new Map<string, string>();
  return { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };
};
const q = (id: string): Question => ({ id, part: 'p5', topic: 'tobe', stem: 's', options: ['a', 'b'], answer: 0, explanation: 'e' });
const USER = '00000000-0000-4000-8000-0000000000aa';

type Remote = ReturnType<typeof createFakeRemote>;
const device = async (name: string, fake: Remote, clock: { at: string }) => {
  let n = 0;
  const store = createStore(initialState(), { now: () => new Date(clock.at), newId: () => `${name}-id${++n}` });
  const engine = createSyncEngine({ store, remote: fake.remote, storage: mem(), newId: () => `dev-${name}` });
  await engine.start();
  return { store, engine, name };
};
const profile = { name: 'An', level: '250-300', target: 500, dailyMinutes: 180, start: '2026-01-01' as never };

describe('sync', () => {
  it('uploads guest data on sign-in and a second device receives it', async () => {
    const fake = createFakeRemote();
    const clock = { at: '2026-01-10T10:00:00Z' };
    const a = await device('a', fake, clock);
    a.store.dispatch({ type: 'profile/set', profile });
    a.store.dispatch({ type: 'task/toggle', key: 'vocab' });
    a.store.dispatch({ type: 'quiz/answer', question: q('p5-1'), ok: false });
    expect((await a.engine.signIn(USER)).status).toBe('ok');

    const b = await device('b', fake, clock);
    expect((await b.engine.signIn(USER)).report?.pulled).toBeGreaterThan(0);
    const s = b.store.getState();
    expect(s.profile?.name).toBe('An');
    expect(s.done['2026-01-10:vocab']).toBe(true);
    expect(s.wrong['p5-1']?.due).toBe('2026-01-11');
    expect(s.attempts).toHaveLength(1);
    expect(s.xp).toBe(15);
  });

  it('does not echo pulled data back to the server', async () => {
    const fake = createFakeRemote();
    const clock = { at: '2026-01-10T10:00:00Z' };
    const a = await device('a', fake, clock);
    a.store.dispatch({ type: 'task/toggle', key: 'vocab' });
    await a.engine.signIn(USER);
    const b = await device('b', fake, clock);
    await b.engine.signIn(USER);
    expect(b.engine.pending()).toBe(0);
  });

  it('sums activity from two devices and never double counts on repeat syncs', async () => {
    const fake = createFakeRemote();
    const clock = { at: '2026-01-10T10:00:00Z' };
    const a = await device('a', fake, clock);
    const b = await device('b', fake, clock);
    await a.engine.signIn(USER);
    await b.engine.signIn(USER);
    a.store.dispatch({ type: 'quiz/finish', correct: 3 });
    b.store.dispatch({ type: 'quiz/finish', correct: 2 });
    await a.engine.syncNow();
    await b.engine.syncNow();
    await a.engine.syncNow();
    await a.engine.syncNow();
    expect(a.store.getState().xp).toBe(50);
    expect(b.store.getState().xp).toBe(50);
    expect(a.store.getState().act['2026-01-10']).toBe(2);
  });

  it('keeps changes while offline and sends them when back online', async () => {
    const fake = createFakeRemote();
    const clock = { at: '2026-01-10T10:00:00Z' };
    const a = await device('a', fake, clock);
    await a.engine.signIn(USER);
    fake.state.offline = true;
    a.store.dispatch({ type: 'task/toggle', key: 'listen' });
    expect((await a.engine.syncNow()).status).toBe('offline');
    expect(a.engine.pending()).toBeGreaterThan(0);
    fake.state.offline = false;
    expect((await a.engine.syncNow()).status).toBe('ok');
    expect(a.engine.pending()).toBe(0);
    expect(fake.rows('daily_tasks')).toHaveLength(1);
  });

  it('drops only the rejected row, not the whole batch', async () => {
    const fake = createFakeRemote();
    const clock = { at: '2026-01-10T10:00:00Z' };
    const a = await device('a', fake, clock);
    await a.engine.signIn(USER);
    fake.state.rejectIf = (t, r) => t === 'wrong_items' && r.qid === 'p5-2';
    const seen: number[] = [];
    a.engine.onRejected((n) => seen.push(n));
    for (const id of ['p5-1', 'p5-2', 'p5-3']) a.store.dispatch({ type: 'quiz/answer', question: q(id), ok: false });
    const r = await a.engine.syncNow();
    expect(r.failed).toBe(1);
    expect(fake.rows('wrong_items').map((x) => x.qid).sort()).toEqual(['p5-1', 'p5-3']);
    expect(seen).toEqual([1]);
    expect(a.engine.pending()).toBe(0);
  });

  it('resolves conflicts: newer edit wins, wrong_count takes the max, dictation takes the best score', async () => {
    const fake = createFakeRemote();
    const clock = { at: '2026-01-10T10:00:00Z' };
    const a = await device('a', fake, clock);
    const b = await device('b', fake, clock);
    await a.engine.signIn(USER);
    await b.engine.signIn(USER);

    a.store.dispatch({ type: 'quiz/answer', question: q('p5-1'), ok: false });
    a.store.dispatch({ type: 'dict/score', itemId: 'dict-0', acc: 90 });
    await a.engine.syncNow();
    await b.engine.syncNow();

    clock.at = '2026-01-11T10:00:00Z';
    a.store.dispatch({ type: 'quiz/answer', question: q('p5-1'), ok: false }); // n = 2 at 01-11
    clock.at = '2026-01-12T10:00:00Z';
    b.store.dispatch({ type: 'review/answer', question: q('p5-1'), ok: true }); // newer: step 1
    b.store.dispatch({ type: 'dict/score', itemId: 'dict-0', acc: 50 });
    await a.engine.syncNow();
    await b.engine.syncNow();
    await a.engine.syncNow();

    for (const d of [a, b]) {
      expect(d.store.getState().wrong['p5-1']).toMatchObject({ step: 1, n: 2 });
      expect(d.store.getState().dict['dict-0']?.acc).toBe(90);
    }
  });

  it('syncs un-ticking a task', async () => {
    const fake = createFakeRemote();
    const clock = { at: '2026-01-10T10:00:00Z' };
    const a = await device('a', fake, clock);
    const b = await device('b', fake, clock);
    await a.engine.signIn(USER);
    await b.engine.signIn(USER);
    a.store.dispatch({ type: 'task/toggle', key: 'vocab' });
    await a.engine.syncNow();
    await b.engine.syncNow();
    expect(b.store.getState().done['2026-01-10:vocab']).toBe(true);
    clock.at = '2026-01-10T11:00:00Z';
    b.store.dispatch({ type: 'task/toggle', key: 'vocab' });
    await b.engine.syncNow();
    await a.engine.syncNow();
    expect(a.store.getState().done['2026-01-10:vocab']).toBeUndefined();
  });

  it('signing in twice does not duplicate attempts or mocks', async () => {
    const fake = createFakeRemote();
    const clock = { at: '2026-01-10T10:00:00Z' };
    const a = await device('a', fake, clock);
    a.store.dispatch({ type: 'quiz/answer', question: q('p5-1'), ok: true });
    a.store.dispatch({ type: 'mock/finish', result: { mode: 'quick', n: 20, ok: 12, lo: 500, hi: 580, byPart: {}, durationSec: 60 } });
    await a.engine.signIn(USER);
    await a.engine.signIn(USER);
    const b = await device('b', fake, clock);
    await b.engine.signIn(USER);
    await b.engine.syncNow();
    expect(fake.rows('attempts')).toHaveLength(1);
    expect(b.store.getState().attempts).toHaveLength(1);
    expect(b.store.getState().mocks).toHaveLength(1);
  });

  it('asks before switching to a different account, then starts clean', async () => {
    const fake = createFakeRemote();
    const clock = { at: '2026-01-10T10:00:00Z' };
    const a = await device('a', fake, clock);
    a.store.dispatch({ type: 'profile/set', profile });
    await a.engine.signIn(USER);
    expect((await a.engine.signIn('other-user')).status).toBe('needs-confirm');
    expect(a.store.getState().profile?.name).toBe('An');
    fake.state.user = 'other-user'; // row level security: the other account sees none of these rows
    const r = await a.engine.signIn('other-user', 'discard-local');
    expect(r.status).toBe('ok');
    expect(a.store.getState().profile).toBeNull();
  });

  it('knows whether the server has data, and can wipe it', async () => {
    const fake = createFakeRemote();
    const clock = { at: '2026-01-10T10:00:00Z' };
    const a = await device('a', fake, clock);
    expect(await a.engine.serverHasData()).toBe(false);
    a.store.dispatch({ type: 'profile/set', profile });
    await a.engine.signIn(USER);
    expect(await a.engine.serverHasData()).toBe(true);
    expect(await a.engine.resetRemote()).toBe(true);
    expect(await a.engine.serverHasData()).toBe(false);
  });

  it('does nothing while signed out', async () => {
    const fake = createFakeRemote();
    const a = await device('a', fake, { at: '2026-01-10T10:00:00Z' });
    a.store.dispatch({ type: 'task/toggle', key: 'vocab' });
    expect((await a.engine.syncNow()).status).toBe('skipped');
    expect(fake.state.calls).toBe(0);
  });
});
