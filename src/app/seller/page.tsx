import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, IndianRupee, Package, ShoppingBag, Star } from "lucide-react";
import { requireApprovedArtisan } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { OrderItem, Product } from "@/types/database";
import { formatINR } from "@/lib/i18n/dictionaries";
import { SellerNav } from "@/components/seller/SellerNav";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Seller Dashboard",
  description: "Overview of your HASTKALA artisan studio sales, inventory, and orders.",
};

export default async function SellerDashboardPage() {
  const ctx = await requireApprovedArtisan();
  const supabase = await createServerSupabaseClient();

  let products: Product[] = [];
  let orderItems: OrderItem[] = [];

  if (supabase) {
    const [prodRes, itemRes] = await Promise.all([
      supabase
        .from("products")
        .select("*")
        .eq("artisan_id", ctx.artisanProfile.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("order_items")
        .select(
          `
          *,
          order:orders (id, order_number, order_status, payment_status, created_at)
        `
        )
        .eq("artisan_id", ctx.artisanProfile.id)
        .order("created_at", { ascending: false }),
    ]);
    products = (prodRes.data as Product[]) ?? [];
    orderItems = (itemRes.data as unknown as OrderItem[]) ?? [];
  }

  const activeSalesItems = orderItems.filter(
    (item) => item.fulfillment_status !== "cancelled"
  );
  const totalRevenue = activeSalesItems.reduce(
    (sum, item) => sum + Number(item.line_total_inr),
    0
  );
  const pendingFulfillment = orderItems.filter((item) =>
    ["placed", "confirmed", "packed"].includes(item.fulfillment_status)
  ).length;
  const lowStockProducts = products.filter(
    (p) => p.stock_quantity <= p.low_stock_threshold
  );
  const activeProductsCount = products.filter(
    (p) => p.is_active && p.moderation_status === "approved"
  ).length;

  return (
    <div className="bg-cream min-h-[80vh]">
      <SellerNav studioName={ctx.artisanProfile.studio_name} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="rounded-2xl border border-border-warm bg-surface p-5">
            <div className="flex items-center justify-between text-xs text-clay">
              <span>Total Studio Sales</span>
              <IndianRupee className="h-4 w-4 text-terracotta" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-earthy">
              {formatINR(totalRevenue)}
            </p>
            <p className="mt-1 text-xs text-clay">
              Across {activeSalesItems.length} sold line items
            </p>
          </div>

          <div className="rounded-2xl border border-border-warm bg-surface p-5">
            <div className="flex items-center justify-between text-xs text-clay">
              <span>Orders to Fulfill</span>
              <ShoppingBag className="h-4 w-4 text-terracotta" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-earthy">
              {pendingFulfillment}
            </p>
            <p className="mt-1 text-xs text-clay">
              {orderItems.length} total order items
            </p>
          </div>

          <div className="rounded-2xl border border-border-warm bg-surface p-5">
            <div className="flex items-center justify-between text-xs text-clay">
              <span>Live Catalogue</span>
              <Package className="h-4 w-4 text-terracotta" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-earthy">
              {activeProductsCount} / {products.length}
            </p>
            <p className="mt-1 text-xs text-clay">
              Approved &amp; active creations
            </p>
          </div>

          <div className="rounded-2xl border border-border-warm bg-surface p-5">
            <div className="flex items-center justify-between text-xs text-clay">
              <span>Low Stock Alerts</span>
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 font-serif text-3xl font-bold text-earthy">
              {lowStockProducts.length}
            </p>
            <p className="mt-1 text-xs text-clay">
              Items at or below stock threshold
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Recent Orders */}
          <section className="lg:col-span-7 rounded-3xl border border-border-warm bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-bold text-earthy">
                Recent Studio Orders
              </h2>
              <Link
                href="/seller/orders"
                className="text-xs font-semibold text-terracotta hover:underline"
              >
                Manage All →
              </Link>
            </div>

            {orderItems.length === 0 ? (
              <p className="text-sm text-clay py-8 text-center">
                No customer orders yet. Once patrons purchase your crafts, they
                will appear here.
              </p>
            ) : (
              <div className="divide-y divide-border-warm">
                {orderItems.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className="py-3 flex items-center justify-between gap-4 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-earthy truncate">
                        {item.product_title}
                      </p>
                      <p className="text-xs text-clay">
                        {item.order?.order_number} · Qty {item.quantity}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <StatusBadge status={item.fulfillment_status} />
                      <span className="font-semibold text-espresso">
                        {formatINR(Number(item.line_total_inr))}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Product Statistics & Low Stock */}
          <section className="lg:col-span-5 rounded-3xl border border-border-warm bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-bold text-earthy">
                Product Statistics
              </h2>
              <Link
                href="/seller/products"
                className="text-xs font-semibold text-terracotta hover:underline"
              >
                Inventory →
              </Link>
            </div>

            {products.length === 0 ? (
              <div className="text-center py-8 space-y-3">
                <p className="text-sm text-clay">
                  You have not added any handicrafts yet.
                </p>
                <Link
                  href="/seller/products/new"
                  className="inline-flex rounded-full bg-terracotta px-5 py-2 text-xs font-semibold text-white"
                >
                  Create First Product
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-border-warm">
                {products.slice(0, 6).map((p) => (
                  <div
                    key={p.id}
                    className="py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-earthy truncate">
                        {p.title}
                      </p>
                      <p className="text-clay flex items-center gap-2 mt-0.5">
                        <span>Stock: {p.stock_quantity}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-0.5">
                          <Star className="h-3 w-3 fill-ochre text-ochre" />
                          {Number(p.avg_rating).toFixed(1)} ({p.review_count})
                        </span>
                      </p>
                    </div>
                    <StatusBadge status={p.moderation_status} />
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
