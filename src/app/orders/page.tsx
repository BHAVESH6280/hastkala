import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Package, ArrowRight } from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Order } from "@/types/database";
import { formatINR } from "@/lib/i18n/dictionaries";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Orders",
  description: "Track and inspect your HASTKALA handicraft orders.",
};

export default async function OrdersPage() {
  const ctx = await requireAuthenticatedUser("/orders");
  const supabase = await createServerSupabaseClient();

  let orders: Order[] = [];
  if (supabase && ctx.user) {
    const { data } = await supabase
      .from("orders")
      .select(
        `
        *,
        order_items (*)
      `
      )
      .eq("customer_id", ctx.user.id)
      .order("created_at", { ascending: false });
    orders = (data as unknown as Order[]) ?? [];
  }

  return (
    <div className="bg-cream min-h-[75vh] py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
            Order History
          </p>
          <h1 className="mt-2 font-serif text-4xl font-bold text-earthy">
            Your Orders
          </h1>
        </div>

        {orders.length === 0 ? (
          <EmptyState
            icon={<Package className="h-6 w-6" />}
            title="No orders placed yet"
            description="When you order handcrafted works from HASTKALA artisans, your live order history and tracking appear here."
            actionLabel="Explore Handicrafts"
            actionHref="/products"
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className="block rounded-2xl border border-border-warm bg-surface p-6 transition hover:shadow-md hover:border-terracotta/60"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-border-warm">
                  <div>
                    <p className="font-serif text-xl font-bold text-earthy">
                      {order.order_number}
                    </p>
                    <p className="text-xs text-clay mt-0.5">
                      Placed on{" "}
                      {new Date(order.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={order.order_status} />
                    <StatusBadge
                      status={order.payment_status}
                      label={`${order.payment_method.toUpperCase()} · ${order.payment_status}`}
                    />
                  </div>
                </div>

                <div className="pt-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="text-sm text-clay">
                    {(order.order_items ?? []).map((item) => (
                      <p key={item.id}>
                        {item.quantity} × {item.product_title}
                      </p>
                    ))}
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-lg font-bold text-espresso">
                      {formatINR(Number(order.total_inr))}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta">
                      Track Order <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
