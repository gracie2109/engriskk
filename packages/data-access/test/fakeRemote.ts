import type { Remote, Row, Table } from '../src';
import { CONFLICT } from '../src/sync/types';

/** In-memory stand-in for the server: upsert by primary key, server_updated_at from a counter. */
export const createFakeRemote = () => {
  const tables = new Map<Table, Map<string, Row>>();
  let tick = 0;
  const state = { user: null as string | null, offline: false, rejectIf: null as null | ((t: Table, r: Row) => boolean), calls: 0 };
  const stamp = () => new Date(Date.UTC(2026, 0, 1, 0, 0, ++tick)).toISOString();
  const keyOf = (t: Table, r: Row) => CONFLICT[t].split(',').map((c) => String(r[c])).join('|');
  const remote: Remote = {
    upsert: async (table, rows, { ignoreDuplicates }) => {
      state.calls++;
      if (state.offline) return { ok: false, error: { kind: 'network', message: 'offline' } };
      if (state.rejectIf && rows.some((r) => state.rejectIf?.(table, r))) return { ok: false, error: { kind: 'rejected', message: 'check' } };
      const t = tables.get(table) ?? new Map<string, Row>();
      for (const r of rows) {
        const k = keyOf(table, r);
        if (ignoreDuplicates && t.has(k)) continue;
        const old = t.get(k);
        const merged = { ...r, server_updated_at: stamp() } as Row;
        // Same rules as migration 4: values that may only move one way.
        if (old && table === 'wrong_items') merged.wrong_count = Math.max(Number(r.wrong_count), Number(old.wrong_count));
        if (old && table === 'dictation') merged.best_acc = Math.max(Number(r.best_acc), Number(old.best_acc));
        t.set(k, merged);
      }
      tables.set(table, t);
      return { ok: true, value: undefined };
    },
    pull: async (table, since) => {
      if (state.offline) return { ok: false, error: { kind: 'network', message: 'offline' } };
      const col = table === 'attempts' || table === 'mock_results' ? 'created_at' : 'server_updated_at';
      const rows = [...(tables.get(table)?.values() ?? [])]
        .filter((r) => !state.user || (r.user_id ?? r.id) === state.user)
        .filter((r) => !since || String(r[col] ?? r.server_updated_at) > since)
        .sort((a, b) => String(a.server_updated_at) .localeCompare(String(b.server_updated_at)));
      return { ok: true, value: rows.map((r) => ({ ...r, created_at: r.created_at ?? r.server_updated_at })) };
    },
    deleteAll: async (table) => {
      tables.delete(table);
      return { ok: true, value: undefined };
    },
  };
  return { remote, state, rows: (t: Table) => [...(tables.get(t)?.values() ?? [])] };
};
