"use client";

import React, { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { OrderItem, OrderStatus } from "@/types/database";
import { formatINR } from "@/lib/i18n/dictionaries";
import { useToast } from "@/components/ui/ToastProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";

const STATUS_OPTIONS: OrderStatus[] = [
  "placed",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
];

export function SellerOrdersClient({
  initialItems,
}: {
  initialItems: OrderItem[];
}) {
  const { showToast } = useToast();
  const [items, setItems] = useState<OrderItem[]>(initialItems);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [trackingDrafts, setTrackingDrafts] = useState<
    Record<string, { tracking: string; courier: string; status: OrderStatus }>
  >(() => {
    const init: Record<
      string,
      { tracking: string; courier: string; status: OrderStatus }
    > = {};
    for (const item of initialItems) {
      init[item.id] = {
        tracking: item.tracking_number ?? "",
        courier: item.courier_name ?? "",
        status: item.fulfillment_status,
      };
    }
    return init;
  });

  const handleUpdate = async (item: OrderItem) => {
    const draft = trackingDrafts[item.id];
    if (!draft) return;
    setBusyId(item.id);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("update_order_item_fulfillment", {
        p_order_item_id: item.id,
        p_status: draft.status,
        p_tracking_number: draft.tracking.trim() || null,
        p_courier_name: draft.courier.trim() || null,
      });
      if (error) throw error;

      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id
            ? {
                ...row,
                fulfillment_status: draft.status,
                tracking_number: draft.tracking.trim() || null,
                courier_name: draft.courier.trim() || null,
              }
            : row
        )
      );
      showToast("Fulfillment status updated and customer notified.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update fulfillment.",
        "error"
      );
    } finally {
      setBusyId(null);
    }
  };

  if (items.length === 0) {
    return (
      <EmptyState
        title="No studio orders yet"
        description="Orders placed by patrons for your creations will appear here with fulfillment controls."
      />
    );
  }

  return (
    <div className="space-y-4">
      {items.map((item) => {
        const draft = trackingDrafts[item.id] ?? {
          tracking: "",
          courier: "",
          status: item.fulfillment_status,
        };

        return (
          <div
            key={item.id}
            className="rounded-2xl border border-border-warm bg-surface p-5 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-border-warm">
              <div>
                <p className="font-serif text-xl font-bold text-earthy">
                  {item.product_title}
                </p>
                <p className="text-xs text-clay mt-0.5">
                  Order {item.order?.order_number} · Qty {item.quantity} ·{" "}
                  {formatINR(Number(item.line_total_inr))}
                </p>
                {item.order?.shipping_address && (
                  <p className="text-xs text-clay mt-1">
                    Ship to: {item.order.shipping_address.full_name},{" "}
                    {item.order.shipping_address.city},{" "}
                    {item.order.shipping_address.state} -{" "}
                    {item.order.shipping_address.postal_code} (
                    {item.order.shipping_address.phone})
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <StatusBadge status={item.fulfillment_status} />
                {item.order && (
                  <StatusBadge
                    status={item.order.payment_status}
                    label={`${item.order.payment_method.toUpperCase()} · ${item.order.payment_status}`}
                  />
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-[11px] font-medium text-earthy mb-1">
                  Fulfillment Status
                </label>
                <select
                  value={draft.status}
                  onChange={(e) =>
                    setTrackingDrafts((prev) => ({
                      ...prev,
                      [item.id]: {
                        ...draft,
                        status: e.target.value as OrderStatus,
                      },
                    }))
                  }
                  className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-xs capitalize"
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-earthy mb-1">
                  Courier Partner
                </label>
                <input
                  type="text"
                  value={draft.courier}
                  onChange={(e) =>
                    setTrackingDrafts((prev) => ({
                      ...prev,
                      [item.id]: { ...draft, courier: e.target.value },
                    }))
                  }
                  placeholder="India Post / Delhivery"
                  className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-earthy mb-1">
                  Tracking Number
                </label>
                <input
                  type="text"
                  value={draft.tracking}
                  onChange={(e) =>
                    setTrackingDrafts((prev) => ({
                      ...prev,
                      [item.id]: { ...draft, tracking: e.target.value },
                    }))
                  }
                  placeholder="AWB123456"
                  className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-xs"
                />
              </div>

              <button
                type="button"
                disabled={busyId === item.id}
                onClick={() => handleUpdate(item)}
                className="rounded-full bg-terracotta px-5 py-2 text-xs font-semibold text-white hover:bg-terracotta-dark transition disabled:opacity-60"
              >
                {busyId === item.id ? "Updating..." : "Update Status"}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
