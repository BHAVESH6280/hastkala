import React from "react";
import { redirect } from "next/navigation";
import {
  getActiveCategories,
  getApprovedArtisans,
  getPublishedProducts,
} from "@/lib/queries/storefront";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { HomeClient } from "@/components/storefront/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;

  // Fallback: if Supabase redirected auth confirmation/error parameters to Site URL (/),
  // forward them cleanly to /auth/callback so verification never silently drops.
  if (
    typeof sp.code === "string" ||
    typeof sp.token_hash === "string" ||
    typeof sp.error_code === "string" ||
    typeof sp.error_description === "string"
  ) {
    const forward = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) {
      if (typeof v === "string") forward.set(k, v);
    }
    redirect(`/auth/callback?${forward.toString()}`);
  }

  const supabaseReady = isSupabaseConfigured();

  const [categories, featuredRes, latestRes, dealsRes, ratingRes, artisans] =
    await Promise.all([
      getActiveCategories(),
      getPublishedProducts({ featuredOnly: true, pageSize: 8 }),
      getPublishedProducts({ pageSize: 8 }),
      getPublishedProducts({ dealsOnly: true, pageSize: 4 }),
      getPublishedProducts({ sort: "rating", pageSize: 4 }),
      getApprovedArtisans(),
    ]);

  const featuredProducts =
    featuredRes.products.length > 0 ? featuredRes.products : latestRes.products;

  return (
    <HomeClient
      categories={categories}
      featuredProducts={featuredProducts}
      dealProducts={dealsRes.products}
      topRatedProducts={ratingRes.products}
      artisans={artisans}
      supabaseReady={supabaseReady}
    />
  );
}
