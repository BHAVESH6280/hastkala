import React from "react";
import type { Metadata } from "next";
import { requireApprovedArtisan } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Product } from "@/types/database";
import { SellerNav } from "@/components/seller/SellerNav";
import { SellerProductsClient } from "@/components/seller/SellerProductsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Seller Products",
  description: "Manage your handcrafted product listings, stock, and images.",
};

export default async function SellerProductsPage() {
  const ctx = await requireApprovedArtisan();
  const supabase = await createServerSupabaseClient();

  let products: Product[] = [];
  if (supabase) {
    const { data } = await supabase
      .from("products")
      .select(`*, category:categories (id, name, name_hi, slug)`)
      .eq("artisan_id", ctx.artisanProfile.id)
      .order("created_at", { ascending: false });
    products = (data as unknown as Product[]) ?? [];
  }

  return (
    <div className="bg-cream min-h-[80vh]">
      <SellerNav studioName={ctx.artisanProfile.studio_name} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="font-serif text-3xl font-bold text-earthy mb-6">
          Your Craft Catalogue
        </h1>
        <SellerProductsClient initialProducts={products} />
      </div>
    </div>
  );
}
