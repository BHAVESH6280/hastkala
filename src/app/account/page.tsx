import React, { Suspense } from "react";
import type { Metadata } from "next";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Address, Notification } from "@/types/database";
import { AccountClient } from "@/components/account/AccountClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Account",
  description: "Manage your HASTKALA profile, SMS verification, saved addresses, and notifications.",
};

export default async function AccountPage() {
  const ctx = await requireAuthenticatedUser("/account");
  const supabase = await createServerSupabaseClient();

  let addresses: Address[] = [];
  let notifications: Notification[] = [];
  let authPhoneVerified = false;

  if (supabase && ctx.user) {
    const [addrRes, notifRes, authRes] = await Promise.all([
      supabase
        .from("addresses")
        .select("*")
        .eq("user_id", ctx.user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("notifications")
        .select("*")
        .eq("user_id", ctx.user.id)
        .order("created_at", { ascending: false })
        .limit(30),
      supabase.auth.getUser(),
    ]);
    addresses = (addrRes.data as Address[]) ?? [];
    notifications = (notifRes.data as Notification[]) ?? [];
    authPhoneVerified = Boolean(authRes.data.user?.phone_confirmed_at);
  }

  return (
    <div className="bg-cream min-h-[75vh]">
      <Suspense
        fallback={
          <div className="p-12 text-center text-sm text-clay">
            Loading account...
          </div>
        }
      >
        <AccountClient
          initialProfile={ctx.profile}
          initialAddresses={addresses}
          initialNotifications={notifications}
          artisanProfile={ctx.artisanProfile}
          isAdmin={ctx.isAdmin}
          authPhoneVerified={authPhoneVerified}
        />
      </Suspense>
    </div>
  );
}
