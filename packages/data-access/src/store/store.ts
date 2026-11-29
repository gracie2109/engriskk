import { toYmd, type UserState } from '@lt90/core';
import type { Action, Ctx } from './actions';
import { reducer } from './reducer';

export type Clock = { now: () => Date; newId: () => string };
export type Store = {
  getState: () => UserState;
  subscribe: (fn: () => void) => () => void;
  dispatch: (a: Action) => void;
  /** Today's date in device time; the only place that reads the clock for study days. */
  today: () => ReturnType<typeof toYmd>;
};

export const systemClock: Clock = {
  now: () => new Date(),
  newId: () => globalThis.crypto.randomUUID(),
};

export const createStore = (initial: UserState, clock: Clock = systemClock): Store => {
  let state = initial;
  const listeners = new Set<() => void>();
  const ctx = (): Ctx => {
    const d = clock.now();
    return { today: toYmd(d), nowIso: d.toISOString(), newId: clock.newId };
  };
  return {
    getState: () => state,
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    dispatch: (a) => {
      const next = reducer(state, a, ctx());
      if (next === state) return;
      state = next;
      listeners.forEach((fn) => fn());
    },
    today: () => toYmd(clock.now()),
  };
};
