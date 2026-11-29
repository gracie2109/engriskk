import { createSupabase, type LtClient } from '@lt90/data-access';
import { appStorage } from './storage';

let client: LtClient | null | undefined;

/** The Supabase client, or null when the app has no EXPO_PUBLIC_SUPABASE_* values (guest-only mode). */
export const getSupabase = (): LtClient | null => {
  if (client !== undefined) return client;
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  client = url && key ? createSupabase(url, key, appStorage) : null;
  return client;
};
