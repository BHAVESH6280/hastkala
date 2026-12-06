import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./env";

/**
 * Cookie-less public Supabase client for read-only storefront queries.
 * Safe to call inside `unstable_cache` and ISR/static routes without
 * triggering dynamic `cookies()` bailout.
 */
export function createPublicSupabaseClient() {
  const { url, anonKey } = getSupabaseEnv();
  if (!url || !anonKey) {
    return null;
  }

  return createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
