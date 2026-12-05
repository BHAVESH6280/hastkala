import React from "react";
import type { Metadata } from "next";
import { requireApprovedArtisan } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { OrderItem } from "@/types/database";
import { SellerNav } from "@/components/seller/SellerNav";
import { SellerOrdersClient } from "@/components/seller/SellerOrdersClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Seller Orders | Seller Studio",
};

export default async function SellerOrdersPage() {
  const ctx = await requireApprovedArtisan();
  const supabase = await createServerSupabaseClient();

  let items: OrderItem[] = [];
  if (supabase) {
    const { data } = await supabase
      .from("order_items")
      .select(
        `
        *,
        order:orders (
          id, order_number, customer_id, shipping_address,
          payment_method, payment_status, order_status, created_at
        )
      `
      )
      .eq("artisan_id", ctx.artisanProfile.id)
      .order("created_at", { ascending: false });
    items = (data as unknown as OrderItem[]) ?? [];
  }

  return (
    <div className="bg-cream min-h-[80vh]">
      <SellerNav studioName={ctx.artisanProfile.studio_name} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="font-serif text-3xl font-bold text-earthy mb-6">
          Studio Orders &amp; Fulfillment
        </h1>
        <SellerOrdersClient initialItems={items} />
      </div>
    </div>
  );
}
