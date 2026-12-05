import React from "react";
import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { AppRole, Profile } from "@/types/database";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminUsersClient } from "@/components/admin/AdminUsersClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "User & Role Management | Admin",
};

export default async function AdminUsersPage() {
  const ctx = await requireAdminUser();
  const supabase = await createServerSupabaseClient();

  let usersWithRoles: (Profile & { roles: AppRole[] })[] = [];
  if (supabase) {
    const [profRes, rolesRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("user_roles").select("user_id, role"),
    ]);

    const roleMap = new Map<string, AppRole[]>();
    for (const row of (rolesRes.data ?? []) as {
      user_id: string;
      role: AppRole;
    }[]) {
      const arr = roleMap.get(row.user_id) ?? [];
      arr.push(row.role);
      roleMap.set(row.user_id, arr);
    }

    usersWithRoles = ((profRes.data as Profile[]) ?? []).map((p) => ({
      ...p,
      roles: roleMap.get(p.id) ?? [],
    }));
  }

  return (
    <div className="bg-cream min-h-[80vh]">
      <AdminNav />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="font-serif text-3xl font-bold text-earthy mb-6">
          Users &amp; Role Permissions
        </h1>
        <AdminUsersClient
          initialUsers={usersWithRoles}
          currentAdminId={ctx.user.id}
        />
      </div>
    </div>
  );
}
