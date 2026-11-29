import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { KeyValueStorage } from '../storage/types';

export type LtClient = SupabaseClient;

/**
 * Creates the one Supabase client. `key` is the publishable (anon) key: it is public by design.
 * Never pass a service-role key here.
 */
export const createSupabase = (url: string, key: string, storage: KeyValueStorage): LtClient => {
  if (!url || !key) throw new Error('Missing Supabase URL or publishable key');
  if (/^sb_secret_|service_role/.test(key)) throw new Error('Refusing to use a secret key in the client');
  return createClient(url, key, {
    auth: { storage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  });
};
