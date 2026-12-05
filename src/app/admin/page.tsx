import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Users,
  Sparkles,
  Package,
  ShoppingBag,
  AlertTriangle,
  IndianRupee,
} from "lucide-react";
import { requireAdminUser } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { AdminNav } from "@/components/admin/AdminNav";
import { formatINR } from "@/lib/i18n/dictionaries";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { ArtisanProfile, Order, Product } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Overview",
};

export default async function AdminDashboardPage() {
  await requireAdminUser();
  const supabase = await createServerSupabaseClient();

  let usersCount = 0;
  let artisans: ArtisanProfile[] = [];
  let products: Product[] = [];
  let orders: Order[] = [];

  if (supabase) {
    const [uRes, aRes, pRes, oRes] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase
        .from("artisan_profiles")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("products")
        .select(`*, artisan:artisan_profiles (studio_name)`)
        .order("created_at", { ascending: false }),
      supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    usersCount = uRes.count ?? 0;
    artisans = (aRes.data as ArtisanProfile[]) ?? [];
    products = (pRes.data as unknown as Product[]) ?? [];
    orders = (oRes.data as Order[]) ?? [];
  }

  const pendingArtisans = artisans.filter(
    (a) => a.application_status === "pending"
  );
  const pendingProducts = products.filter(
    (p) => p.moderation_status === "pending"
  );
  const lowStockProducts = products.filter(
    (p) => p.stock_quantity <= p.low_stock_threshold
  );
  const totalGmv = orders
    .filter((o) => o.order_status !== "cancelled")
    .reduce((sum, o) => sum + Number(o.total_inr), 0);

  return (
    <div className="bg-cream min-h-[80vh]">
      <AdminNav />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <div className="rounded-2xl border border-border-warm bg-surface p-4">
            <div className="flex items-center justify-between text-xs text-clay">
              <span>Total GMV</span>
              <IndianRupee className="h-4 w-4 text-terracotta" />
            </div>
            <p className="mt-2 font-serif text-2xl font-bold text-earthy">
              {formatINR(totalGmv)}
            </p>
          </div>

          <div className="rounded-2xl border border-border-warm bg-surface p-4">
            <div className="flex items-center justify-between text-xs text-clay">
              <span>Users</span>
              <Users className="h-4 w-4 text-terracotta" />
            </div>
            <p className="mt-2 font-serif text-2xl font-bold text-earthy">
              {usersCount}
            </p>
          </div>

          <div className="rounded-2xl border border-border-warm bg-surface p-4">
            <div className="flex items-center justify-between text-xs text-clay">
              <span>Pending Artisans</span>
              <Sparkles className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 font-serif text-2xl font-bold text-earthy">
              {pendingArtisans.length}
            </p>
          </div>

          <div className="rounded-2xl border border-border-warm bg-surface p-4">
            <div className="flex items-center justify-between text-xs text-clay">
              <span>Pending Products</span>
              <Package className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 font-serif text-2xl font-bold text-earthy">
              {pendingProducts.length}
            </p>
          </div>

          <div className="rounded-2xl border border-border-warm bg-surface p-4">
            <div className="flex items-center justify-between text-xs text-clay">
              <span>Low Stock Alerts</span>
              <AlertTriangle className="h-4 w-4 text-rose-600" />
            </div>
            <p className="mt-2 font-serif text-2xl font-bold text-earthy">
              {lowStockProducts.length}
            </p>
          </div>

          <div className="rounded-2xl border border-border-warm bg-surface p-4">
            <div className="flex items-center justify-between text-xs text-clay">
              <span>Recent Orders</span>
              <ShoppingBag className="h-4 w-4 text-terracotta" />
            </div>
            <p className="mt-2 font-serif text-2xl font-bold text-earthy">
              {orders.length}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Pending Artisan Approvals */}
          <section className="rounded-3xl border border-border-warm bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-bold text-earthy">
                Artisan Approval Queue
              </h2>
              <Link
                href="/admin/artisans"
                className="text-xs font-semibold text-terracotta hover:underline"
              >
                Manage All →
              </Link>
            </div>
            {pendingArtisans.length === 0 ? (
              <p className="text-sm text-clay py-6">
                All artisan applications have been reviewed.
              </p>
            ) : (
              <div className="divide-y divide-border-warm">
                {pendingArtisans.slice(0, 5).map((a) => (
                  <div
                    key={a.id}
                    className="py-3 flex items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-earthy">
                        {a.studio_name}
                      </p>
                      <p className="text-xs text-clay">
                        {a.craft_specialization} · {a.location_city},{" "}
                        {a.location_state}
                      </p>
                    </div>
                    <StatusBadge status={a.application_status} />
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Stock Alerts */}
          <section className="rounded-3xl border border-border-warm bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-bold text-earthy">
                Stock Alerts
              </h2>
              <Link
                href="/admin/products"
                className="text-xs font-semibold text-terracotta hover:underline"
              >
                Moderate &amp; Inspect →
              </Link>
            </div>
            {lowStockProducts.length === 0 ? (
              <p className="text-sm text-clay py-6">
                No products are currently below their low-stock threshold.
              </p>
            ) : (
              <div className="divide-y divide-border-warm">
                {lowStockProducts.slice(0, 5).map((p) => (
                  <div
                    key={p.id}
                    className="py-3 flex items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-earthy">{p.title}</p>
                      <p className="text-xs text-clay">
                        {p.artisan?.studio_name} · Threshold:{" "}
                        {p.low_stock_threshold}
                      </p>
                    </div>
                    <span className="rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-800">
                      {p.stock_quantity} left
                    </span>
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
