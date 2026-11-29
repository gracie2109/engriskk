import type { UserState } from '@lt90/core';
import type { KeyValueStorage } from '../storage/types';
import { initialState } from './state';
import type { Store } from './store';

export const STATE_KEY = 'lt90:v2:state';

/** Reads saved state; falls back to a fresh state when missing, corrupt or from an unknown version. */
export const loadState = async (storage: KeyValueStorage): Promise<UserState> => {
  try {
    const raw = await storage.getItem(STATE_KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw) as Partial<UserState>;
    if (parsed.version !== 2) return initialState();
    return { ...initialState(), ...parsed } as UserState;
  } catch {
    return initialState();
  }
};

/** Saves 300 ms after the last change. Returns a function that flushes and stops. */
export const autoSave = (store: Store, storage: KeyValueStorage, delayMs = 300): (() => Promise<void>) => {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const write = () => storage.setItem(STATE_KEY, JSON.stringify(store.getState()));
  const unsub = store.subscribe(() => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      void write();
    }, delayMs);
  });
  return async () => {
    unsub();
    if (timer) clearTimeout(timer);
    timer = null;
    await write();
  };
};
