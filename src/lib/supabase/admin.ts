import { createClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./env";

/**
 * Server-only Supabase client using SUPABASE_SERVICE_ROLE_KEY.
 * Never import or invoke in client components. Used strictly for privileged
 * server-side operations such as payment webhook reconciliation.
 */
export function createServiceRoleClient() {
  if (typeof window !== "undefined") {
    throw new Error("Service role client must never run in the browser.");
  }
  const { url } = getSupabaseEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!url || !serviceKey || serviceKey.includes("your-supabase-service-role-key")) {
    return null;
  }
  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
