"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  RotateCcw,
  Trash2,
  UploadCloud,
  UserRound,
} from "lucide-react";
import type { FounderProfile } from "@/types/database";
import { DEFAULT_FOUNDER_PROFILE } from "@/lib/founder-defaults";
import { uploadImageToBucket } from "@/lib/storage/upload";
import { useToast } from "@/components/ui/ToastProvider";

export function AdminFounderClient({
  initialFounder,
  adminUserId,
}: {
  initialFounder: FounderProfile;
  adminUserId: string;
}) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(initialFounder.name);
  const [roleTitle, setRoleTitle] = useState(initialFounder.role_title);
  const [subtitle, setSubtitle] = useState(initialFounder.subtitle);
  const [headline, setHeadline] = useState(initialFounder.headline);
  const [bio, setBio] = useState(initialFounder.bio);
  const [inspiration, setInspiration] = useState(initialFounder.inspiration);
  const [vision, setVision] = useState(initialFounder.vision);
  const [personalMessage, setPersonalMessage] = useState(
    initialFounder.personal_message
  );
  const [focusTagsText, setFocusTagsText] = useState(
    initialFounder.focus_tags.join(", ")
  );
  const [portraitUrl, setPortraitUrl] = useState<string>(
    initialFounder.portrait_url ?? ""
  );

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handlePhotoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setSavedNotice(false);
    try {
      const publicUrl = await uploadImageToBucket(
        file,
        "artisan-media",
        adminUserId,
        "founder-portrait"
      );
      setPortraitUrl(publicUrl);
      showToast(
        "Founder portrait uploaded. Click Save Founder Profile to publish it.",
        "success"
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to upload image.",
        "error"
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleRemovePhoto = () => {
    setPortraitUrl("");
    setSavedNotice(false);
    showToast(
      "Portrait cleared. Click Save Founder Profile to show the editable placeholder.",
      "info"
    );
  };

  const handleResetDefaults = () => {
    setName(DEFAULT_FOUNDER_PROFILE.name);
    setRoleTitle(DEFAULT_FOUNDER_PROFILE.role_title);
    setSubtitle(DEFAULT_FOUNDER_PROFILE.subtitle);
    setHeadline(DEFAULT_FOUNDER_PROFILE.headline);
    setBio(DEFAULT_FOUNDER_PROFILE.bio);
    setInspiration(DEFAULT_FOUNDER_PROFILE.inspiration);
    setVision(DEFAULT_FOUNDER_PROFILE.vision);
    setPersonalMessage(DEFAULT_FOUNDER_PROFILE.personal_message);
    setFocusTagsText(DEFAULT_FOUNDER_PROFILE.focus_tags.join(", "));
    setSavedNotice(false);
    showToast("Loaded default founder copy (photo kept unless cleared).", "info");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      const parsedTags = focusTagsText
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);

      const res = await fetch("/api/admin/founder", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          role_title: roleTitle,
          subtitle,
          headline,
          bio,
          inspiration,
          vision,
          personal_message: personalMessage,
          focus_tags: parsedTags,
          portrait_url: portraitUrl.trim() ? portraitUrl.trim() : null,
        }),
      });

      const data = (await res.json()) as {
        founder?: FounderProfile;
        error?: string;
      };

      if (!res.ok || data.error) {
        throw new Error(data.error || "Failed to update Founder section.");
      }

      if (data.founder) {
        setPortraitUrl(data.founder.portrait_url ?? "");
      }
      setSavedNotice(true);
      showToast("Founder profile saved and live on /about!", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save Founder profile.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Portrait Preview & Upload Controls */}
        <div className="lg:col-span-4 rounded-3xl border border-border-warm bg-surface p-6 space-y-5 shadow-sm">
          <div className="space-y-1">
            <h2 className="font-serif text-2xl font-bold text-earthy">
              Founder Portrait
            </h2>
            <p className="text-xs text-clay leading-relaxed">
              Upload a portrait photo (JPG, PNG, WebP, or AVIF under 5 MB) or
              leave empty to display the built-in jharokha placeholder frame.
            </p>
          </div>

          <div className="mx-auto w-52 aspect-[4/5] rounded-t-full rounded-b-3xl border-2 border-ochre/65 bg-maroon-dark p-2 shadow-lg">
            {portraitUrl.trim() ? (
              <div className="relative h-full w-full overflow-hidden rounded-t-full rounded-b-2xl">
                <Image
                  src={portraitUrl.trim()}
                  alt={`${name || "Founder"} portrait preview`}
                  fill
                  sizes="208px"
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="h-full w-full rounded-t-full rounded-b-2xl border border-ochre/30 bg-gradient-to-b from-maroon to-espresso flex flex-col items-center justify-center px-4 text-center text-cream space-y-2">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-ochre/50 bg-ochre/15 text-ochre">
                  <UserRound className="h-8 w-8" />
                </div>
                <span className="font-serif text-2xl font-bold tracking-widest">
                  {name
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((p) => p[0]?.toUpperCase() ?? "")
                    .join("") || "BY"}
                </span>
                <p className="text-[11px] text-ochre/90">
                  Portrait Placeholder Active
                </p>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handlePhotoUpload}
              className="hidden"
              id="founder-portrait-upload"
            />

            <div className="flex flex-wrap gap-2">
              <label
                htmlFor="founder-portrait-upload"
                className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-terracotta px-4 py-2.5 text-xs font-semibold text-white hover:bg-terracotta-dark transition cursor-pointer ${
                  uploading ? "opacity-60 pointer-events-none" : ""
                }`}
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <UploadCloud className="h-4 w-4" />
                    Upload Photo
                  </>
                )}
              </label>

              {portraitUrl.trim() && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              )}
            </div>

            <div>
              <label
                htmlFor="founder-portrait-url"
                className="block text-xs font-medium text-earthy mb-1"
              >
                Or Paste Image URL / Path
              </label>
              <input
                id="founder-portrait-url"
                type="text"
                value={portraitUrl}
                onChange={(e) => {
                  setPortraitUrl(e.target.value);
                  setSavedNotice(false);
                }}
                placeholder="https://... or /images/founder.jpg"
                className="w-full rounded-xl border border-border-warm bg-cream/60 px-3 py-2 text-xs text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-border-warm flex items-center justify-between text-xs">
            <Link
              href="/about#founder"
              target="_blank"
              className="inline-flex items-center gap-1.5 font-semibold text-maroon hover:text-terracotta transition"
            >
              View Live on /about#founder
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Right: Founder Details & Storytelling Fields */}
        <div className="lg:col-span-8 rounded-3xl border border-border-warm bg-surface p-6 sm:p-8 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-warm pb-4">
            <div>
              <h2 className="font-serif text-2xl font-bold text-earthy">
                Founder Story &amp; Profile Copy
              </h2>
              <p className="text-xs text-clay">
                Changes saved here immediately update the Founder section on{" "}
                <code>/about#founder</code>.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-full border border-border-warm px-3.5 py-1.5 text-xs font-medium text-earthy hover:border-terracotta transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Default Text
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="founder-name"
                className="block text-xs font-semibold text-earthy mb-1"
              >
                Founder Name *
              </label>
              <input
                id="founder-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-border-warm bg-cream/50 px-3.5 py-2.5 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta"
              />
            </div>

            <div>
              <label
                htmlFor="founder-role"
                className="block text-xs font-semibold text-earthy mb-1"
              >
                Role &amp; Title *
              </label>
              <input
                id="founder-role"
                type="text"
                required
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="w-full rounded-xl border border-border-warm bg-cream/50 px-3.5 py-2.5 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta"
              />
            </div>

            <div>
              <label
                htmlFor="founder-subtitle"
                className="block text-xs font-semibold text-earthy mb-1"
              >
                Eyebrow / Focus Subtitle
              </label>
              <input
                id="founder-subtitle"
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full rounded-xl border border-border-warm bg-cream/50 px-3.5 py-2.5 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta"
              />
            </div>

            <div>
              <label
                htmlFor="founder-tags"
                className="block text-xs font-semibold text-earthy mb-1"
              >
                Focus Badges (comma-separated)
              </label>
              <input
                id="founder-tags"
                type="text"
                value={focusTagsText}
                onChange={(e) => setFocusTagsText(e.target.value)}
                placeholder="Coding, Robotics, Innovation"
                className="w-full rounded-xl border border-border-warm bg-cream/50 px-3.5 py-2.5 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="founder-headline"
              className="block text-xs font-semibold text-earthy mb-1"
            >
              Section Headline
            </label>
            <input
              id="founder-headline"
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3.5 py-2.5 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta"
            />
          </div>

          <div>
            <label
              htmlFor="founder-bio"
              className="block text-xs font-semibold text-earthy mb-1"
            >
              Short Founder Story
            </label>
            <textarea
              id="founder-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3.5 py-2.5 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="founder-inspiration"
                className="block text-xs font-semibold text-earthy mb-1"
              >
                Inspiration Behind HASTKALA
              </label>
              <textarea
                id="founder-inspiration"
                rows={4}
                value={inspiration}
                onChange={(e) => setInspiration(e.target.value)}
                className="w-full rounded-xl border border-border-warm bg-cream/50 px-3.5 py-2.5 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta"
              />
            </div>

            <div>
              <label
                htmlFor="founder-vision"
                className="block text-xs font-semibold text-earthy mb-1"
              >
                Vision for the Project
              </label>
              <textarea
                id="founder-vision"
                rows={4}
                value={vision}
                onChange={(e) => setVision(e.target.value)}
                className="w-full rounded-xl border border-border-warm bg-cream/50 px-3.5 py-2.5 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="founder-message"
              className="block text-xs font-semibold text-earthy mb-1"
            >
              Founder&apos;s Personal Message
            </label>
            <textarea
              id="founder-message"
              rows={3}
              value={personalMessage}
              onChange={(e) => setPersonalMessage(e.target.value)}
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3.5 py-2.5 text-sm text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta"
            />
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
            {savedNotice ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage">
                <CheckCircle2 className="h-4 w-4" />
                Saved &amp; published to About HASTKALA.
              </span>
            ) : (
              <span className="text-xs text-clay">
                Remember to click Save after uploading or editing details.
              </span>
            )}

            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-2 rounded-full bg-maroon px-6 py-3 text-sm font-semibold text-white hover:bg-maroon-dark transition disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving Changes...
                </>
              ) : (
                "Save Founder Profile"
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
