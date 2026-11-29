import type { Question, Ymd } from '@lt90/core';
import { describe, expect, it, vi } from 'vitest';
import { autoSave, createStore, initialState, loadState, STATE_KEY, type KeyValueStorage } from '../src';

const q = (id = 'p5-0'): Question => ({ id, part: 'p5', topic: 'tobe', stem: 's', options: ['a', 'b'], answer: 0, explanation: 'e' });
const memory = (): KeyValueStorage & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: async (k) => data.get(k) ?? null, setItem: async (k, v) => void data.set(k, v), removeItem: async (k) => void data.delete(k) };
};
const mk = (iso = '2026-01-10T12:00:00') => {
  let n = 0;
  let now = new Date(iso);
  const store = createStore(initialState(), { now: () => now, newId: () => `id${++n}` });
  return { store, setNow: (d: string) => (now = new Date(d)) };
};
const D = (s: string) => s as Ymd;

describe('store', () => {
  it('ticks a task once for XP and un-ticking keeps the XP', () => {
    const { store } = mk();
    store.dispatch({ type: 'task/toggle', key: 'vocab' });
    expect(store.getState()).toMatchObject({ xp: 15, done: { '2026-01-10:vocab': true } });
    store.dispatch({ type: 'task/toggle', key: 'vocab' });
    expect(store.getState().xp).toBe(15);
    expect(store.getState().done).toEqual({});
    store.dispatch({ type: 'task/toggle', key: 'vocab' });
    expect(store.getState().xp).toBe(30);
  });

  it('records wrong answers, ignores right ones in practice, and trims attempts to 800', () => {
    const { store } = mk();
    store.dispatch({ type: 'quiz/answer', question: q(), ok: true });
    expect(store.getState().wrong).toEqual({});
    store.dispatch({ type: 'quiz/answer', question: q(), ok: false });
    expect(store.getState().wrong['p5-0']).toMatchObject({ step: 0, due: '2026-01-11', n: 1 });
    for (let i = 0; i < 850; i++) store.dispatch({ type: 'quiz/answer', question: q(), ok: true });
    expect(store.getState().attempts).toHaveLength(800);
  });

  it('reviews a wrong item along the ladder', () => {
    const { store, setNow } = mk();
    store.dispatch({ type: 'quiz/answer', question: q(), ok: false });
    setNow('2026-01-11T09:00:00');
    store.dispatch({ type: 'review/answer', question: q(), ok: true });
    expect(store.getState().wrong['p5-0']).toMatchObject({ step: 1, due: '2026-01-14' });
    store.dispatch({ type: 'review/answer', question: q('p5-9'), ok: true }); // not in wrong: only an attempt
    expect(store.getState().wrong['p5-9']).toBeUndefined();
  });

  it('awards quiz XP once at the end', () => {
    const { store } = mk();
    store.dispatch({ type: 'quiz/finish', correct: 7 });
    expect(store.getState()).toMatchObject({ xp: 70, act: { '2026-01-10': 1 } });
  });

  it('rates vocab cards and gives XP only when remembered', () => {
    const { store } = mk();
    store.dispatch({ type: 'vocab/rate', word: 'deadline', rating: 0 });
    expect(store.getState().xp).toBe(0);
    store.dispatch({ type: 'vocab/rate', word: 'deadline', rating: 2 });
    expect(store.getState().xp).toBe(5);
    expect(store.getState().srs.deadline?.born).toBe('2026-01-10');
  });

  it('scores dictation: XP on first try only, best score kept', () => {
    const { store } = mk();
    store.dispatch({ type: 'dict/score', itemId: 'dict-0', acc: 80 });
    expect(store.getState().xp).toBe(18);
    store.dispatch({ type: 'dict/score', itemId: 'dict-0', acc: 60 });
    expect(store.getState()).toMatchObject({ xp: 18, dict: { 'dict-0': { acc: 80 } } });
    store.dispatch({ type: 'dict/score', itemId: 'dict-0', acc: 95 });
    expect(store.getState().dict['dict-0']?.acc).toBe(95);
  });

  it('adds saved words without duplicates', () => {
    const { store } = mk();
    const w = { word: 'invoice', pos: '', meaningVi: 'hóa đơn', example: 'Send the invoice.' };
    store.dispatch({ type: 'words/add', word: w });
    store.dispatch({ type: 'words/add', word: { ...w, word: 'INVOICE' } });
    expect(store.getState().words).toHaveLength(1);
  });

  it('rates speaking, marks the task and records a mock', () => {
    const { store } = mk();
    store.dispatch({ type: 'speak/rate', promptId: 'speak-0', rating: 2 });
    expect(store.getState()).toMatchObject({ xp: 20, done: { '2026-01-10:speak': true } });
    store.dispatch({ type: 'mock/finish', result: { mode: 'quick', n: 20, ok: 10, lo: 435, hi: 515, byPart: {}, durationSec: 600 } });
    expect(store.getState().mocks[0]).toMatchObject({ day: D('2026-01-10'), n: 20 });
  });

  it('notifies subscribers only on change and supports reset', () => {
    const { store } = mk();
    const fn = vi.fn();
    const off = store.subscribe(fn);
    store.dispatch({ type: 'quiz/finish', correct: 0 });
    expect(fn).not.toHaveBeenCalled();
    store.dispatch({ type: 'settings/set', theme: 'dark' });
    expect(fn).toHaveBeenCalledTimes(1);
    off();
    store.dispatch({ type: 'reset' });
    expect(fn).toHaveBeenCalledTimes(1);
    expect(store.getState().theme).toBe('auto');
  });
});

describe('persistence', () => {
  it('saves after a delay and loads back', async () => {
    vi.useFakeTimers();
    const storage = memory();
    const { store } = mk();
    const stop = autoSave(store, storage, 300);
    store.dispatch({ type: 'settings/set', theme: 'dark' });
    expect(storage.data.has(STATE_KEY)).toBe(false);
    await vi.advanceTimersByTimeAsync(300);
    expect(storage.data.has(STATE_KEY)).toBe(true);
    vi.useRealTimers();
    await stop();
    expect((await loadState(storage)).theme).toBe('dark');
  });

  it('falls back to a fresh state for missing, corrupt or old data', async () => {
    const storage = memory();
    expect(await loadState(storage)).toEqual(initialState());
    storage.data.set(STATE_KEY, '{not json');
    expect(await loadState(storage)).toEqual(initialState());
    storage.data.set(STATE_KEY, JSON.stringify({ version: 1, xp: 5 }));
    expect((await loadState(storage)).xp).toBe(0);
  });
});
