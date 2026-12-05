"use client";

import React, { useState } from "react";
import type { Order, OrderStatus, PaymentStatus } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { formatINR } from "@/lib/i18n/dictionaries";
import { useToast } from "@/components/ui/ToastProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";

const ORDER_STATUSES: OrderStatus[] = [
  "placed",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
];

const PAYMENT_STATUSES: PaymentStatus[] = [
  "pending",
  "authorized",
  "paid",
  "failed",
  "refunded",
];

export function AdminOrdersClient({
  initialOrders,
}: {
  initialOrders: Order[];
}) {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [busyId, setBusyId] = useState<string | null>(null);

  const updateOrder = async (
    order: Order,
    nextStatus: OrderStatus,
    nextPaymentStatus: PaymentStatus
  ) => {
    setBusyId(order.id);
    try {
      const supabase = createClient();
      const history = Array.isArray(order.status_history)
        ? order.status_history
        : [];

      const { error } = await supabase
        .from("orders")
        .update({
          order_status: nextStatus,
          payment_status: nextPaymentStatus,
          status_history: [
            ...history,
            {
              status: nextStatus,
              timestamp: new Date().toISOString(),
              note: `Admin updated order to ${nextStatus} (${nextPaymentStatus})`,
            },
          ],
        })
        .eq("id", order.id);
      if (error) throw error;

      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? { ...o, order_status: nextStatus, payment_status: nextPaymentStatus }
            : o
        )
      );
      showToast(`Order ${order.order_number} updated.`, "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update order.",
        "error"
      );
    } finally {
      setBusyId(null);
    }
  };

  if (orders.length === 0) {
    return (
      <EmptyState
        title="No orders on the platform yet"
        description="Customer orders placed via Cash on Delivery or Razorpay will appear here."
      />
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <div
          key={order.id}
          className="rounded-3xl border border-border-warm bg-surface p-5 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-border-warm">
            <div>
              <p className="font-serif text-xl font-bold text-earthy">
                {order.order_number}
              </p>
              <p className="text-xs text-clay">
                {order.customer?.full_name} ({order.customer?.email}) ·{" "}
                {new Date(order.created_at).toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-clay mt-0.5">
                Ship to: {order.shipping_address.city},{" "}
                {order.shipping_address.state} -{" "}
                {order.shipping_address.postal_code}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <StatusBadge status={order.order_status} />
              <StatusBadge
                status={order.payment_status}
                label={`${order.payment_method.toUpperCase()} · ${order.payment_status}`}
              />
              <span className="font-bold text-espresso ml-2">
                {formatINR(Number(order.total_inr))}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              defaultValue={order.order_status}
              id={`os-${order.id}`}
              className="rounded-xl border border-border-warm bg-cream/50 px-3 py-1.5 text-xs capitalize"
            >
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  Order: {s}
                </option>
              ))}
            </select>

            <select
              defaultValue={order.payment_status}
              id={`ps-${order.id}`}
              className="rounded-xl border border-border-warm bg-cream/50 px-3 py-1.5 text-xs capitalize"
            >
              {PAYMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  Payment: {s}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={busyId === order.id}
              onClick={() => {
                const osEl = document.getElementById(
                  `os-${order.id}`
                ) as HTMLSelectElement;
                const psEl = document.getElementById(
                  `ps-${order.id}`
                ) as HTMLSelectElement;
                updateOrder(
                  order,
                  osEl.value as OrderStatus,
                  psEl.value as PaymentStatus
                );
              }}
              className="rounded-full bg-terracotta px-4 py-1.5 text-xs font-semibold text-white hover:bg-terracotta-dark"
            >
              Save Status
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
