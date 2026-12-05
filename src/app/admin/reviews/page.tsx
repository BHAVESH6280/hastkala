import React from "react";
import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ProductReview } from "@/types/database";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminReviewsClient } from "@/components/admin/AdminReviewsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reviews Moderation | Admin",
};

export default async function AdminReviewsPage() {
  await requireAdminUser();
  const supabase = await createServerSupabaseClient();

  let reviews: ProductReview[] = [];
  if (supabase) {
    const { data } = await supabase
      .from("product_reviews")
      .select(
        `
        *,
        profile:profiles (full_name, avatar_url),
        product:products (id, title, slug)
      `
      )
      .order("created_at", { ascending: false });
    reviews = (data as unknown as ProductReview[]) ?? [];
  }

  return (
    <div className="bg-cream min-h-[80vh]">
      <AdminNav />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="font-serif text-3xl font-bold text-earthy mb-6">
          Reviews Moderation
        </h1>
        <AdminReviewsClient initialReviews={reviews} />
      </div>
    </div>
  );
}
