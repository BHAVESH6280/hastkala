import React from "react";
import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Order } from "@/types/database";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminOrdersClient } from "@/components/admin/AdminOrdersClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Management | Admin",
};

export default async function AdminOrdersPage() {
  await requireAdminUser();
  const supabase = await createServerSupabaseClient();

  let orders: Order[] = [];
  if (supabase) {
    const { data } = await supabase
      .from("orders")
      .select(`*, customer:profiles (full_name, email, phone)`)
      .order("created_at", { ascending: false });
    orders = (data as unknown as Order[]) ?? [];
  }

  return (
    <div className="bg-cream min-h-[80vh]">
      <AdminNav />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="font-serif text-3xl font-bold text-earthy mb-6">
          Platform Orders
        </h1>
        <AdminOrdersClient initialOrders={orders} />
      </div>
    </div>
  );
}
