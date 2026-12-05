import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CheckCircle2, Truck, MapPin, ArrowLeft } from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Order } from "@/types/database";
import { formatINR } from "@/lib/i18n/dictionaries";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Tracking",
  description: "View live fulfillment status and item details for your order.",
};

const STEPS = ["placed", "confirmed", "packed", "shipped", "delivered"] as const;

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireAuthenticatedUser(`/orders/${id}`);
  const supabase = await createServerSupabaseClient();
  if (!supabase || !ctx.user) notFound();

  const { data } = await supabase
    .from("orders")
    .select(
      `
      *,
      order_items (
        *,
        artisan:artisan_profiles (id, studio_name, slug)
      )
    `
    )
    .eq("id", id)
    .maybeSingle();

  const order = data as unknown as Order | null;
  if (!order) notFound();

  const currentIdx = STEPS.indexOf(
    order.order_status as (typeof STEPS)[number]
  );

  return (
    <div className="bg-cream min-h-[75vh] py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <Link
          href="/orders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to All Orders
        </Link>

        <div className="rounded-3xl border border-border-warm bg-surface p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-border-warm">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
                Order Tracking
              </p>
              <h1 className="mt-1 font-serif text-3xl font-bold text-earthy">
                {order.order_number}
              </h1>
              <p className="text-xs text-clay mt-1">
                Placed on{" "}
                {new Date(order.created_at).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={order.order_status} />
              <StatusBadge
                status={order.payment_status}
                label={`${order.payment_method.toUpperCase()} · ${order.payment_status}`}
              />
            </div>
          </div>

          {/* Tracking Progress Bar */}
          {order.order_status !== "cancelled" ? (
            <div className="py-2">
              <div className="grid grid-cols-5 gap-2">
                {STEPS.map((step, idx) => {
                  const completed = currentIdx >= idx;
                  return (
                    <div key={step} className="text-center">
                      <div
                        className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold ${
                          completed
                            ? "border-terracotta bg-terracotta text-white"
                            : "border-border-warm bg-cream text-clay"
                        }`}
                      >
                        {completed ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          idx + 1
                        )}
                      </div>
                      <p
                        className={`mt-2 text-[11px] font-medium capitalize ${
                          completed ? "text-earthy" : "text-clay"
                        }`}
                      >
                        {step}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-900">
              This order was cancelled.
            </div>
          )}

          {(order.courier_name || order.tracking_number) && (
            <div className="rounded-2xl bg-cream/60 border border-border-warm p-4 flex flex-wrap items-center gap-4 text-xs">
              <Truck className="h-4 w-4 text-terracotta" />
              {order.courier_name && (
                <span>
                  <strong>Courier:</strong> {order.courier_name}
                </span>
              )}
              {order.tracking_number && (
                <span>
                  <strong>Tracking ID:</strong> {order.tracking_number}
                </span>
              )}
            </div>
          )}

          {/* Items */}
          <div className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-earthy">
              Handcrafted Items
            </h2>
            <div className="divide-y divide-border-warm rounded-2xl border border-border-warm bg-cream/30">
              {(order.order_items ?? []).map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="relative h-16 w-16 rounded-xl overflow-hidden bg-cream-dark shrink-0">
                      <Image
                        src={item.product_image || "/images/hero-crafts.jpg"}
                        alt={item.product_title}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <Link
                        href={
                          item.product_slug
                            ? `/products/${item.product_slug}`
                            : "/products"
                        }
                        className="font-serif text-lg font-semibold text-earthy hover:text-terracotta"
                      >
                        {item.product_title}
                      </Link>
                      {item.artisan && (
                        <p className="text-xs text-clay">
                          Studio: {item.artisan.studio_name}
                        </p>
                      )}
                      <p className="text-xs text-clay mt-0.5">
                        Qty {item.quantity} × {formatINR(Number(item.unit_price_inr))}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <StatusBadge status={item.fulfillment_status} />
                    <span className="font-bold text-espresso">
                      {formatINR(Number(item.line_total_inr))}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Address & Totals */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border-warm">
            <div className="rounded-2xl bg-cream/40 border border-border-warm p-4 text-xs space-y-1">
              <p className="flex items-center gap-1.5 font-semibold text-earthy uppercase tracking-wider mb-2">
                <MapPin className="h-3.5 w-3.5 text-terracotta" />
                Delivery Address
              </p>
              <p className="font-semibold text-espresso">
                {order.shipping_address.full_name}
              </p>
              <p className="text-clay">
                {order.shipping_address.address_line1}
                {order.shipping_address.address_line2
                  ? `, ${order.shipping_address.address_line2}`
                  : ""}
              </p>
              <p className="text-clay">
                {order.shipping_address.city}, {order.shipping_address.state} -{" "}
                {order.shipping_address.postal_code}
              </p>
              <p className="text-clay">Phone: {order.shipping_address.phone}</p>
            </div>

            <div className="rounded-2xl bg-cream/40 border border-border-warm p-4 text-sm space-y-2">
              <div className="flex justify-between text-clay">
                <span>Subtotal</span>
                <span>{formatINR(Number(order.subtotal_inr))}</span>
              </div>
              <div className="flex justify-between text-clay">
                <span>Shipping</span>
                <span>
                  {Number(order.shipping_inr) === 0
                    ? "Free"
                    : formatINR(Number(order.shipping_inr))}
                </span>
              </div>
              <div className="flex justify-between font-bold text-espresso pt-2 border-t border-border-warm">
                <span>Total</span>
                <span>{formatINR(Number(order.total_inr))}</span>
              </div>
            </div>
          </div>

          {/* Timeline */}
          {Array.isArray(order.status_history) &&
            order.status_history.length > 0 && (
              <div className="pt-4 border-t border-border-warm">
                <h3 className="font-serif text-lg font-bold text-earthy mb-3">
                  Activity Timeline
                </h3>
                <ul className="space-y-2 text-xs">
                  {order.status_history.map((entry, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between gap-4 rounded-xl bg-cream/50 px-3 py-2"
                    >
                      <span className="text-espresso">
                        <strong className="capitalize">{entry.status}:</strong>{" "}
                        {entry.note || "Status updated"}
                      </span>
                      <span className="text-clay shrink-0">
                        {new Date(entry.timestamp).toLocaleString("en-IN", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
