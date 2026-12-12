"use client";

import React, { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Check,
  X,
  Star,
  AlertTriangle,
  Search,
  Pencil,
  UploadCloud,
  Loader2,
  Eye,
  EyeOff,
  ExternalLink,
  Trash2,
  Tag,
  Package,
} from "lucide-react";
import type { Category, ModerationStatus, Product } from "@/types/database";
import { formatINR } from "@/lib/i18n/dictionaries";
import { uploadImageToBucket } from "@/lib/storage/upload";
import { useToast } from "@/components/ui/ToastProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";

type SegmentFilter =
  | "all"
  | "demo"
  | "live"
  | "active"
  | "inactive"
  | "pending"
  | "low_stock";

interface ProductEditDraft {
  id: string;
  title: string;
  category_id: string;
  price_inr: string;
  compare_at_price_inr: string;
  stock_quantity: string;
  low_stock_threshold: string;
  origin_region: string;
  craft_technique: string;
  materials: string;
  dimensions: string;
  care_instructions: string;
  short_description: string;
  description: string;
  is_active: boolean;
  moderation_status: ModerationStatus;
  images: string[];
  primary_image_url: string;
  is_demo: boolean;
}

export function AdminProductsClient({
  initialProducts,
  categories,
  adminUserId,
}: {
  initialProducts: Product[];
  categories: Category[];
  adminUserId: string;
}) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [segmentFilter, setSegmentFilter] = useState<SegmentFilter>("all");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const [editingDraft, setEditingDraft] = useState<ProductEditDraft | null>(
    null
  );
  const [newImageUrl, setNewImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);

  const stats = useMemo(() => {
    const total = products.length;
    const active = products.filter((p) => p.is_active).length;
    const approved = products.filter(
      (p) => p.moderation_status === "approved"
    ).length;
    const pending = products.filter(
      (p) => p.moderation_status === "pending"
    ).length;
    const demo = products.filter((p) => Boolean(p.is_demo || p.seed_key)).length;
    const lowStock = products.filter(
      (p) => p.stock_quantity <= p.low_stock_threshold
    ).length;
    const totalUnits = products.reduce((sum, p) => sum + p.stock_quantity, 0);
    return { total, active, approved, pending, demo, lowStock, totalUnits };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.category_id !== categoryFilter) {
        return false;
      }
      const isDemoProduct = Boolean(p.is_demo || p.seed_key);
      if (segmentFilter === "demo" && !isDemoProduct) return false;
      if (segmentFilter === "live" && isDemoProduct) return false;
      if (segmentFilter === "active" && !p.is_active) return false;
      if (segmentFilter === "inactive" && p.is_active) return false;
      if (segmentFilter === "pending" && p.moderation_status !== "pending") {
        return false;
      }
      if (
        segmentFilter === "low_stock" &&
        p.stock_quantity > p.low_stock_threshold
      ) {
        return false;
      }
      if (q) {
        const hay = [
          p.title,
          p.sku,
          p.seed_key,
          p.origin_region,
          p.materials,
          p.craft_technique,
          p.artisan?.studio_name,
          p.category?.name,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, searchQuery, categoryFilter, segmentFilter]);

  const patchProduct = async (
    productId: string,
    payload: Record<string, unknown>
  ): Promise<Product> => {
    const res = await fetch(`/api/admin/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { product?: Product; error?: string };
    if (!res.ok || !data.product) {
      throw new Error(data.error || "Failed to update product.");
    }
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? data.product! : p))
    );
    return data.product;
  };

  const moderateProduct = async (
    product: Product,
    status: ModerationStatus
  ) => {
    setBusyId(product.id);
    try {
      const note = notes[product.id]?.trim() || null;
      await patchProduct(product.id, {
        moderation_status: status,
        moderation_note: note,
      });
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
      await patchProduct(product.id, { is_featured: !product.is_featured });
      showToast("Featured status updated.", "info");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not toggle featured.",
        "error"
      );
    } finally {
      setBusyId(null);
    }
  };

  const toggleActive = async (product: Product) => {
    setBusyId(product.id);
    try {
      const nextActive = !product.is_active;
      await patchProduct(product.id, { is_active: nextActive });
      showToast(
        `"${product.title}" ${nextActive ? "activated" : "deactivated"}.`,
        "success"
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not toggle active status.",
        "error"
      );
    } finally {
      setBusyId(null);
    }
  };

  const openEditor = (product: Product) => {
    const imgs = Array.from(
      new Set(
        [product.primary_image_url, ...(product.images ?? [])].filter(
          (u): u is string => Boolean(u && u.trim())
        )
      )
    );
    setEditingDraft({
      id: product.id,
      title: product.title,
      category_id: product.category_id,
      price_inr: String(product.price_inr),
      compare_at_price_inr: product.compare_at_price_inr
        ? String(product.compare_at_price_inr)
        : "",
      stock_quantity: String(product.stock_quantity),
      low_stock_threshold: String(product.low_stock_threshold),
      origin_region: product.origin_region ?? "",
      craft_technique: product.craft_technique ?? "",
      materials: product.materials ?? "",
      dimensions: product.dimensions ?? "",
      care_instructions: product.care_instructions ?? "",
      short_description: product.short_description ?? "",
      description: product.description ?? "",
      is_active: product.is_active,
      moderation_status: product.moderation_status,
      images: imgs,
      primary_image_url: product.primary_image_url || imgs[0] || "",
      is_demo: Boolean(product.is_demo || product.seed_key),
    });
    setNewImageUrl("");
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingDraft) return;
    setUploadingImage(true);
    try {
      const url = await uploadImageToBucket(
        file,
        "product-images",
        adminUserId,
        "admin-product"
      );
      setEditingDraft((prev) =>
        prev
          ? {
              ...prev,
              images: [url, ...prev.images],
              primary_image_url: url,
            }
          : prev
      );
      showToast("Product image uploaded. Save changes to publish.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to upload image.",
        "error"
      );
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSaveEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDraft) return;

    const priceNum = Number(editingDraft.price_inr);
    const compareNum = editingDraft.compare_at_price_inr.trim()
      ? Number(editingDraft.compare_at_price_inr)
      : null;
    const stockNum = Number(editingDraft.stock_quantity);
    const lowStockNum = Number(editingDraft.low_stock_threshold);

    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      showToast("Enter a valid price in INR (> 0).", "error");
      return;
    }
    if (compareNum !== null && (!Number.isFinite(compareNum) || compareNum < priceNum)) {
      showToast("Compare-at price must be greater than or equal to price.", "error");
      return;
    }
    if (!Number.isFinite(stockNum) || stockNum < 0) {
      showToast("Stock quantity cannot be negative.", "error");
      return;
    }

    setSavingDraft(true);
    try {
      await patchProduct(editingDraft.id, {
        title: editingDraft.title,
        category_id: editingDraft.category_id,
        price_inr: priceNum,
        compare_at_price_inr: compareNum,
        stock_quantity: stockNum,
        low_stock_threshold:
          Number.isFinite(lowStockNum) && lowStockNum >= 0 ? lowStockNum : 5,
        origin_region: editingDraft.origin_region || null,
        craft_technique: editingDraft.craft_technique || null,
        materials: editingDraft.materials,
        dimensions: editingDraft.dimensions || null,
        care_instructions: editingDraft.care_instructions || null,
        short_description: editingDraft.short_description,
        description: editingDraft.description,
        is_active: editingDraft.is_active,
        moderation_status: editingDraft.moderation_status,
        images: editingDraft.images,
        primary_image_url:
          editingDraft.primary_image_url || editingDraft.images[0] || null,
      });
      showToast(`Saved updates for "${editingDraft.title}".`, "success");
      setEditingDraft(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save product updates.",
        "error"
      );
    } finally {
      setSavingDraft(false);
    }
  };

  if (products.length === 0) {
    return (
      <EmptyState
        title="No products submitted yet"
        description="Products submitted by approved artisans or seeded to the catalogue will appear here."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Statistics Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-2xl border border-border-warm bg-surface p-4">
          <p className="text-[11px] font-medium text-clay">Total Products</p>
          <p className="mt-1 font-serif text-2xl font-bold text-earthy">
            {stats.total}
          </p>
        </div>
        <div className="rounded-2xl border border-border-warm bg-surface p-4">
          <p className="text-[11px] font-medium text-clay">Active Listings</p>
          <p className="mt-1 font-serif text-2xl font-bold text-sage">
            {stats.active}
          </p>
        </div>
        <div className="rounded-2xl border border-border-warm bg-surface p-4">
          <p className="text-[11px] font-medium text-clay">Approved</p>
          <p className="mt-1 font-serif text-2xl font-bold text-earthy">
            {stats.approved}
          </p>
        </div>
        <div className="rounded-2xl border border-border-warm bg-surface p-4">
          <p className="text-[11px] font-medium text-clay">Pending Review</p>
          <p className="mt-1 font-serif text-2xl font-bold text-amber-700">
            {stats.pending}
          </p>
        </div>
        <div className="rounded-2xl border border-border-warm bg-surface p-4">
          <p className="text-[11px] font-medium text-clay">Demo Seeded</p>
          <p className="mt-1 font-serif text-2xl font-bold text-terracotta">
            {stats.demo}
          </p>
        </div>
        <div className="rounded-2xl border border-border-warm bg-surface p-4">
          <p className="text-[11px] font-medium text-clay">Inventory Units</p>
          <p className="mt-1 font-serif text-2xl font-bold text-earthy">
            {stats.totalUnits.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* Search, Category Filter & Segment Pills */}
      <div className="rounded-3xl border border-border-warm bg-surface p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-7 relative">
            <Search className="h-4 w-4 text-clay absolute left-3.5 top-3" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, craft technique, material, region, SKU, or artisan..."
              className="w-full rounded-xl border border-border-warm bg-cream/50 pl-10 pr-4 py-2.5 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta"
            />
          </div>

          <div className="md:col-span-5 flex items-center gap-2">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="flex-1 rounded-xl border border-border-warm bg-cream/50 px-3.5 py-2.5 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta"
            >
              <option value="all">All Categories ({products.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {(searchQuery || categoryFilter !== "all" || segmentFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setCategoryFilter("all");
                  setSegmentFilter("all");
                }}
                className="rounded-xl border border-border-warm px-3 py-2.5 text-xs font-semibold text-terracotta hover:bg-cream-dark"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5 text-xs font-medium">
            {(
              [
                { id: "all", label: `All (${stats.total})` },
                { id: "demo", label: `Demo Products (${stats.demo})` },
                { id: "live", label: `Manual / Studio (${stats.total - stats.demo})` },
                { id: "active", label: `Active (${stats.active})` },
                { id: "inactive", label: `Inactive (${stats.total - stats.active})` },
                { id: "pending", label: `Pending (${stats.pending})` },
                { id: "low_stock", label: `Low Stock (${stats.lowStock})` },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setSegmentFilter(pill.id)}
                className={`rounded-full px-3 py-1 transition ${
                  segmentFilter === pill.id
                    ? "bg-earthy text-cream font-semibold"
                    : "bg-cream-dark/70 text-earthy hover:bg-cream-dark"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-clay">
            Showing <strong>{filteredProducts.length}</strong> of {stats.total}
          </span>
        </div>
      </div>

      {/* Inline Editor Modal when editing a product */}
      {editingDraft && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Edit ${editingDraft.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/60 p-3 sm:p-6 overflow-y-auto"
        >
          <form
            onSubmit={handleSaveEditor}
            className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl border border-border-warm bg-surface p-6 sm:p-8 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-4 border-b border-border-warm pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-terracotta">
                  Admin Product Editor
                </p>
                <h2 className="font-serif text-2xl font-bold text-earthy">
                  Edit Listing Details, Pricing, Inventory &amp; Images
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingDraft(null)}
                aria-label="Close editor"
                className="p-2 rounded-full hover:bg-cream-dark text-earthy"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editingDraft.is_demo && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
                <strong>Demonstration Catalog Product:</strong> Uses
                demonstration imagery for marketplace preview. Upload genuine
                artisan workshop photographs below before commercial launch.
              </div>
            )}

            {/* Image Upload & Gallery */}
            <div className="space-y-3 rounded-2xl border border-border-warm bg-cream/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-earthy">
                  Product Images (Primary highlighted)
                </span>
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleUploadImage}
                    className="hidden"
                    id="admin-product-image-upload"
                  />
                  <label
                    htmlFor="admin-product-image-upload"
                    className={`inline-flex items-center gap-1.5 rounded-full bg-terracotta px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-terracotta-dark transition cursor-pointer ${
                      uploadingImage ? "opacity-60 pointer-events-none" : ""
                    }`}
                  >
                    {uploadingImage ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <UploadCloud className="h-3.5 w-3.5" />
                        Upload Image to Supabase
                      </>
                    )}
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                {editingDraft.images.map((url) => {
                  const isPrimary = editingDraft.primary_image_url === url;
                  return (
                    <div
                      key={url}
                      className={`relative rounded-xl overflow-hidden border-2 bg-surface ${
                        isPrimary ? "border-terracotta" : "border-border-warm"
                      }`}
                    >
                      <div className="relative h-20 w-20">
                        <Image
                          src={url}
                          alt={editingDraft.title}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </div>
                      <div className="flex items-center justify-between bg-surface px-1.5 py-1 text-[10px]">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingDraft((prev) =>
                              prev ? { ...prev, primary_image_url: url } : prev
                            )
                          }
                          className={`font-semibold ${
                            isPrimary ? "text-terracotta" : "text-clay hover:underline"
                          }`}
                        >
                          {isPrimary ? "Primary" : "Set Primary"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingDraft((prev) => {
                              if (!prev) return prev;
                              const remaining = prev.images.filter(
                                (u) => u !== url
                              );
                              return {
                                ...prev,
                                images: remaining,
                                primary_image_url:
                                  prev.primary_image_url === url
                                    ? remaining[0] ?? ""
                                    : prev.primary_image_url,
                              };
                            })
                          }
                          aria-label="Remove image"
                          className="text-rose-700 hover:text-rose-900"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="Or paste image URL / local path (e.g. /images/crafts/jaipur-blue-pottery.jpg)"
                  className="flex-1 rounded-xl border border-border-warm bg-surface px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = newImageUrl.trim();
                    if (!trimmed) return;
                    setEditingDraft((prev) =>
                      prev
                        ? {
                            ...prev,
                            images: Array.from(new Set([...prev.images, trimmed])),
                            primary_image_url:
                              prev.primary_image_url || trimmed,
                          }
                        : prev
                    );
                    setNewImageUrl("");
                  }}
                  className="rounded-xl border border-border-warm bg-surface px-3 py-1.5 text-xs font-semibold text-earthy hover:border-terracotta"
                >
                  Add URL
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-earthy mb-1">
                  Product Title *
                </label>
                <input
                  type="text"
                  required
                  value={editingDraft.title}
                  onChange={(e) =>
                    setEditingDraft((p) =>
                      p ? { ...p, title: e.target.value } : p
                    )
                  }
                  className="w-full rounded-xl border border-border-warm bg-cream/40 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-earthy mb-1">
                  Category *
                </label>
                <select
                  value={editingDraft.category_id}
                  onChange={(e) =>
                    setEditingDraft((p) =>
                      p ? { ...p, category_id: e.target.value } : p
                    )
                  }
                  className="w-full rounded-xl border border-border-warm bg-cream/40 px-3 py-2 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-earthy mb-1">
                  Price (INR ₹) *
                </label>
                <input
                  type="number"
                  min={1}
                  step="1"
                  required
                  value={editingDraft.price_inr}
                  onChange={(e) =>
                    setEditingDraft((p) =>
                      p ? { ...p, price_inr: e.target.value } : p
                    )
                  }
                  className="w-full rounded-xl border border-border-warm bg-cream/40 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-earthy mb-1">
                  Compare-at MRP (INR ₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={editingDraft.compare_at_price_inr}
                  onChange={(e) =>
                    setEditingDraft((p) =>
                      p ? { ...p, compare_at_price_inr: e.target.value } : p
                    )
                  }
                  className="w-full rounded-xl border border-border-warm bg-cream/40 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-earthy mb-1">
                  Stock Quantity *
                </label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  required
                  value={editingDraft.stock_quantity}
                  onChange={(e) =>
                    setEditingDraft((p) =>
                      p ? { ...p, stock_quantity: e.target.value } : p
                    )
                  }
                  className="w-full rounded-xl border border-border-warm bg-cream/40 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-earthy mb-1">
                  Low-Stock Alert Threshold
                </label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={editingDraft.low_stock_threshold}
                  onChange={(e) =>
                    setEditingDraft((p) =>
                      p ? { ...p, low_stock_threshold: e.target.value } : p
                    )
                  }
                  className="w-full rounded-xl border border-border-warm bg-cream/40 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-earthy mb-1">
                  Origin Region
                </label>
                <input
                  type="text"
                  value={editingDraft.origin_region}
                  onChange={(e) =>
                    setEditingDraft((p) =>
                      p ? { ...p, origin_region: e.target.value } : p
                    )
                  }
                  className="w-full rounded-xl border border-border-warm bg-cream/40 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-earthy mb-1">
                  Craft Technique
                </label>
                <input
                  type="text"
                  value={editingDraft.craft_technique}
                  onChange={(e) =>
                    setEditingDraft((p) =>
                      p ? { ...p, craft_technique: e.target.value } : p
                    )
                  }
                  className="w-full rounded-xl border border-border-warm bg-cream/40 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-earthy mb-1">
                  Materials
                </label>
                <input
                  type="text"
                  value={editingDraft.materials}
                  onChange={(e) =>
                    setEditingDraft((p) =>
                      p ? { ...p, materials: e.target.value } : p
                    )
                  }
                  className="w-full rounded-xl border border-border-warm bg-cream/40 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-earthy mb-1">
                  Dimensions
                </label>
                <input
                  type="text"
                  value={editingDraft.dimensions}
                  onChange={(e) =>
                    setEditingDraft((p) =>
                      p ? { ...p, dimensions: e.target.value } : p
                    )
                  }
                  className="w-full rounded-xl border border-border-warm bg-cream/40 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-earthy mb-1">
                Short Summary
              </label>
              <input
                type="text"
                value={editingDraft.short_description}
                onChange={(e) =>
                  setEditingDraft((p) =>
                    p ? { ...p, short_description: e.target.value } : p
                  )
                }
                className="w-full rounded-xl border border-border-warm bg-cream/40 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-earthy mb-1">
                Detailed Description *
              </label>
              <textarea
                rows={3}
                required
                value={editingDraft.description}
                onChange={(e) =>
                  setEditingDraft((p) =>
                    p ? { ...p, description: e.target.value } : p
                  )
                }
                className="w-full rounded-xl border border-border-warm bg-cream/40 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-earthy mb-1">
                Care Instructions
              </label>
              <input
                type="text"
                value={editingDraft.care_instructions}
                onChange={(e) =>
                  setEditingDraft((p) =>
                    p ? { ...p, care_instructions: e.target.value } : p
                  )
                }
                className="w-full rounded-xl border border-border-warm bg-cream/40 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border-warm pt-4">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="inline-flex items-center gap-2 font-semibold text-earthy cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingDraft.is_active}
                    onChange={(e) =>
                      setEditingDraft((p) =>
                        p ? { ...p, is_active: e.target.checked } : p
                      )
                    }
                    className="accent-terracotta"
                  />
                  Listing Active (Visible on Storefront)
                </label>

                <select
                  aria-label="Moderation status"
                  value={editingDraft.moderation_status}
                  onChange={(e) =>
                    setEditingDraft((p) =>
                      p
                        ? {
                            ...p,
                            moderation_status: e.target.value as ModerationStatus,
                          }
                        : p
                    )
                  }
                  className="rounded-xl border border-border-warm bg-cream/40 px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="approved">Approved</option>
                  <option value="pending">Pending</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingDraft(null)}
                  className="rounded-full border border-border-warm px-4 py-2 text-xs font-semibold text-earthy"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingDraft || uploadingImage}
                  className="inline-flex items-center gap-1.5 rounded-full bg-earthy px-5 py-2 text-xs font-semibold text-cream hover:bg-terracotta transition disabled:opacity-60"
                >
                  {savingDraft && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save Product Changes
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Product List */}
      {filteredProducts.length === 0 ? (
        <EmptyState
          title="No products match your filter"
          description="Try clearing the search query or switching category/segment filters."
        />
      ) : (
        <div className="space-y-4">
          {filteredProducts.map((product) => {
            const lowStock =
              product.stock_quantity <= product.low_stock_threshold;
            const isDemo = Boolean(product.is_demo || product.seed_key);
            return (
              <div
                key={product.id}
                className="rounded-3xl border border-border-warm bg-surface p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="relative h-16 w-16 rounded-2xl overflow-hidden bg-cream-dark shrink-0 border border-border-warm">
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
                        {isDemo && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                            <Tag className="h-3 w-3" />
                            Demo Product
                          </span>
                        )}
                        {!product.is_active && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 border border-stone-300 px-2.5 py-0.5 text-[11px] font-semibold text-stone-700">
                            <EyeOff className="h-3 w-3" />
                            Inactive
                          </span>
                        )}
                        {lowStock && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-xs font-medium text-rose-800">
                            <AlertTriangle className="h-3 w-3" />
                            Low stock: {product.stock_quantity}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-clay mt-0.5">
                        {product.artisan?.studio_name} · {product.category?.name}{" "}
                        {product.origin_region ? `· ${product.origin_region}` : ""}{" "}
                        · <strong>{formatINR(Number(product.price_inr))}</strong>{" "}
                        · <Package className="inline h-3 w-3 mb-0.5" /> Stock:{" "}
                        {product.stock_quantity}
                        {product.sku ? ` · SKU: ${product.sku}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/products/${product.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-full border border-border-warm px-3 py-1.5 text-xs font-medium text-earthy hover:border-terracotta transition"
                    >
                      View
                      <ExternalLink className="h-3 w-3" />
                    </Link>

                    <button
                      type="button"
                      disabled={busyId === product.id}
                      onClick={() => openEditor(product)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-earthy px-3.5 py-1.5 text-xs font-semibold text-cream hover:bg-terracotta transition"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit / Photo
                    </button>

                    <button
                      type="button"
                      disabled={busyId === product.id}
                      onClick={() => toggleActive(product)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                        product.is_active
                          ? "border-sage/35 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                          : "border-border-warm bg-cream text-clay hover:border-earthy"
                      }`}
                    >
                      {product.is_active ? (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          Active
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          Activate
                        </>
                      )}
                    </button>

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
                      {product.is_featured ? "Featured" : "Feature"}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-border-warm">
                  <input
                    type="text"
                    value={notes[product.id] ?? product.moderation_note ?? ""}
                    onChange={(e) =>
                      setNotes((prev) => ({
                        ...prev,
                        [product.id]: e.target.value,
                      }))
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
      )}
    </div>
  );
}
