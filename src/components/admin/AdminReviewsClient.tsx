"use client";

import React, { useState } from "react";
import { Check, EyeOff, Trash2 } from "lucide-react";
import type { ProductReview, ReviewStatus } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/ToastProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { StarRating } from "@/components/ui/StarRating";
import { EmptyState } from "@/components/ui/EmptyState";

export function AdminReviewsClient({
  initialReviews,
}: {
  initialReviews: ProductReview[];
}) {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState<ProductReview[]>(initialReviews);
  const [busyId, setBusyId] = useState<string | null>(null);

  const setStatus = async (review: ProductReview, status: ReviewStatus) => {
    setBusyId(review.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("product_reviews")
        .update({ status })
        .eq("id", review.id);
      if (error) throw error;
      setReviews((prev) =>
        prev.map((r) => (r.id === review.id ? { ...r, status } : r))
      );
      showToast(`Review set to ${status}.`, "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to moderate review.",
        "error"
      );
    } finally {
      setBusyId(null);
    }
  };

  const deleteReview = async (review: ProductReview) => {
    if (!window.confirm("Permanently delete this review?")) return;
    setBusyId(review.id);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("product_reviews")
        .delete()
        .eq("id", review.id);
      if (error) throw error;
      setReviews((prev) => prev.filter((r) => r.id !== review.id));
      showToast("Review deleted.", "info");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to delete review.",
        "error"
      );
    } finally {
      setBusyId(null);
    }
  };

  if (reviews.length === 0) {
    return (
      <EmptyState
        title="No product reviews yet"
        description="Customer reviews will appear here for moderation."
      />
    );
  }

  return (
    <div className="space-y-4">
      {reviews.map((rev) => (
        <div
          key={rev.id}
          className="rounded-3xl border border-border-warm bg-surface p-5 space-y-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-semibold text-earthy">
                {rev.product?.title || "Product"} ·{" "}
                <span className="font-normal text-clay">
                  by {rev.profile?.full_name || "Patron"}
                </span>
              </p>
              <div className="mt-1 flex items-center gap-3">
                <StarRating rating={rev.rating} />
                <StatusBadge status={rev.status} />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busyId === rev.id}
                onClick={() => setStatus(rev, "published")}
                className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
              >
                <Check className="h-3.5 w-3.5" />
                Publish
              </button>
              <button
                type="button"
                disabled={busyId === rev.id}
                onClick={() => setStatus(rev, "hidden")}
                className="inline-flex items-center gap-1 rounded-full border border-border-warm px-3 py-1.5 text-xs font-semibold text-clay"
              >
                <EyeOff className="h-3.5 w-3.5" />
                Hide
              </button>
              <button
                type="button"
                disabled={busyId === rev.id}
                onClick={() => deleteReview(rev)}
                className="inline-flex items-center gap-1 rounded-full border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          </div>

          {rev.title && (
            <p className="font-serif text-lg font-semibold text-earthy">
              {rev.title}
            </p>
          )}
          <p className="text-sm text-espresso/85">{rev.comment}</p>
        </div>
      ))}
    </div>
  );
}
