import { PGlite } from '@electric-sql/pglite';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const MIGRATIONS = join(import.meta.dirname, '../../../supabase/migrations');

/** Minimal stand-in for Supabase's auth schema and roles so migrations run on plain Postgres (PGlite). */
const AUTH_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
`;

export const createDb = async (): Promise<PGlite> => {
  const db = new PGlite();
  await db.exec(AUTH_STUB);
  const files = readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql')).sort();
  for (const f of files) await db.exec(readFileSync(join(MIGRATIONS, f), 'utf8'));
  return db;
};

/** Runs `fn` as a signed-in user (or anon when userId is null). */
export const as = async <T>(db: PGlite, userId: string | null, fn: () => Promise<T>): Promise<T> => {
  await db.exec(`set role ${userId ? 'authenticated' : 'anon'}`);
  await db.exec(`select set_config('request.jwt.claim.sub', '${userId ?? ''}', false)`);
  try {
    return await fn();
  } finally {
    await db.exec('reset role');
  }
};
