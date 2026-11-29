import type { UserState } from '@lt90/core';
import type { KeyValueStorage } from '../storage/types';
import { initialState } from '../store/state';
import type { Store } from '../store/store';
import { loadMeta, saveMeta } from './meta';
import { mergeRows } from './merge';
import { Outbox } from './outbox';
import { pushOutbox } from './push';
import { allOps, deriveOps } from './rows';
import { ALL_TABLES, type PulledRows, type Remote, type SyncMeta, type Table } from './types';

export type SyncReport = { status: 'skipped' | 'ok' | 'offline'; sent: number; failed: number; pulled: number };
export type SignInResult = { status: 'ok' | 'needs-confirm'; report?: SyncReport };

type Deps = { store: Store; remote: Remote; storage: KeyValueStorage; newId: () => string };
const RETRY_MS = [5_000, 30_000, 120_000];
const IDLE_MS = 30_000;

const lastTime = (rows: { [k: string]: unknown }[], col: string): string | undefined => {
  const v = rows[rows.length - 1]?.[col];
  return typeof v === 'string' ? v : undefined;
};

export const createSyncEngine = ({ store, remote, storage, newId }: Deps) => {
  let meta: SyncMeta;
  let outbox = new Outbox();
  let prev: UserState = store.getState();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let retry = 0;
  let running: Promise<SyncReport> | null = null;
  let off: (() => void) | null = null;
  const failedListeners = new Set<(n: number) => void>();

  const persist = async () => {
    await outbox.save(storage);
    await saveMeta(storage, meta);
  };
  const schedule = (ms: number) => {
    if (!meta.ownerUserId) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), ms);
  };

  const onChange = () => {
    const next = store.getState();
    const ops = deriveOps(prev, next, meta.deviceId);
    prev = next;
    if (ops.length === 0) return;
    outbox.enqueue(ops);
    void persist();
    schedule(IDLE_MS);
  };

  const applyRemote = (rows: PulledRows) => {
    const merged = mergeRows(store.getState(), rows, meta.deviceId);
    prev = merged; // remote data must not echo back to the server
    store.dispatch({ type: 'state/replace', state: merged });
  };

  const pullAll = async (): Promise<{ ok: boolean; count: number }> => {
    const rows: PulledRows = {};
    const pulled = { ...meta.pulled };
    let count = 0;
    for (const table of ALL_TABLES) {
      const res = await remote.pull(table, meta.pulled[table] ?? null);
      if (!res.ok) return { ok: false, count };
      rows[table] = res.value;
      count += res.value.length;
      const t = lastTime(res.value, table === 'attempts' || table === 'mock_results' ? 'created_at' : 'server_updated_at');
      if (t) pulled[table] = t;
    }
    applyRemote(rows);
    meta = { ...meta, pulled };
    return { ok: true, count };
  };

  const run = async (): Promise<SyncReport> => {
    const userId = meta.ownerUserId;
    if (!userId) return { status: 'skipped', sent: 0, failed: 0, pulled: 0 };
    const push = await pushOutbox(remote, outbox, userId);
    if (push.failed > 0) failedListeners.forEach((fn) => fn(push.failed));
    if (push.offline) {
      await persist();
      schedule(RETRY_MS[Math.min(retry++, RETRY_MS.length - 1)] as number);
      return { status: 'offline', sent: push.sent, failed: push.failed, pulled: 0 };
    }
    const pull = await pullAll();
    await persist();
    if (!pull.ok) {
      schedule(RETRY_MS[Math.min(retry++, RETRY_MS.length - 1)] as number);
      return { status: 'offline', sent: push.sent, failed: push.failed, pulled: pull.count };
    }
    retry = 0;
    return { status: 'ok', sent: push.sent, failed: push.failed, pulled: pull.count };
  };

  const syncNow = (): Promise<SyncReport> => {
    running ??= run().finally(() => {
      running = null;
    });
    return running;
  };

  return {
    /** Loads meta and outbox, starts watching the store. */
    start: async () => {
      meta = await loadMeta(storage, newId);
      outbox = await Outbox.load(storage);
      prev = store.getState();
      off = store.subscribe(onChange);
      if (meta.ownerUserId) schedule(0);
    },
    stop: () => {
      off?.();
      if (timer) clearTimeout(timer);
    },
    syncNow,
    deviceId: () => meta.deviceId,
    ownerUserId: () => meta.ownerUserId,
    pending: () => outbox.size,
    onRejected: (fn: (n: number) => void) => {
      failedListeners.add(fn);
      return () => failedListeners.delete(fn);
    },

    /** True/false when known, null when the server could not be reached. */
    serverHasData: async (): Promise<boolean | null> => {
      const res = await remote.pull('profiles', null);
      return res.ok ? res.value.length > 0 : null;
    },

    /**
     * After a successful sign-in. Guest data is merged into the account (default).
     * `discard-local` drops this device's data first. A different account than the previous owner always needs confirmation.
     */
    signIn: async (userId: string, mode: 'merge' | 'discard-local' = 'merge'): Promise<SignInResult> => {
      const differentOwner = meta.ownerUserId !== null && meta.ownerUserId !== userId;
      if (differentOwner && mode !== 'discard-local') return { status: 'needs-confirm' };
      if (mode === 'discard-local' || differentOwner) {
        outbox.clear();
        meta = { ...meta, pulled: {} };
        const fresh = initialState();
        prev = fresh;
        store.dispatch({ type: 'state/replace', state: fresh });
      }
      const firstTime = meta.ownerUserId !== userId;
      meta = { ...meta, ownerUserId: userId };
      if (firstTime && mode === 'merge') outbox.enqueue(allOps(store.getState(), meta.deviceId));
      await persist();
      return { status: 'ok', report: await syncNow() };
    },

    /** Forget the account on this device. The caller decides whether to also clear local data. */
    signOut: async () => {
      if (timer) clearTimeout(timer);
      outbox.clear();
      meta = { ...meta, ownerUserId: null, pulled: {} };
      await persist();
    },

    /** "Delete all progress": wipes the server copy of the signed-in user. */
    resetRemote: async (): Promise<boolean> => {
      outbox.clear();
      for (const table of ALL_TABLES as readonly Table[]) {
        const res = await remote.deleteAll(table);
        if (!res.ok) return false;
      }
      meta = { ...meta, pulled: {} };
      await persist();
      return true;
    },
  };
};

export type SyncEngine = ReturnType<typeof createSyncEngine>;
