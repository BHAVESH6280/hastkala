import React from "react";
import type { Metadata } from "next";
import { requireApprovedArtisan } from "@/lib/auth/session";
import { getActiveCategories } from "@/lib/queries/storefront";
import { SellerNav } from "@/components/seller/SellerNav";
import { ProductFormClient } from "@/components/seller/ProductFormClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Add Product | Seller Studio",
};

export default async function NewSellerProductPage() {
  const ctx = await requireApprovedArtisan();
  const categories = await getActiveCategories();

  return (
    <div className="bg-cream min-h-[80vh]">
      <SellerNav studioName={ctx.artisanProfile.studio_name} />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="font-serif text-3xl font-bold text-earthy mb-6">
          Add New Handcrafted Product
        </h1>
        <ProductFormClient
          userId={ctx.user.id}
          artisanId={ctx.artisanProfile.id}
          categories={categories}
        />
      </div>
    </div>
  );
}
