"use client";

import React, { useState } from "react";
import type { AppRole, Profile } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/ToastProvider";

interface UserWithRoles extends Profile {
  roles: AppRole[];
}

const ALL_ROLES: AppRole[] = ["customer", "artisan", "admin"];

export function AdminUsersClient({
  initialUsers,
  currentAdminId,
}: {
  initialUsers: UserWithRoles[];
  currentAdminId: string;
}) {
  const { showToast } = useToast();
  const [users, setUsers] = useState<UserWithRoles[]>(initialUsers);
  const [search, setSearch] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const toggleRole = async (user: UserWithRoles, role: AppRole) => {
    const has = user.roles.includes(role);
    if (user.id === currentAdminId && role === "admin" && has) {
      showToast("You cannot revoke your own admin role.", "error");
      return;
    }

    const key = `${user.id}:${role}`;
    setBusyKey(key);
    try {
      const supabase = createClient();
      if (has) {
        const { error } = await supabase
          .from("user_roles")
          .delete()
          .eq("user_id", user.id)
          .eq("role", role);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("user_roles").insert({
          user_id: user.id,
          role,
          assigned_by: currentAdminId,
        });
        if (error) throw error;
      }

      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id
            ? {
                ...u,
                roles: has
                  ? u.roles.filter((r) => r !== role)
                  : [...u.roles, role],
              }
            : u
        )
      );
      showToast(
        `${has ? "Removed" : "Assigned"} "${role}" role for ${user.full_name || user.email}.`,
        "success"
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update role.",
        "error"
      );
    } finally {
      setBusyKey(null);
    }
  };

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.full_name.toLowerCase().includes(q) ||
      (u.email ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search users by name or email..."
        className="w-full max-w-md rounded-xl border border-border-warm bg-surface px-4 py-2 text-sm"
      />

      <div className="rounded-3xl border border-border-warm bg-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream-dark/60 text-xs uppercase tracking-wider text-clay border-b border-border-warm">
              <tr>
                <th className="px-5 py-3.5">User</th>
                <th className="px-4 py-3.5">Phone</th>
                <th className="px-4 py-3.5">Joined</th>
                <th className="px-5 py-3.5">Role Management</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-warm">
              {filtered.map((user) => (
                <tr key={user.id}>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-earthy">
                      {user.full_name || "Unnamed User"}
                    </p>
                    <p className="text-xs text-clay">{user.email}</p>
                  </td>
                  <td className="px-4 py-4 text-xs text-clay">
                    {user.phone || "—"}
                  </td>
                  <td className="px-4 py-4 text-xs text-clay">
                    {new Date(user.created_at).toLocaleDateString("en-IN")}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-2">
                      {ALL_ROLES.map((role) => {
                        const active = user.roles.includes(role);
                        return (
                          <button
                            key={role}
                            type="button"
                            disabled={busyKey === `${user.id}:${role}`}
                            onClick={() => toggleRole(user, role)}
                            className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize transition ${
                              active
                                ? "border-terracotta bg-terracotta text-white"
                                : "border-border-warm bg-cream/60 text-clay hover:border-terracotta"
                            }`}
                          >
                            {role}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
