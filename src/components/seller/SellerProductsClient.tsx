"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Edit3, Trash2, Eye, EyeOff, Plus } from "lucide-react";
import type { Product } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { formatINR } from "@/lib/i18n/dictionaries";
import { useToast } from "@/components/ui/ToastProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";

export function SellerProductsClient({
  initialProducts,
}: {
  initialProducts: Product[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [busyId, setBusyId] = useState<string | null>(null);

  const toggleActive = async (product: Product) => {
    setBusyId(product.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("products")
        .update({ is_active: !product.is_active })
        .eq("id", product.id);
      if (error) throw error;
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, is_active: !p.is_active } : p
        )
      );
      showToast(
        !product.is_active ? "Product activated." : "Product deactivated.",
        "info"
      );
      router.refresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not update product.",
        "error"
      );
    } finally {
      setBusyId(null);
    }
  };

  const updateStock = async (product: Product, newStock: number) => {
    const safeStock = Math.max(0, Math.floor(newStock));
    setBusyId(product.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("products")
        .update({ stock_quantity: safeStock })
        .eq("id", product.id);
      if (error) throw error;
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, stock_quantity: safeStock } : p
        )
      );
      showToast("Stock updated.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not update stock.",
        "error"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Delete "${product.title}" permanently?`)) return;
    setBusyId(product.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("products")
        .delete()
        .eq("id", product.id);
      if (error) throw error;
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      showToast("Product deleted.", "info");
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Cannot delete product (it may be referenced by existing orders; deactivate it instead).",
        "error"
      );
    } finally {
      setBusyId(null);
    }
  };

  if (products.length === 0) {
    return (
      <EmptyState
        title="No products in your studio yet"
        description="Add your first handcrafted piece with photography, materials, craft story, and stock count."
        actionLabel="Add First Product"
        actionHref="/seller/products/new"
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-clay">
          {products.length} creation{products.length === 1 ? "" : "s"} in your
          studio. New listings require admin moderation before public display.
        </p>
        <Link
          href="/seller/products/new"
          className="inline-flex items-center gap-1.5 rounded-full bg-terracotta px-5 py-2 text-xs font-semibold text-white hover:bg-terracotta-dark"
        >
          <Plus className="h-3.5 w-3.5" />
          New Product
        </Link>
      </div>

      <div className="rounded-3xl border border-border-warm bg-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream-dark/60 text-xs uppercase tracking-wider text-clay border-b border-border-warm">
              <tr>
                <th className="px-5 py-3.5">Product</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Stock</th>
                <th className="px-4 py-3.5">Moderation</th>
                <th className="px-4 py-3.5">Visibility</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-warm">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-cream/40">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-12 rounded-xl overflow-hidden bg-cream-dark shrink-0">
                        <Image
                          src={
                            product.primary_image_url ||
                            product.images?.[0] ||
                            "/images/hero-crafts.jpg"
                          }
                          alt={product.title}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-earthy truncate max-w-xs">
                          {product.title}
                        </p>
                        <p className="text-xs text-clay">
                          {product.category?.name ?? "Craft"}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 font-semibold text-espresso">
                    {formatINR(Number(product.price_inr))}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        defaultValue={product.stock_quantity}
                        onBlur={(e) => {
                          const val = Number(e.target.value);
                          if (val !== product.stock_quantity) {
                            updateStock(product, val);
                          }
                        }}
                        aria-label={`Stock for ${product.title}`}
                        className="w-20 rounded-lg border border-border-warm bg-cream/50 px-2.5 py-1 text-xs"
                      />
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge status={product.moderation_status} />
                    {product.moderation_note && (
                      <p className="mt-1 text-[11px] text-rose-700 max-w-40 truncate">
                        {product.moderation_note}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge
                      status={product.is_active ? "active" : "inactive"}
                    />
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === product.id}
                        onClick={() => toggleActive(product)}
                        title={product.is_active ? "Deactivate" : "Activate"}
                        className="rounded-lg border border-border-warm p-2 text-earthy hover:border-terracotta"
                      >
                        {product.is_active ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <Link
                        href={`/seller/products/${product.id}/edit`}
                        title="Edit product"
                        className="rounded-lg border border-border-warm p-2 text-earthy hover:border-terracotta"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        disabled={busyId === product.id}
                        onClick={() => handleDelete(product)}
                        title="Delete product"
                        className="rounded-lg border border-rose-200 p-2 text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
