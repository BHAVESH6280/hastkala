import React from "react";
import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Category } from "@/types/database";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminCategoriesClient } from "@/components/admin/AdminCategoriesClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Category Management | Admin",
};

export default async function AdminCategoriesPage() {
  await requireAdminUser();
  const supabase = await createServerSupabaseClient();

  let categories: Category[] = [];
  if (supabase) {
    const { data } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true });
    categories = (data as Category[]) ?? [];
  }

  return (
    <div className="bg-cream min-h-[80vh]">
      <AdminNav />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="font-serif text-3xl font-bold text-earthy mb-6">
          Craft Category Management
        </h1>
        <AdminCategoriesClient initialCategories={categories} />
      </div>
    </div>
  );
}
