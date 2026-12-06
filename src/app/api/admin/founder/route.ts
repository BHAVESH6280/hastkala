import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { DEFAULT_FOUNDER_PROFILE } from "@/lib/founder";

interface UpdateFounderBody {
  name?: string;
  role_title?: string;
  subtitle?: string;
  headline?: string;
  bio?: string;
  inspiration?: string;
  vision?: string;
  personal_message?: string;
  focus_tags?: string[];
  portrait_url?: string | null;
}

function cleanText(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

function cleanPortraitUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/")) return trimmed.slice(0, 500);
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export async function PATCH(request: Request) {
  const { user, isAdmin } = await getServerSessionContext();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!isAdmin) {
    return NextResponse.json(
      { error: "Admin permissions required." },
      { status: 403 }
    );
  }

  let body: UpdateFounderBody;
  try {
    body = (await request.json()) as UpdateFounderBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 500 }
    );
  }

  const focusTags = Array.isArray(body.focus_tags)
    ? body.focus_tags
        .filter((t): t is string => typeof t === "string")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 8)
    : DEFAULT_FOUNDER_PROFILE.focus_tags;

  const portraitUrl =
    body.portrait_url === null
      ? null
      : cleanPortraitUrl(body.portrait_url);

  if (
    typeof body.portrait_url === "string" &&
    body.portrait_url.trim().length > 0 &&
    portraitUrl === null
  ) {
    return NextResponse.json(
      { error: "Founder portrait URL must be a valid http(s) URL or relative path." },
      { status: 400 }
    );
  }

  const payload = {
    id: "default",
    name: cleanText(body.name, DEFAULT_FOUNDER_PROFILE.name, 120),
    role_title: cleanText(
      body.role_title,
      DEFAULT_FOUNDER_PROFILE.role_title,
      160
    ),
    subtitle: cleanText(body.subtitle, DEFAULT_FOUNDER_PROFILE.subtitle, 160),
    headline: cleanText(body.headline, DEFAULT_FOUNDER_PROFILE.headline, 200),
    bio: cleanText(body.bio, DEFAULT_FOUNDER_PROFILE.bio, 1500),
    inspiration: cleanText(
      body.inspiration,
      DEFAULT_FOUNDER_PROFILE.inspiration,
      1200
    ),
    vision: cleanText(body.vision, DEFAULT_FOUNDER_PROFILE.vision, 1200),
    personal_message: cleanText(
      body.personal_message,
      DEFAULT_FOUNDER_PROFILE.personal_message,
      1000
    ),
    focus_tags:
      focusTags.length > 0 ? focusTags : DEFAULT_FOUNDER_PROFILE.focus_tags,
    portrait_url: portraitUrl,
    updated_by: user.id,
  };

  const { data, error } = await supabase
    .from("founder_profiles")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  revalidatePath("/about");
  revalidatePath("/admin/founder");

  return NextResponse.json({ founder: data });
}
