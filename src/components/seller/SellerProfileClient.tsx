"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Upload, ExternalLink } from "lucide-react";
import type { ArtisanProfile } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { uploadImageToBucket } from "@/lib/storage/upload";
import { useToast } from "@/components/ui/ToastProvider";

export function SellerProfileClient({
  artisan,
}: {
  artisan: ArtisanProfile;
}) {
  const { showToast } = useToast();

  const [studioName, setStudioName] = useState(artisan.studio_name);
  const [craftSpecialization, setCraftSpecialization] = useState(
    artisan.craft_specialization
  );
  const [locationCity, setLocationCity] = useState(artisan.location_city);
  const [locationState, setLocationState] = useState(artisan.location_state);
  const [yearsOfExperience, setYearsOfExperience] = useState(
    artisan.years_of_experience
  );
  const [heritageTechnique, setHeritageTechnique] = useState(
    artisan.heritage_technique ?? ""
  );
  const [biography, setBiography] = useState(artisan.biography);
  const [story, setStory] = useState(artisan.story);
  const [storyHi, setStoryHi] = useState(artisan.story_hi ?? "");
  const [avatarUrl, setAvatarUrl] = useState(artisan.avatar_url ?? "");
  const [bannerUrl, setBannerUrl] = useState(artisan.banner_url ?? "");
  const [uploading, setUploading] = useState<"avatar" | "banner" | null>(null);
  const [saving, setSaving] = useState(false);

  const handleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: "avatar" | "banner"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(kind);
    try {
      const url = await uploadImageToBucket(
        file,
        "artisan-media",
        artisan.user_id,
        kind
      );
      if (kind === "avatar") setAvatarUrl(url);
      else setBannerUrl(url);
      showToast("Studio image uploaded.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Upload failed.", "error");
    } finally {
      setUploading(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("artisan_profiles")
        .update({
          studio_name: studioName.trim(),
          craft_specialization: craftSpecialization.trim(),
          location_city: locationCity.trim(),
          location_state: locationState.trim(),
          years_of_experience: Number(yearsOfExperience),
          heritage_technique: heritageTechnique.trim() || null,
          biography: biography.trim(),
          story: story.trim(),
          story_hi: storyHi.trim() || null,
          avatar_url: avatarUrl || null,
          banner_url: bannerUrl || null,
        })
        .eq("id", artisan.id);
      if (error) throw error;
      showToast("Artisan studio profile updated.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save profile.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="rounded-3xl border border-border-warm bg-surface p-6 sm:p-8 space-y-6"
    >
      <div className="flex items-center justify-between pb-4 border-b border-border-warm">
        <p className="text-sm text-clay">
          Update your studio biography, heritage story, and workshop photography.
        </p>
        <Link
          href={`/artisans/${artisan.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta hover:underline"
        >
          View Public Studio <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Studio Name *
          </label>
          <input
            type="text"
            required
            value={studioName}
            onChange={(e) => setStudioName(e.target.value)}
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Craft Specialization *
          </label>
          <input
            type="text"
            required
            value={craftSpecialization}
            onChange={(e) => setCraftSpecialization(e.target.value)}
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            City / Cluster *
          </label>
          <input
            type="text"
            required
            value={locationCity}
            onChange={(e) => setLocationCity(e.target.value)}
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
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Years of Experience
          </label>
          <input
            type="number"
            min={0}
            max={100}
            value={yearsOfExperience}
            onChange={(e) => setYearsOfExperience(Number(e.target.value))}
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Signature Heritage Technique
          </label>
          <input
            type="text"
            value={heritageTechnique}
            onChange={(e) => setHeritageTechnique(e.target.value)}
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-earthy mb-1">
            Studio Biography *
          </label>
          <textarea
            rows={3}
            required
            value={biography}
            onChange={(e) => setBiography(e.target.value)}
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-earthy mb-1">
            Craft Story (English)
          </label>
          <textarea
            rows={4}
            value={story}
            onChange={(e) => setStory(e.target.value)}
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-earthy mb-1">
            Craft Story (Hindi - Optional)
          </label>
          <textarea
            rows={3}
            value={storyHi}
            onChange={(e) => setStoryHi(e.target.value)}
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-earthy mb-2">
            Studio Portrait
          </label>
          <div className="flex items-center gap-3">
            {avatarUrl && (
              <div className="relative h-14 w-14 rounded-full overflow-hidden border border-border-warm">
                <Image
                  src={avatarUrl}
                  alt="Avatar"
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              </div>
            )}
            <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-full border border-border-warm px-4 py-2 text-xs font-medium text-earthy hover:border-terracotta">
              <Upload className="h-3.5 w-3.5" />
              {uploading === "avatar" ? "Uploading..." : "Change Portrait"}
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
            Workshop Banner
          </label>
          <div className="flex items-center gap-3">
            {bannerUrl && (
              <div className="relative h-14 w-24 rounded-xl overflow-hidden border border-border-warm">
                <Image
                  src={bannerUrl}
                  alt="Banner"
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </div>
            )}
            <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-full border border-border-warm px-4 py-2 text-xs font-medium text-earthy hover:border-terracotta">
              <Upload className="h-3.5 w-3.5" />
              {uploading === "banner" ? "Uploading..." : "Change Banner"}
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
        disabled={saving}
        className="rounded-full bg-terracotta px-7 py-3 text-sm font-semibold text-white hover:bg-terracotta-dark transition disabled:opacity-60"
      >
        {saving ? "Saving..." : "Save Studio Profile"}
      </button>
    </form>
  );
}
