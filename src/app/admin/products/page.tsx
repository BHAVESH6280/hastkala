import React from "react";
import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Product } from "@/types/database";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminProductsClient } from "@/components/admin/AdminProductsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Product Moderation | Admin",
};

export default async function AdminProductsPage() {
  await requireAdminUser();
  const supabase = await createServerSupabaseClient();

  let products: Product[] = [];
  if (supabase) {
    const { data } = await supabase
      .from("products")
      .select(
        `
        *,
        category:categories (id, name, slug),
        artisan:artisan_profiles (id, studio_name, slug)
      `
      )
      .order("created_at", { ascending: false });
    products = (data as unknown as Product[]) ?? [];
  }

  return (
    <div className="bg-cream min-h-[80vh]">
      <AdminNav />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="font-serif text-3xl font-bold text-earthy mb-6">
          Product Moderation &amp; Stock Alerts
        </h1>
        <AdminProductsClient initialProducts={products} />
      </div>
    </div>
  );
}
