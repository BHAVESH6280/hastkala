import React from "react";
import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Notification, Profile } from "@/types/database";
import { AdminNav } from "@/components/admin/AdminNav";
import {
  AdminNotificationsClient,
  type ContactMessageRow,
} from "@/components/admin/AdminNotificationsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Notifications & Inquiries | Admin",
};

export default async function AdminNotificationsPage() {
  await requireAdminUser();
  const supabase = await createServerSupabaseClient();

  let users: Pick<Profile, "id" | "full_name" | "email">[] = [];
  let notifications: Notification[] = [];
  let contactMessages: ContactMessageRow[] = [];

  if (supabase) {
    const [uRes, nRes, cRes] = await Promise.all([
      supabase.from("profiles").select("id, full_name, email"),
      supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("contact_messages")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    users = (uRes.data as Pick<Profile, "id" | "full_name" | "email">[]) ?? [];
    notifications = (nRes.data as Notification[]) ?? [];
    contactMessages = (cRes.data as ContactMessageRow[]) ?? [];
  }

  return (
    <div className="bg-cream min-h-[80vh]">
      <AdminNav />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="font-serif text-3xl font-bold text-earthy mb-6">
          Notifications, Broadcasts &amp; Contact Inquiries
        </h1>
        <AdminNotificationsClient
          users={users}
          initialNotifications={notifications}
          initialMessages={contactMessages}
        />
      </div>
    </div>
  );
}
