"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  User,
  MapPin,
  Bell,
  Package,
  Store,
  ShieldCheck,
  Trash2,
  Plus,
  LogOut,
  Upload,
  Smartphone,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type {
  Address,
  ArtisanProfile,
  Notification,
  Profile,
} from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { uploadImageToBucket } from "@/lib/storage/upload";
import { useStorefront } from "@/components/providers/StorefrontProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";

function normalizeE164(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, "");
  if (cleaned.startsWith("+")) return cleaned;
  if (/^[6-9]\d{9}$/.test(cleaned)) return `+91${cleaned}`;
  if (/^\d{10,15}$/.test(cleaned)) return `+${cleaned}`;
  return cleaned;
}

export function AccountClient({
  initialProfile,
  initialAddresses,
  initialNotifications,
  artisanProfile,
  isAdmin,
  authPhoneVerified,
}: {
  initialProfile: Profile | null;
  initialAddresses: Address[];
  initialNotifications: Notification[];
  artisanProfile: ArtisanProfile | null;
  isAdmin: boolean;
  authPhoneVerified: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const adminRequiredErr = searchParams.get("error") === "admin_required";

  const { showToast } = useToast();
  const { userId, refreshSessionData, markNotificationRead } = useStorefront();

  const [fullName, setFullName] = useState(initialProfile?.full_name ?? "");
  const [phone, setPhone] = useState(initialProfile?.phone ?? "");
  const [avatarUrl, setAvatarUrl] = useState(initialProfile?.avatar_url ?? "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // SMS phone verification inside Account
  const [smsPhone, setSmsPhone] = useState(initialProfile?.phone ?? "");
  const [smsOtp, setSmsOtp] = useState("");
  const [smsSent, setSmsSent] = useState(false);
  const [smsVerified, setSmsVerified] = useState(authPhoneVerified);
  const [smsBusy, setSmsBusy] = useState(false);

  const [addresses, setAddresses] = useState<Address[]>(initialAddresses);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: "Home",
    full_name: initialProfile?.full_name ?? "",
    phone: initialProfile?.phone ?? "",
    address_line1: "",
    address_line2: "",
    city: "",
    state: "",
    postal_code: "",
    is_default: initialAddresses.length === 0,
  });

  const [notifications, setNotifications] =
    useState<Notification[]>(initialNotifications);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setSavingProfile(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          phone: phone.trim() || null,
          avatar_url: avatarUrl || null,
        })
        .eq("id", userId);
      if (error) throw error;
      await refreshSessionData();
      showToast("Profile updated.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save profile.",
        "error"
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSendPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeE164(smsPhone);
    if (!/^\+\d{10,15}$/.test(normalized)) {
      showToast(
        "Enter a valid 10-digit Indian mobile number or E.164 format (+91...).",
        "error"
      );
      return;
    }

    setSmsBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        phone: normalized,
      });
      if (error) throw error;
      setSmsPhone(normalized);
      setSmsSent(true);
      showToast(`SMS OTP sent to ${normalized}.`, "success");
    } catch (err) {
      showToast(
        err instanceof Error
          ? `${err.message} (Ensure Phone + SMS provider is enabled in Supabase Auth → Providers → Phone.)`
          : "Could not send SMS OTP.",
        "error"
      );
    } finally {
      setSmsBusy(false);
    }
  };

  const handleVerifyPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!smsOtp.trim() || !userId) return;
    setSmsBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.verifyOtp({
        phone: smsPhone,
        token: smsOtp.trim(),
        type: "phone_change",
      });
      if (error) throw error;

      await supabase
        .from("profiles")
        .update({ phone: smsPhone })
        .eq("id", userId);

      setPhone(smsPhone);
      setSmsVerified(true);
      setSmsSent(false);
      setSmsOtp("");
      await refreshSessionData();
      showToast("Mobile number verified via SMS!", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Invalid SMS verification code.",
        "error"
      );
    } finally {
      setSmsBusy(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;
    setUploadingAvatar(true);
    try {
      const url = await uploadImageToBucket(file, "avatars", userId, "avatar");
      setAvatarUrl(url);
      const supabase = createClient();
      await supabase
        .from("profiles")
        .update({ avatar_url: url })
        .eq("id", userId);
      showToast("Profile photo uploaded.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Upload failed.", "error");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("addresses")
        .insert({
          user_id: userId,
          ...addrForm,
          country: "India",
        })
        .select("*")
        .single();
      if (error) throw error;
      const saved = data as Address;
      setAddresses((prev) =>
        saved.is_default
          ? [saved, ...prev.map((a) => ({ ...a, is_default: false }))]
          : [...prev, saved]
      );
      setShowAddAddress(false);
      setAddrForm({
        label: "Home",
        full_name: fullName,
        phone,
        address_line1: "",
        address_line2: "",
        city: "",
        state: "",
        postal_code: "",
        is_default: false,
      });
      showToast("Address saved.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not add address.",
        "error"
      );
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!userId) return;
    const supabase = createClient();
    const { error } = await supabase
      .from("addresses")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) {
      showToast(error.message, "error");
      return;
    }
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    showToast("Address removed.", "info");
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    await refreshSessionData();
    router.push("/");
    router.refresh();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {adminRequiredErr && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-xs text-amber-950 space-y-2"
        >
          <p className="font-bold flex items-center gap-1.5 text-sm">
            <AlertCircle className="h-4 w-4 text-amber-700" />
            Admin Role Required to Access /admin
          </p>
          <p>
            Your account (<code>{initialProfile?.email || userId}</code>) does
            not have the <code>admin</code> role yet. For security, users cannot
            grant themselves admin access from the browser. To promote this
            account as your first admin, run this in the Supabase SQL Editor:
          </p>
          <pre className="rounded-xl bg-espresso text-cream p-3 overflow-x-auto text-[11px]">
{`INSERT INTO public.user_roles (user_id, role)
VALUES ('${userId}', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;`}
          </pre>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
            Patron Account
          </p>
          <h1 className="mt-1 font-serif text-4xl font-bold text-earthy">
            Welcome, {fullName || "Patron"}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/orders"
            className="inline-flex items-center gap-2 rounded-full border border-border-warm bg-surface px-4 py-2 text-xs font-semibold text-earthy hover:border-terracotta"
          >
            <Package className="h-4 w-4 text-terracotta" />
            My Orders
          </Link>

          {artisanProfile?.application_status === "approved" ? (
            <Link
              href="/seller"
              className="inline-flex items-center gap-2 rounded-full bg-earthy px-4 py-2 text-xs font-semibold text-cream hover:bg-terracotta transition"
            >
              <Store className="h-4 w-4" />
              Seller Studio
            </Link>
          ) : (
            <Link
              href="/artisan/onboarding"
              className="inline-flex items-center gap-2 rounded-full bg-terracotta-soft px-4 py-2 text-xs font-semibold text-terracotta-dark hover:bg-terracotta hover:text-white transition"
            >
              <Store className="h-4 w-4" />
              {artisanProfile ? "Artisan Application Status" : "Become an Artisan"}
            </Link>
          )}

          {isAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-full bg-terracotta px-4 py-2 text-xs font-semibold text-white hover:bg-terracotta-dark transition"
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Panel
            </Link>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Profile Form + SMS Phone Verification */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-3xl border border-border-warm bg-surface p-6 space-y-5">
            <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-earthy">
              <User className="h-5 w-5 text-terracotta" />
              Personal Profile
            </h2>

            <div className="flex items-center gap-4">
              <div className="relative h-16 w-16 rounded-full overflow-hidden border border-border-warm bg-cream-dark">
                <Image
                  src={avatarUrl || "/images/artisan-workshop.jpg"}
                  alt={fullName || "Avatar"}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </div>
              <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-full border border-border-warm px-4 py-2 text-xs font-medium text-earthy hover:border-terracotta">
                <Upload className="h-3.5 w-3.5" />
                {uploadingAvatar ? "Uploading..." : "Upload Photo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={handleAvatarUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-earthy mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-earthy mb-1">
                  Email
                </label>
                <input
                  type="email"
                  disabled
                  value={initialProfile?.email ?? ""}
                  className="w-full rounded-xl border border-border-warm bg-cream-dark/60 px-3 py-2 text-sm text-clay"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-earthy mb-1">
                  Contact Phone
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-full bg-terracotta px-6 py-2.5 text-xs font-semibold text-white hover:bg-terracotta-dark transition disabled:opacity-60"
              >
                {savingProfile ? "Saving..." : "Save Profile"}
              </button>
            </form>
          </section>

          {/* SMS Phone Verification Section */}
          <section className="rounded-3xl border border-border-warm bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-earthy">
                <Smartphone className="h-5 w-5 text-terracotta" />
                SMS Mobile Verification
              </h2>
              {smsVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Verified
                </span>
              )}
            </div>
            <p className="text-xs text-clay">
              Verify your mobile number with a 6-digit SMS OTP for faster Cash on
              Delivery confirmations and phone login.
            </p>

            {!smsSent ? (
              <form onSubmit={handleSendPhoneOtp} className="flex gap-2">
                <input
                  type="tel"
                  required
                  value={smsPhone}
                  onChange={(e) => setSmsPhone(e.target.value)}
                  placeholder="9876543210 or +919876543210"
                  className="flex-1 rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={smsBusy}
                  className="rounded-full bg-earthy px-4 py-2 text-xs font-semibold text-cream hover:bg-terracotta transition disabled:opacity-60"
                >
                  {smsBusy ? "Sending..." : "Send SMS OTP"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyPhoneOtp} className="space-y-3">
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={smsOtp}
                  onChange={(e) => setSmsOtp(e.target.value)}
                  placeholder="Enter 6-digit SMS OTP"
                  className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-xs tracking-widest"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={smsBusy}
                    className="rounded-full bg-terracotta px-5 py-2 text-xs font-semibold text-white hover:bg-terracotta-dark"
                  >
                    {smsBusy ? "Verifying..." : "Verify SMS Code"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSmsSent(false)}
                    className="text-xs text-clay hover:text-earthy"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>

        {/* Saved Addresses */}
        <section className="lg:col-span-7 rounded-3xl border border-border-warm bg-surface p-6 space-y-5 h-fit">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-earthy">
              <MapPin className="h-5 w-5 text-terracotta" />
              Saved Addresses
            </h2>
            <button
              type="button"
              onClick={() => setShowAddAddress((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full border border-border-warm px-4 py-1.5 text-xs font-semibold text-earthy hover:border-terracotta"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Address
            </button>
          </div>

          {showAddAddress && (
            <form
              onSubmit={handleAddAddress}
              className="rounded-2xl border border-border-warm bg-cream/40 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              <input
                type="text"
                required
                placeholder="Label (Home, Studio)"
                value={addrForm.label}
                onChange={(e) =>
                  setAddrForm({ ...addrForm, label: e.target.value })
                }
                className="rounded-xl border border-border-warm bg-surface px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Full Name"
                value={addrForm.full_name}
                onChange={(e) =>
                  setAddrForm({ ...addrForm, full_name: e.target.value })
                }
                className="rounded-xl border border-border-warm bg-surface px-3 py-2 text-xs"
              />
              <input
                type="tel"
                required
                placeholder="Phone"
                value={addrForm.phone}
                onChange={(e) =>
                  setAddrForm({ ...addrForm, phone: e.target.value })
                }
                className="rounded-xl border border-border-warm bg-surface px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="PIN Code"
                value={addrForm.postal_code}
                onChange={(e) =>
                  setAddrForm({ ...addrForm, postal_code: e.target.value })
                }
                className="rounded-xl border border-border-warm bg-surface px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Address Line 1"
                value={addrForm.address_line1}
                onChange={(e) =>
                  setAddrForm({ ...addrForm, address_line1: e.target.value })
                }
                className="sm:col-span-2 rounded-xl border border-border-warm bg-surface px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="City"
                value={addrForm.city}
                onChange={(e) =>
                  setAddrForm({ ...addrForm, city: e.target.value })
                }
                className="rounded-xl border border-border-warm bg-surface px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="State"
                value={addrForm.state}
                onChange={(e) =>
                  setAddrForm({ ...addrForm, state: e.target.value })
                }
                className="rounded-xl border border-border-warm bg-surface px-3 py-2 text-xs"
              />
              <div className="sm:col-span-2 flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-clay">
                  <input
                    type="checkbox"
                    checked={addrForm.is_default}
                    onChange={(e) =>
                      setAddrForm({ ...addrForm, is_default: e.target.checked })
                    }
                    className="accent-terracotta"
                  />
                  Set as default address
                </label>
                <button
                  type="submit"
                  className="rounded-full bg-terracotta px-5 py-2 text-xs font-semibold text-white"
                >
                  Save Address
                </button>
              </div>
            </form>
          )}

          {addresses.length === 0 ? (
            <p className="text-sm text-clay py-6 text-center">
              No saved addresses yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="rounded-2xl border border-border-warm bg-cream/40 p-4 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-earthy">
                      {addr.label}
                      {addr.is_default && (
                        <span className="ml-2 rounded-full bg-terracotta-soft px-2 py-0.5 text-[10px] text-terracotta-dark">
                          Default
                        </span>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      aria-label="Delete address"
                      className="text-clay hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="font-medium text-espresso">{addr.full_name}</p>
                  <p className="text-clay leading-relaxed">
                    {addr.address_line1}
                    {addr.address_line2 ? `, ${addr.address_line2}` : ""},{" "}
                    {addr.city}, {addr.state} - {addr.postal_code}
                  </p>
                  <p className="text-clay">Phone: {addr.phone}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Notifications */}
      <section
        id="notifications"
        className="rounded-3xl border border-border-warm bg-surface p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-earthy">
            <Bell className="h-5 w-5 text-terracotta" />
            Notifications
          </h2>
          {artisanProfile && (
            <StatusBadge
              status={artisanProfile.application_status}
              label={`Artisan: ${artisanProfile.application_status}`}
            />
          )}
        </div>

        {notifications.length === 0 ? (
          <p className="text-sm text-clay py-4">No notifications yet.</p>
        ) : (
          <div className="divide-y divide-border-warm">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  n.is_read ? "opacity-75" : ""
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-earthy">{n.title}</p>
                  <p className="text-xs text-clay mt-0.5">{n.message}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {n.link && (
                    <Link
                      href={n.link}
                      className="text-xs font-semibold text-terracotta hover:underline"
                    >
                      Open →
                    </Link>
                  )}
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={async () => {
                        await markNotificationRead(n.id);
                        setNotifications((prev) =>
                          prev.map((item) =>
                            item.id === n.id ? { ...item, is_read: true } : item
                          )
                        );
                      }}
                      className="text-xs text-clay hover:text-earthy"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
