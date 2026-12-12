import React from "react";
import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Category, Product } from "@/types/database";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminProductsClient } from "@/components/admin/AdminProductsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Product Administration & Inventory | Admin",
};

export default async function AdminProductsPage() {
  const { user } = await requireAdminUser();
  const supabase = await createServerSupabaseClient();

  let products: Product[] = [];
  let categories: Category[] = [];

  if (supabase) {
    const [prodRes, catRes] = await Promise.all([
      supabase
        .from("products")
        .select(
          `
          *,
          category:categories (id, name, slug),
          artisan:artisan_profiles (id, studio_name, slug)
        `
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("categories")
        .select("*")
        .order("sort_order", { ascending: true }),
    ]);

    products = (prodRes.data as unknown as Product[]) ?? [];
    categories = (catRes.data as Category[]) ?? [];
  }

  return (
    <div className="bg-cream min-h-[80vh]">
      <AdminNav />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-6">
          <h1 className="font-serif text-3xl font-bold text-earthy">
            Product Administration, Inventory &amp; Curation
          </h1>
          <p className="mt-1 text-sm text-clay">
            Search, filter, edit pricing &amp; stock, upload product images,
            toggle listing visibility, and identify demonstration catalog items.
          </p>
        </div>

        <AdminProductsClient
          initialProducts={products}
          categories={categories}
          adminUserId={user.id}
        />
      </div>
    </div>
  );
}
