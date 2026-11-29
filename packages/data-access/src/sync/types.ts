export type Row = Record<string, unknown>;

export const UPSERT_TABLES = [
  'profiles', 'settings', 'daily_tasks', 'activity', 'wrong_items',
  'vocab_srs', 'user_words', 'dictation', 'speaking_notes',
] as const;
export const INSERT_TABLES = ['attempts', 'mock_results'] as const;
export const ALL_TABLES = [...UPSERT_TABLES, ...INSERT_TABLES] as const;
export type Table = (typeof ALL_TABLES)[number];

/** Primary key columns used for `onConflict` (user_id is added by the remote). */
export const CONFLICT: Record<Table, string> = {
  profiles: 'id',
  settings: 'user_id',
  daily_tasks: 'user_id,day,task_key',
  activity: 'user_id,day,device_id',
  wrong_items: 'user_id,qid',
  vocab_srs: 'user_id,word',
  user_words: 'user_id,word',
  dictation: 'user_id,item_id',
  speaking_notes: 'user_id,prompt_id',
  attempts: 'id',
  mock_results: 'id',
};

export type OutboxOp = { table: Table; kind: 'upsert' | 'insert'; key: string; row: Row };

export type RemoteError = { kind: 'network' | 'rejected'; message: string };
export type RemoteResult<T = void> = { ok: true; value: T } | { ok: false; error: RemoteError };

/** The server as the sync engine sees it. Implemented over Supabase and by an in-memory fake in tests. */
export type Remote = {
  upsert: (table: Table, rows: Row[], opts: { onConflict: string; ignoreDuplicates: boolean }) => Promise<RemoteResult>;
  /** Rows changed after `since` (server clock), oldest first. */
  pull: (table: Table, since: string | null) => Promise<RemoteResult<Row[]>>;
  deleteAll: (table: Table) => Promise<RemoteResult>;
};

export type PulledRows = Partial<Record<Table, Row[]>>;

export type SyncMeta = {
  deviceId: string;
  ownerUserId: string | null;
  /** Last server_updated_at (or created_at) seen per table. */
  pulled: Partial<Record<Table, string>>;
};
