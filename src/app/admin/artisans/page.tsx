import React from "react";
import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ArtisanProfile } from "@/types/database";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminArtisansClient } from "@/components/admin/AdminArtisansClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Artisan Approvals | Admin",
};

export default async function AdminArtisansPage() {
  await requireAdminUser();
  const supabase = await createServerSupabaseClient();

  let artisans: ArtisanProfile[] = [];
  let loadError: string | null = null;

  if (supabase) {
    const { data, error } = await supabase
      .from("artisan_profiles")
      .select(
        `*, profile:profiles!artisan_profiles_user_id_fkey (full_name, email, avatar_url)`
      )
      .order("created_at", { ascending: false });

    if (error) {
      loadError = error.message;
    } else {
      artisans = (data as unknown as ArtisanProfile[]) ?? [];
    }
  }

  return (
    <div className="bg-cream min-h-[80vh]">
      <AdminNav />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="font-serif text-3xl font-bold text-earthy mb-6">
          Artisan Onboarding &amp; Verification
        </h1>
        {loadError && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900"
          >
            Could not load artisan applications: {loadError}
          </div>
        )}
        <AdminArtisansClient initialArtisans={artisans} />
      </div>
    </div>
  );
}
