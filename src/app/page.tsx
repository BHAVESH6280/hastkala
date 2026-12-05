import React from "react";
import {
  getActiveCategories,
  getApprovedArtisans,
  getPublishedProducts,
} from "@/lib/queries/storefront";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { HomeClient } from "@/components/storefront/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabaseReady = isSupabaseConfigured();

  const [categories, featuredRes, latestRes, artisans] = await Promise.all([
    getActiveCategories(),
    getPublishedProducts({ featuredOnly: true, pageSize: 6 }),
    getPublishedProducts({ pageSize: 6 }),
    getApprovedArtisans(),
  ]);

  const featuredProducts =
    featuredRes.products.length > 0 ? featuredRes.products : latestRes.products;

  return (
    <HomeClient
      categories={categories}
      featuredProducts={featuredProducts}
      artisans={artisans}
      supabaseReady={supabaseReady}
    />
  );
}
