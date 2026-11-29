import type { LtClient } from '../supabase/client';
import type { Remote, RemoteError, RemoteResult, Row, Table } from './types';

const PAGE = 1000;
const timeCol = (t: Table) => (t === 'attempts' || t === 'mock_results' ? 'created_at' : 'server_updated_at');

const toError = (e: { message: string; code?: string; status?: number } | Error): RemoteError => {
  const status = 'status' in e ? e.status : undefined;
  const network = !status || status >= 500 || status === 429 || /fetch|network|timeout/i.test(e.message);
  return { kind: network ? 'network' : 'rejected', message: e.message };
};

/** Supabase-backed Remote. Row level security makes every query implicitly "mine". */
export const createSupabaseRemote = (client: LtClient): Remote => ({
  upsert: async (table, rows, { onConflict, ignoreDuplicates }): Promise<RemoteResult> => {
    try {
      const { error } = await client.from(table).upsert(rows, { onConflict, ignoreDuplicates });
      return error ? { ok: false, error: toError(error) } : { ok: true, value: undefined };
    } catch (e) {
      return { ok: false, error: toError(e as Error) };
    }
  },
  pull: async (table, since): Promise<RemoteResult<Row[]>> => {
    try {
      const col = timeCol(table);
      const out: Row[] = [];
      for (let from = 0; ; from += PAGE) {
        let q = client.from(table).select('*').order(col, { ascending: true }).range(from, from + PAGE - 1);
        if (since) q = q.gt(col, since);
        const { data, error } = await q;
        if (error) return { ok: false, error: toError(error) };
        out.push(...((data ?? []) as Row[]));
        if (!data || data.length < PAGE) break;
      }
      return { ok: true, value: out };
    } catch (e) {
      return { ok: false, error: toError(e as Error) };
    }
  },
  deleteAll: async (table): Promise<RemoteResult> => {
    try {
      // RLS limits this to the caller's rows; the filter is only needed because PostgREST requires one.
      const col = table === 'profiles' ? 'id' : 'user_id';
      const { error } = await client.from(table).delete().not(col, 'is', null);
      return error ? { ok: false, error: toError(error) } : { ok: true, value: undefined };
    } catch (e) {
      return { ok: false, error: toError(e as Error) };
    }
  },
});
