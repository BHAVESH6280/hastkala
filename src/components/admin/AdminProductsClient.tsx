"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Check, X, Star, AlertTriangle } from "lucide-react";
import type { ModerationStatus, Product } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { formatINR } from "@/lib/i18n/dictionaries";
import { useToast } from "@/components/ui/ToastProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";

export function AdminProductsClient({
  initialProducts,
}: {
  initialProducts: Product[];
}) {
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const moderateProduct = async (
    product: Product,
    status: ModerationStatus
  ) => {
    setBusyId(product.id);
    try {
      const supabase = createClient();
      const note = notes[product.id]?.trim() || null;
      const { error } = await supabase
        .from("products")
        .update({
          moderation_status: status,
          moderation_note: note,
        })
        .eq("id", product.id);
      if (error) throw error;

      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id
            ? { ...p, moderation_status: status, moderation_note: note }
            : p
        )
      );
      showToast(`"${product.title}" marked ${status}.`, "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to moderate product.",
        "error"
      );
    } finally {
      setBusyId(null);
    }
  };

  const toggleFeatured = async (product: Product) => {
    setBusyId(product.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("products")
        .update({ is_featured: !product.is_featured })
        .eq("id", product.id);
      if (error) throw error;
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, is_featured: !p.is_featured } : p
        )
      );
      showToast("Featured flag updated.", "info");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not toggle featured.",
        "error"
      );
    } finally {
      setBusyId(null);
    }
  };

  if (products.length === 0) {
    return (
      <EmptyState
        title="No products submitted yet"
        description="Products submitted by approved artisans will appear here for curation and stock monitoring."
      />
    );
  }

  return (
    <div className="space-y-4">
      {products.map((product) => {
        const lowStock = product.stock_quantity <= product.low_stock_threshold;
        return (
          <div
            key={product.id}
            className="rounded-3xl border border-border-warm bg-surface p-5 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="relative h-16 w-16 rounded-2xl overflow-hidden bg-cream-dark shrink-0">
                  <Image
                    src={
                      product.primary_image_url ||
                      product.images?.[0] ||
                      "/images/hero-crafts.jpg"
                    }
                    alt={product.title}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-serif text-xl font-bold text-earthy">
                      {product.title}
                    </h2>
                    <StatusBadge status={product.moderation_status} />
                    {lowStock && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-xs font-medium text-rose-800">
                        <AlertTriangle className="h-3 w-3" />
                        Low stock: {product.stock_quantity}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-clay mt-0.5">
                    {product.artisan?.studio_name} · {product.category?.name} ·{" "}
                    <strong>{formatINR(Number(product.price_inr))}</strong> ·
                    Stock: {product.stock_quantity}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={busyId === product.id}
                onClick={() => toggleFeatured(product)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  product.is_featured
                    ? "border-ochre bg-amber-50 text-amber-900"
                    : "border-border-warm text-clay hover:border-ochre"
                }`}
              >
                <Star
                  className={`h-3.5 w-3.5 ${
                    product.is_featured ? "fill-ochre text-ochre" : ""
                  }`}
                />
                {product.is_featured ? "Featured" : "Mark Featured"}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-border-warm">
              <input
                type="text"
                value={notes[product.id] ?? product.moderation_note ?? ""}
                onChange={(e) =>
                  setNotes((prev) => ({ ...prev, [product.id]: e.target.value }))
                }
                placeholder="Moderation note (optional)..."
                className="flex-1 min-w-[200px] rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-xs"
              />

              <button
                type="button"
                disabled={busyId === product.id}
                onClick={() => moderateProduct(product, "approved")}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <Check className="h-3.5 w-3.5" />
                Approve
              </button>

              <button
                type="button"
                disabled={busyId === product.id}
                onClick={() => moderateProduct(product, "rejected")}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
              >
                <X className="h-3.5 w-3.5" />
                Reject
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
