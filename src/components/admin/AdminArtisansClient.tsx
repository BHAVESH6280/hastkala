"use client";

import React, { useState } from "react";
import { Check, X, BadgeCheck, PauseCircle } from "lucide-react";
import type { ArtisanApplicationStatus, ArtisanProfile } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/ToastProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";

export function AdminArtisansClient({
  initialArtisans,
}: {
  initialArtisans: ArtisanProfile[];
}) {
  const { showToast } = useToast();
  const [artisans, setArtisans] = useState<ArtisanProfile[]>(initialArtisans);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const reviewArtisan = async (
    artisan: ArtisanProfile,
    status: ArtisanApplicationStatus,
    verified: boolean
  ) => {
    setBusyId(artisan.id);
    try {
      const supabase = createClient();
      const reason = reasons[artisan.id]?.trim() || null;
      const { error } = await supabase.rpc("admin_review_artisan", {
        p_artisan_id: artisan.id,
        p_status: status,
        p_reason: reason,
        p_verified: verified,
      });
      if (error) throw error;

      setArtisans((prev) =>
        prev.map((a) =>
          a.id === artisan.id
            ? {
                ...a,
                application_status: status,
                verified_badge: status === "approved" ? verified : false,
                rejection_reason:
                  status === "rejected" || status === "suspended"
                    ? reason
                    : null,
              }
            : a
        )
      );
      showToast(
        `Studio "${artisan.studio_name}" updated to ${status}.`,
        "success"
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to review artisan.",
        "error"
      );
    } finally {
      setBusyId(null);
    }
  };

  if (artisans.length === 0) {
    return (
      <EmptyState
        title="No artisan applications yet"
        description="When craftspeople submit onboarding applications at /artisan/onboarding, they will appear here for verification."
      />
    );
  }

  return (
    <div className="space-y-4">
      {artisans.map((artisan) => (
        <div
          key={artisan.id}
          className="rounded-3xl border border-border-warm bg-surface p-6 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-2xl font-bold text-earthy">
                  {artisan.studio_name}
                </h2>
                <StatusBadge status={artisan.application_status} />
                {artisan.verified_badge && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Verified
                  </span>
                )}
              </div>
              <p className="text-xs text-terracotta font-semibold mt-1">
                {artisan.craft_specialization} · {artisan.location_city},{" "}
                {artisan.location_state} · {artisan.years_of_experience} yrs
              </p>
              <p className="text-xs text-clay mt-0.5">
                Applicant: {artisan.profile?.full_name} ({artisan.profile?.email})
              </p>
            </div>
          </div>

          <p className="text-sm text-espresso/85 leading-relaxed">
            {artisan.biography}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-border-warm">
            <input
              type="text"
              value={reasons[artisan.id] ?? artisan.rejection_reason ?? ""}
              onChange={(e) =>
                setReasons((prev) => ({ ...prev, [artisan.id]: e.target.value }))
              }
              placeholder="Optional note / rejection reason..."
              className="flex-1 min-w-[220px] rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-xs"
            />

            <button
              type="button"
              disabled={busyId === artisan.id}
              onClick={() => reviewArtisan(artisan, "approved", true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition"
            >
              <Check className="h-3.5 w-3.5" />
              Approve &amp; Verify
            </button>

            <button
              type="button"
              disabled={busyId === artisan.id}
              onClick={() => reviewArtisan(artisan, "rejected", false)}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800 transition"
            >
              <X className="h-3.5 w-3.5" />
              Reject
            </button>

            <button
              type="button"
              disabled={busyId === artisan.id}
              onClick={() => reviewArtisan(artisan, "suspended", false)}
              className="inline-flex items-center gap-1.5 rounded-full border border-border-warm px-4 py-2 text-xs font-semibold text-clay hover:text-earthy"
            >
              <PauseCircle className="h-3.5 w-3.5" />
              Suspend
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
