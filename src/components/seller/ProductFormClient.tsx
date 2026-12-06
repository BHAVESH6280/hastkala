"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Upload, X, Star, ArrowLeft } from "lucide-react";
import type { Category, Product } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { uploadImageToBucket } from "@/lib/storage/upload";
import { slugify } from "@/lib/slug";
import { useToast } from "@/components/ui/ToastProvider";
import type { ProductDraftPayload } from "@/lib/ai/tools";
import { DRAFT_STORAGE_KEY } from "@/components/ai/HastkalaAssistant";
import {
  SellerVoiceDraftPanel,
  SellerTranslationsPanel,
  type QueuedTranslationEntry,
} from "./SellerAiTools";

export function ProductFormClient({
  userId,
  artisanId,
  categories,
  existingProduct,
}: {
  userId: string;
  artisanId: string;
  categories: Category[];
  existingProduct?: Product | null;
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [title, setTitle] = useState(existingProduct?.title ?? "");
  const [titleHi, setTitleHi] = useState(existingProduct?.title_hi ?? "");
  const [categoryId, setCategoryId] = useState(
    existingProduct?.category_id ?? categories[0]?.id ?? ""
  );
  const [shortDescription, setShortDescription] = useState(
    existingProduct?.short_description ?? ""
  );
  const [description, setDescription] = useState(
    existingProduct?.description ?? ""
  );
  const [craftStory, setCraftStory] = useState(
    existingProduct?.craft_story ?? ""
  );
  const [materials, setMaterials] = useState(existingProduct?.materials ?? "");
  const [dimensions, setDimensions] = useState(
    existingProduct?.dimensions ?? ""
  );
  const [careInstructions, setCareInstructions] = useState(
    existingProduct?.care_instructions ?? ""
  );
  const [originRegion, setOriginRegion] = useState(
    existingProduct?.origin_region ?? ""
  );
  const [priceInr, setPriceInr] = useState(
    existingProduct ? String(existingProduct.price_inr) : ""
  );
  const [compareAtPriceInr, setCompareAtPriceInr] = useState(
    existingProduct?.compare_at_price_inr
      ? String(existingProduct.compare_at_price_inr)
      : ""
  );
  const [stockQuantity, setStockQuantity] = useState(
    existingProduct ? String(existingProduct.stock_quantity) : "10"
  );
  const [lowStockThreshold, setLowStockThreshold] = useState(
    existingProduct ? String(existingProduct.low_stock_threshold) : "3"
  );
  const [sku, setSku] = useState(existingProduct?.sku ?? "");
  const [images, setImages] = useState<string[]>(existingProduct?.images ?? []);
  const [primaryImage, setPrimaryImage] = useState<string>(
    existingProduct?.primary_image_url ?? existingProduct?.images?.[0] ?? ""
  );
  const [isActive, setIsActive] = useState(
    existingProduct ? existingProduct.is_active : true
  );
  const [uploadingImages, setUploadingImages] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [queuedTranslations, setQueuedTranslations] = useState<
    QueuedTranslationEntry[]
  >([]);

  const applyAiDraft = useCallback(
    (draft: ProductDraftPayload) => {
      if (draft.title) setTitle(draft.title);
      if (draft.title_hi) setTitleHi(draft.title_hi);
      if (draft.category_id && categories.some((c) => c.id === draft.category_id)) {
        setCategoryId(draft.category_id);
      }
      if (draft.short_description) setShortDescription(draft.short_description);
      if (draft.description) setDescription(draft.description);
      if (draft.craft_story) setCraftStory(draft.craft_story);
      if (draft.materials) setMaterials(draft.materials);
      if (draft.origin_region) setOriginRegion(draft.origin_region);
      if (draft.dimensions) setDimensions(draft.dimensions);
      if (draft.care_instructions) setCareInstructions(draft.care_instructions);
      if (draft.price_inr) setPriceInr(String(draft.price_inr));
      if (draft.stock_quantity) setStockQuantity(String(draft.stock_quantity));
    },
    [categories]
  );

  useEffect(() => {
    if (existingProduct) return;
    let active = true;
    const loadDraft = async () => {
      await Promise.resolve();
      if (!active) return;
      try {
        const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
        if (raw) {
          const draft = JSON.parse(raw) as ProductDraftPayload;
          applyAiDraft(draft);
          window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
          showToast(
            "AI draft loaded for your review. Please verify all fields before publishing.",
            "info"
          );
        }
      } catch {
        // Ignore storage read errors
      }
    };
    void loadDraft();
    return () => {
      active = false;
    };
  }, [applyAiDraft, existingProduct, showToast]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setUploadingImages(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const url = await uploadImageToBucket(
          file,
          "product-images",
          userId,
          "product"
        );
        uploaded.push(url);
      }
      const nextImages = [...images, ...uploaded];
      setImages(nextImages);
      if (!primaryImage && nextImages[0]) {
        setPrimaryImage(nextImages[0]);
      }
      showToast(`${uploaded.length} image(s) uploaded.`, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Upload failed.", "error");
    } finally {
      setUploadingImages(false);
    }
  };

  const removeImage = (url: string) => {
    const next = images.filter((img) => img !== url);
    setImages(next);
    if (primaryImage === url) {
      setPrimaryImage(next[0] ?? "");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId) {
      showToast("Please select a craft category.", "error");
      return;
    }
    const price = Number(priceInr);
    const compareAt = compareAtPriceInr ? Number(compareAtPriceInr) : null;
    if (Number.isNaN(price) || price <= 0) {
      showToast("Please enter a valid positive price in INR.", "error");
      return;
    }
    if (compareAt !== null && compareAt < price) {
      showToast(
        "Compare-at price must be greater than or equal to selling price.",
        "error"
      );
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const payload: Record<string, unknown> = {
        artisan_id: artisanId,
        category_id: categoryId,
        title: title.trim(),
        title_hi: titleHi.trim() || null,
        short_description: shortDescription.trim(),
        description: description.trim(),
        craft_story: craftStory.trim(),
        materials: materials.trim(),
        dimensions: dimensions.trim() || null,
        care_instructions: careInstructions.trim() || null,
        origin_region: originRegion.trim() || null,
        price_inr: price,
        compare_at_price_inr: compareAt,
        stock_quantity: Math.max(0, Math.floor(Number(stockQuantity) || 0)),
        low_stock_threshold: Math.max(
          0,
          Math.floor(Number(lowStockThreshold) || 0)
        ),
        sku: sku.trim() || null,
        images,
        primary_image_url: primaryImage || images[0] || null,
        is_active: isActive,
      };

      if (existingProduct) {
        if (existingProduct.moderation_status === "rejected") {
          payload.moderation_status = "pending";
        }
        const { error } = await supabase
          .from("products")
          .update(payload)
          .eq("id", existingProduct.id);
        if (error) throw error;
        showToast("Product updated successfully.", "success");
      } else {
        payload.slug = slugify(title, true);
        const { data: inserted, error } = await supabase
          .from("products")
          .insert(payload)
          .select("id")
          .single();
        if (error) throw error;

        if (inserted?.id && queuedTranslations.length > 0) {
          for (const tr of queuedTranslations) {
            await supabase.from("product_translations").upsert(
              {
                product_id: inserted.id,
                locale: tr.locale,
                source_locale: tr.sourceLocale,
                title: tr.title,
                short_description: tr.short_description,
                description: tr.description,
                craft_story: tr.craft_story,
                materials: tr.materials || null,
                care_instructions: tr.care_instructions || null,
                is_ai_generated: tr.isAiGenerated,
                ai_provider: tr.aiProvider,
                is_edited_by_seller: tr.isEditedBySeller,
                updated_by: userId,
              },
              { onConflict: "product_id,locale" }
            );
          }
        }

        showToast(
          "Product created and submitted for admin moderation!",
          "success"
        );
      }

      router.push("/seller/products");
      router.refresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save product.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-border-warm bg-surface p-6 sm:p-8 space-y-6"
    >
      <div className="flex items-center justify-between pb-4 border-b border-border-warm">
        <Link
          href="/seller/products"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Products
        </Link>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-earthy">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="accent-terracotta"
          />
          Active Listing
        </label>
      </div>

      <SellerVoiceDraftPanel onApplyDraft={applyAiDraft} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Product Title (English) *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Hand-Painted Jaipur Blue Pottery Vase"
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Product Title (Hindi - Optional)
          </label>
          <input
            type="text"
            value={titleHi}
            onChange={(e) => setTitleHi(e.target.value)}
            placeholder="जयपुर ब्लू पॉटरी हस्तनिर्मित फूलदान"
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Craft Category *
          </label>
          <select
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Origin Region / Cluster
          </label>
          <input
            type="text"
            value={originRegion}
            onChange={(e) => setOriginRegion(e.target.value)}
            placeholder="Jaipur, Rajasthan"
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-earthy mb-1">
            Short Summary
          </label>
          <input
            type="text"
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="Kiln-fired quartz clay vase glazed with natural cobalt and turquoise oxides"
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-earthy mb-1">
            Detailed Description *
          </label>
          <textarea
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-earthy mb-1">
            Craft Story &amp; Heritage Context
          </label>
          <textarea
            rows={3}
            value={craftStory}
            onChange={(e) => setCraftStory(e.target.value)}
            placeholder="Tell patrons how this piece is crafted in your workshop..."
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Materials Used
          </label>
          <input
            type="text"
            value={materials}
            onChange={(e) => setMaterials(e.target.value)}
            placeholder="Quartz stone powder, multani mitti, natural glaze"
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Dimensions / Weight
          </label>
          <input
            type="text"
            value={dimensions}
            onChange={(e) => setDimensions(e.target.value)}
            placeholder="24 cm × 12 cm · 850 g"
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-earthy mb-1">
            Care Instructions
          </label>
          <input
            type="text"
            value={careInstructions}
            onChange={(e) => setCareInstructions(e.target.value)}
            placeholder="Wipe gently with a soft dry cloth; avoid abrasive detergents."
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Selling Price (INR ₹) *
          </label>
          <input
            type="number"
            min={1}
            step="1"
            required
            value={priceInr}
            onChange={(e) => setPriceInr(e.target.value)}
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Compare-at Price (INR ₹ - Optional)
          </label>
          <input
            type="number"
            min={1}
            step="1"
            value={compareAtPriceInr}
            onChange={(e) => setCompareAtPriceInr(e.target.value)}
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Stock Quantity *
          </label>
          <input
            type="number"
            min={0}
            required
            value={stockQuantity}
            onChange={(e) => setStockQuantity(e.target.value)}
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Low Stock Alert Threshold
          </label>
          <input
            type="number"
            min={0}
            value={lowStockThreshold}
            onChange={(e) => setLowStockThreshold(e.target.value)}
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            SKU (Optional)
          </label>
          <input
            type="text"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            placeholder="HK-JBP-001"
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>
      </div>

      {/* Product Image Upload */}
      <div className="space-y-3 pt-2 border-t border-border-warm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-earthy">Product Images</p>
            <p className="text-xs text-clay">
              Upload up to 5 MB per photo (JPG, PNG, WebP, AVIF). Click star to
              choose the primary cover photo.
            </p>
          </div>
          <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-cream px-4 py-2 text-xs font-semibold text-earthy hover:border-terracotta">
            <Upload className="h-3.5 w-3.5" />
            {uploadingImages ? "Uploading..." : "Upload Photos"}
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleImageUpload}
              className="sr-only"
            />
          </label>
        </div>

        {images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {images.map((url, idx) => {
              const isPrimary = primaryImage === url;
              return (
                <div
                  key={`${url}-${idx}`}
                  className={`relative aspect-square rounded-2xl overflow-hidden border-2 ${
                    isPrimary ? "border-terracotta" : "border-border-warm"
                  }`}
                >
                  <Image
                    src={url}
                    alt={`Product upload ${idx + 1}`}
                    fill
                    sizes="160px"
                    className="object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setPrimaryImage(url)}
                    title="Set as primary image"
                    className={`absolute top-2 left-2 rounded-full p-1 ${
                      isPrimary
                        ? "bg-terracotta text-white"
                        : "bg-cream/90 text-earthy"
                    }`}
                  >
                    <Star className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(url)}
                    title="Remove image"
                    className="absolute top-2 right-2 rounded-full bg-espresso/80 p-1 text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <SellerTranslationsPanel
        productId={existingProduct?.id}
        sourceFields={{
          title,
          short_description: shortDescription,
          description,
          craft_story: craftStory,
          materials,
          care_instructions: careInstructions,
        }}
        onQueueTranslationsChange={setQueuedTranslations}
      />

      <div className="pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-full bg-terracotta px-8 py-3 text-sm font-semibold text-white hover:bg-terracotta-dark transition disabled:opacity-60"
        >
          {submitting
            ? "Saving..."
            : existingProduct
            ? "Save Product Changes"
            : "Publish Product for Review"}
        </button>
      </div>
    </form>
  );
}
