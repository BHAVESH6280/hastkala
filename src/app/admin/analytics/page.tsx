import React from "react";
import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { AdminNav } from "@/components/admin/AdminNav";
import { formatINR } from "@/lib/i18n/dictionaries";
import type { Category, Order, OrderItem, Product } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Marketplace Analytics | Admin",
};

export default async function AdminAnalyticsPage() {
  await requireAdminUser();
  const supabase = await createServerSupabaseClient();

  let orders: Order[] = [];
  let orderItems: OrderItem[] = [];
  let categories: Category[] = [];
  let products: Product[] = [];

  if (supabase) {
    const [oRes, oiRes, cRes, pRes] = await Promise.all([
      supabase.from("orders").select("*"),
      supabase.from("order_items").select("*"),
      supabase.from("categories").select("*").order("sort_order"),
      supabase.from("products").select("*"),
    ]);
    orders = (oRes.data as Order[]) ?? [];
    orderItems = (oiRes.data as OrderItem[]) ?? [];
    categories = (cRes.data as Category[]) ?? [];
    products = (pRes.data as Product[]) ?? [];
  }

  const activeOrders = orders.filter((o) => o.order_status !== "cancelled");
  const totalRevenue = activeOrders.reduce(
    (sum, o) => sum + Number(o.total_inr),
    0
  );
  const avgOrderValue =
    activeOrders.length > 0 ? totalRevenue / activeOrders.length : 0;

  const statusBreakdown = orders.reduce<Record<string, number>>((acc, o) => {
    acc[o.order_status] = (acc[o.order_status] ?? 0) + 1;
    return acc;
  }, {});

  const productsPerCategory = categories.map((c) => {
    const matching = products.filter((p) => p.category_id === c.id);
    const matchingIds = new Set(matching.map((m) => m.id));
    const revenue = orderItems
      .filter(
        (oi) =>
          matchingIds.has(oi.product_id) &&
          oi.fulfillment_status !== "cancelled"
      )
      .reduce((sum, oi) => sum + Number(oi.line_total_inr), 0);
    return {
      category: c.name,
      productCount: matching.length,
      revenue,
    };
  });

  return (
    <div className="bg-cream min-h-[80vh]">
      <AdminNav />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <h1 className="font-serif text-3xl font-bold text-earthy">
          Marketplace Analytics
        </h1>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="rounded-2xl border border-border-warm bg-surface p-5">
            <p className="text-xs text-clay">Net GMV (Non-Cancelled)</p>
            <p className="mt-2 font-serif text-3xl font-bold text-earthy">
              {formatINR(totalRevenue)}
            </p>
          </div>
          <div className="rounded-2xl border border-border-warm bg-surface p-5">
            <p className="text-xs text-clay">Average Order Value</p>
            <p className="mt-2 font-serif text-3xl font-bold text-earthy">
              {formatINR(avgOrderValue)}
            </p>
          </div>
          <div className="rounded-2xl border border-border-warm bg-surface p-5">
            <p className="text-xs text-clay">Units Sold</p>
            <p className="mt-2 font-serif text-3xl font-bold text-earthy">
              {orderItems
                .filter((oi) => oi.fulfillment_status !== "cancelled")
                .reduce((s, oi) => s + oi.quantity, 0)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="rounded-3xl border border-border-warm bg-surface p-6 space-y-4">
            <h2 className="font-serif text-2xl font-bold text-earthy">
              Category Performance
            </h2>
            <div className="space-y-3">
              {productsPerCategory.map((row) => (
                <div
                  key={row.category}
                  className="flex items-center justify-between text-sm rounded-xl bg-cream/50 px-4 py-3"
                >
                  <div>
                    <p className="font-semibold text-earthy">{row.category}</p>
                    <p className="text-xs text-clay">
                      {row.productCount} listed crafts
                    </p>
                  </div>
                  <span className="font-bold text-espresso">
                    {formatINR(row.revenue)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-border-warm bg-surface p-6 space-y-4">
            <h2 className="font-serif text-2xl font-bold text-earthy">
              Order Status Breakdown
            </h2>
            {Object.keys(statusBreakdown).length === 0 ? (
              <p className="text-sm text-clay py-6">No order metrics yet.</p>
            ) : (
              <div className="space-y-3">
                {Object.entries(statusBreakdown).map(([status, count]) => (
                  <div
                    key={status}
                    className="flex items-center justify-between text-sm rounded-xl bg-cream/50 px-4 py-3"
                  >
                    <span className="capitalize font-medium text-earthy">
                      {status}
                    </span>
                    <span className="font-bold text-espresso">{count}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
