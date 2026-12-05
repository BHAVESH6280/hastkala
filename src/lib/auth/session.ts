import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { AppRole, ArtisanProfile, Profile } from "@/types/database";

export interface SessionContext {
  user: { id: string; email?: string | null } | null;
  profile: Profile | null;
  roles: AppRole[];
  isAdmin: boolean;
  isArtisan: boolean;
  artisanProfile: ArtisanProfile | null;
  unreadNotifications: number;
}

export async function getServerSessionContext(): Promise<SessionContext> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      user: null,
      profile: null,
      roles: [],
      isAdmin: false,
      isArtisan: false,
      artisanProfile: null,
      unreadNotifications: 0,
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      user: null,
      profile: null,
      roles: [],
      isAdmin: false,
      isArtisan: false,
      artisanProfile: null,
      unreadNotifications: 0,
    };
  }

  const [profileRes, rolesRes, artisanRes, notifRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    supabase
      .from("artisan_profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("is_read", false),
  ]);

  const roles = ((rolesRes.data ?? []) as { role: AppRole }[]).map(
    (r) => r.role
  );
  const artisanProfile = (artisanRes.data as ArtisanProfile | null) ?? null;

  return {
    user: { id: user.id, email: user.email },
    profile: (profileRes.data as Profile | null) ?? null,
    roles,
    isAdmin: roles.includes("admin"),
    isArtisan:
      roles.includes("artisan") ||
      artisanProfile?.application_status === "approved",
    artisanProfile,
    unreadNotifications: notifRes.count ?? 0,
  };
}

export async function requireAuthenticatedUser(redirectTo = "/account") {
  const ctx = await getServerSessionContext();
  if (!ctx.user) {
    redirect(`/auth?redirectTo=${encodeURIComponent(redirectTo)}`);
  }
  return ctx;
}

export async function requireApprovedArtisan() {
  const ctx = await requireAuthenticatedUser("/seller");
  if (
    !ctx.artisanProfile ||
    ctx.artisanProfile.application_status !== "approved"
  ) {
    redirect("/artisan/onboarding");
  }
  return ctx as SessionContext & {
    user: NonNullable<SessionContext["user"]>;
    artisanProfile: ArtisanProfile;
  };
}

export async function requireAdminUser() {
  const ctx = await requireAuthenticatedUser("/admin");
  if (!ctx.isAdmin) {
    redirect("/account?error=admin_required");
  }
  return ctx as SessionContext & {
    user: NonNullable<SessionContext["user"]>;
  };
}
