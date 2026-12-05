"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Sparkles, Upload, ArrowRight, CheckCircle2, AlertTriangle } from "lucide-react";
import type { ArtisanProfile } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { uploadImageToBucket } from "@/lib/storage/upload";
import { slugify } from "@/lib/slug";
import { useToast } from "@/components/ui/ToastProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";

const SPECIALIZATIONS = [
  "Pottery & Ceramics",
  "Textiles & Handloom",
  "Home Decor & Brassware",
  "Handcrafted Jewellery",
  "Folk & Heritage Paintings",
  "Woodcraft & Carving",
];

export function OnboardingClient({
  userId,
  existingApplication,
}: {
  userId: string;
  existingApplication: ArtisanProfile | null;
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [application, setApplication] = useState<ArtisanProfile | null>(
    existingApplication
  );
  const [studioName, setStudioName] = useState(
    existingApplication?.studio_name ?? ""
  );
  const [craftSpecialization, setCraftSpecialization] = useState(
    existingApplication?.craft_specialization ?? SPECIALIZATIONS[0]
  );
  const [locationCity, setLocationCity] = useState(
    existingApplication?.location_city ?? ""
  );
  const [locationState, setLocationState] = useState(
    existingApplication?.location_state ?? ""
  );
  const [yearsOfExperience, setYearsOfExperience] = useState(
    existingApplication?.years_of_experience ?? 5
  );
  const [biography, setBiography] = useState(
    existingApplication?.biography ?? ""
  );
  const [story, setStory] = useState(existingApplication?.story ?? "");
  const [heritageTechnique, setHeritageTechnique] = useState(
    existingApplication?.heritage_technique ?? ""
  );
  const [avatarUrl, setAvatarUrl] = useState(
    existingApplication?.avatar_url ?? ""
  );
  const [bannerUrl, setBannerUrl] = useState(
    existingApplication?.banner_url ?? ""
  );
  const [uploading, setUploading] = useState<"avatar" | "banner" | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: "avatar" | "banner"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(kind);
    try {
      const url = await uploadImageToBucket(file, "artisan-media", userId, kind);
      if (kind === "avatar") setAvatarUrl(url);
      else setBannerUrl(url);
      showToast("Workshop image uploaded.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Upload failed.", "error");
    } finally {
      setUploading(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const supabase = createClient();

      if (application) {
        const updatePayload: Record<string, unknown> = {
          studio_name: studioName.trim(),
          craft_specialization: craftSpecialization.trim(),
          location_city: locationCity.trim(),
          location_state: locationState.trim(),
          years_of_experience: Number(yearsOfExperience),
          biography: biography.trim(),
          story: story.trim(),
          heritage_technique: heritageTechnique.trim() || null,
          avatar_url: avatarUrl || null,
          banner_url: bannerUrl || null,
        };
        if (application.application_status === "rejected") {
          updatePayload.application_status = "pending";
        }
        const { data, error } = await supabase
          .from("artisan_profiles")
          .update(updatePayload)
          .eq("id", application.id)
          .select("*")
          .single();
        if (error) throw error;
        setApplication(data as ArtisanProfile);
        showToast("Artisan application updated and submitted for review.", "success");
      } else {
        const { data, error } = await supabase
          .from("artisan_profiles")
          .insert({
            user_id: userId,
            studio_name: studioName.trim(),
            slug: slugify(studioName, true),
            craft_specialization: craftSpecialization.trim(),
            location_city: locationCity.trim(),
            location_state: locationState.trim(),
            years_of_experience: Number(yearsOfExperience),
            biography: biography.trim(),
            story: story.trim(),
            heritage_technique: heritageTechnique.trim() || null,
            avatar_url: avatarUrl || null,
            banner_url: bannerUrl || null,
          })
          .select("*")
          .single();
        if (error) throw error;
        setApplication(data as ArtisanProfile);
        showToast("Application submitted! Our curation team will review it.", "success");
      }
      router.refresh();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to submit application.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
          Artisan Onboarding
        </p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-earthy">
          Share Your Craft with India
        </h1>
        <p className="mt-2 text-sm text-clay leading-relaxed">
          Apply to open your verified artisan studio on HASTKALA. Once approved
          by our curation team, you can publish products, upload photography,
          and manage orders directly.
        </p>
      </div>

      {application && (
        <div className="rounded-2xl border border-border-warm bg-surface p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-earthy">
                Application Status:
              </span>
              <StatusBadge status={application.application_status} />
            </div>
            {application.application_status === "approved" && (
              <Link
                href="/seller"
                className="inline-flex items-center gap-1.5 rounded-full bg-terracotta px-5 py-2 text-xs font-semibold text-white hover:bg-terracotta-dark transition"
              >
                Open Seller Studio <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {application.application_status === "pending" && (
            <p className="text-xs text-clay flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-ochre shrink-0" />
              Your studio application is under review. You can refine your craft
              story below while waiting.
            </p>
          )}

          {application.application_status === "approved" && (
            <p className="text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              Your studio &ldquo;{application.studio_name}&rdquo; is approved! Manage
              your profile anytime from the Seller Studio.
            </p>
          )}

          {(application.application_status === "rejected" ||
            application.application_status === "suspended") && (
            <p className="text-xs text-rose-800 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
              {application.rejection_reason ||
                "Your application requires updates before approval. Edit the details below and resubmit."}
            </p>
          )}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-border-warm bg-surface p-6 sm:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-earthy mb-1">
              Studio / Workshop Name *
            </label>
            <input
              type="text"
              required
              value={studioName}
              onChange={(e) => setStudioName(e.target.value)}
              placeholder="Kumbharwada Terracotta Collective"
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-earthy mb-1">
              Craft Specialization *
            </label>
            <select
              value={craftSpecialization}
              onChange={(e) => setCraftSpecialization(e.target.value)}
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
            >
              {SPECIALIZATIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-earthy mb-1">
              Years of Experience *
            </label>
            <input
              type="number"
              min={0}
              max={100}
              required
              value={yearsOfExperience}
              onChange={(e) => setYearsOfExperience(Number(e.target.value))}
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-earthy mb-1">
              City / Village / Cluster *
            </label>
            <input
              type="text"
              required
              value={locationCity}
              onChange={(e) => setLocationCity(e.target.value)}
              placeholder="Jaipur"
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-earthy mb-1">
              State *
            </label>
            <input
              type="text"
              required
              value={locationState}
              onChange={(e) => setLocationState(e.target.value)}
              placeholder="Rajasthan"
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-earthy mb-1">
              Heritage Technique / Lineage
            </label>
            <input
              type="text"
              value={heritageTechnique}
              onChange={(e) => setHeritageTechnique(e.target.value)}
              placeholder="e.g., Glazed Quartz Blue Pottery fired at 850°C"
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-earthy mb-1">
              Artisan Biography *
            </label>
            <textarea
              rows={3}
              required
              value={biography}
              onChange={(e) => setBiography(e.target.value)}
              placeholder="Introduce yourself, your family workshop, and your craft journey..."
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-earthy mb-1">
              Craft Storytelling (Materials, Process &amp; Cultural Roots)
            </label>
            <textarea
              rows={4}
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder="Describe how each piece takes shape in your studio..."
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-earthy mb-2">
              Artisan Portrait / Logo
            </label>
            <div className="flex items-center gap-3">
              {avatarUrl && (
                <div className="relative h-12 w-12 rounded-full overflow-hidden border border-border-warm">
                  <Image
                    src={avatarUrl}
                    alt="Studio avatar"
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </div>
              )}
              <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-full border border-border-warm px-4 py-2 text-xs font-medium text-earthy hover:border-terracotta">
                <Upload className="h-3.5 w-3.5" />
                {uploading === "avatar" ? "Uploading..." : "Upload Portrait"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => handleUpload(e, "avatar")}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-earthy mb-2">
              Workshop Banner Photo
            </label>
            <div className="flex items-center gap-3">
              {bannerUrl && (
                <div className="relative h-12 w-20 rounded-lg overflow-hidden border border-border-warm">
                  <Image
                    src={bannerUrl}
                    alt="Studio banner"
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </div>
              )}
              <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-full border border-border-warm px-4 py-2 text-xs font-medium text-earthy hover:border-terracotta">
                <Upload className="h-3.5 w-3.5" />
                {uploading === "banner" ? "Uploading..." : "Upload Banner"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => handleUpload(e, "banner")}
                  className="sr-only"
                />
              </label>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-full bg-terracotta px-7 py-3 text-sm font-semibold text-white hover:bg-terracotta-dark transition disabled:opacity-60"
        >
          {submitting
            ? "Submitting..."
            : application
            ? application.application_status === "rejected"
              ? "Resubmit Application"
              : "Update Application Details"
            : "Submit Artisan Application"}
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
