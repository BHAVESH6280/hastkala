import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { FounderProfile } from "@/types/database";
import {
  DEFAULT_FOUNDER_PROFILE,
  mergeFounderDefaults,
} from "./founder-defaults";

export { DEFAULT_FOUNDER_PROFILE, mergeFounderDefaults };

export async function getFounderProfile(): Promise<FounderProfile> {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return DEFAULT_FOUNDER_PROFILE;

    const { data, error } = await supabase
      .from("founder_profiles")
      .select("*")
      .eq("id", "default")
      .maybeSingle();

    if (error || !data) {
      return DEFAULT_FOUNDER_PROFILE;
    }

    return mergeFounderDefaults(data as FounderProfile);
  } catch {
    return DEFAULT_FOUNDER_PROFILE;
  }
}
