import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireApprovedArtisan } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getActiveCategories } from "@/lib/queries/storefront";
import type { Product } from "@/types/database";
import { SellerNav } from "@/components/seller/SellerNav";
import { ProductFormClient } from "@/components/seller/ProductFormClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit Product | Seller Studio",
};

export default async function EditSellerProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireApprovedArtisan();
  const supabase = await createServerSupabaseClient();
  if (!supabase) notFound();

  const [prodRes, categories] = await Promise.all([
    supabase
      .from("products")
      .select("*")
      .eq("id", id)
      .eq("artisan_id", ctx.artisanProfile.id)
      .maybeSingle(),
    getActiveCategories(),
  ]);

  const product = prodRes.data as Product | null;
  if (!product) notFound();

  return (
    <div className="bg-cream min-h-[80vh]">
      <SellerNav studioName={ctx.artisanProfile.studio_name} />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="font-serif text-3xl font-bold text-earthy mb-6">
          Edit: {product.title}
        </h1>
        <ProductFormClient
          userId={ctx.user.id}
          artisanId={ctx.artisanProfile.id}
          categories={categories}
          existingProduct={product}
        />
      </div>
    </div>
  );
}
