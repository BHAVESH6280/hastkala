import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getServerSessionContext } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ModerationStatus } from "@/types/database";

interface UpdateAdminProductBody {
  title?: string;
  short_description?: string;
  description?: string;
  craft_story?: string;
  craft_technique?: string | null;
  materials?: string;
  dimensions?: string | null;
  care_instructions?: string | null;
  origin_region?: string | null;
  category_id?: string;
  price_inr?: number;
  compare_at_price_inr?: number | null;
  stock_quantity?: number;
  low_stock_threshold?: number;
  is_active?: boolean;
  is_featured?: boolean;
  moderation_status?: ModerationStatus;
  moderation_note?: string | null;
  primary_image_url?: string | null;
  images?: string[];
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Product ID is required." }, { status: 400 });
  }

  let body: UpdateAdminProductBody;
  try {
    body = (await request.json()) as UpdateAdminProductBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 500 }
    );
  }

  const updates: Record<string, unknown> = {};

  if (typeof body.title === "string" && body.title.trim()) {
    updates.title = body.title.trim().slice(0, 180);
  }
  if (typeof body.short_description === "string") {
    updates.short_description = body.short_description.trim().slice(0, 320);
  }
  if (typeof body.description === "string" && body.description.trim()) {
    updates.description = body.description.trim().slice(0, 4000);
  }
  if (typeof body.craft_story === "string") {
    updates.craft_story = body.craft_story.trim().slice(0, 3000);
  }
  if (body.craft_technique !== undefined) {
    updates.craft_technique =
      typeof body.craft_technique === "string" && body.craft_technique.trim()
        ? body.craft_technique.trim().slice(0, 200)
        : null;
  }
  if (typeof body.materials === "string") {
    updates.materials = body.materials.trim().slice(0, 300);
  }
  if (body.dimensions !== undefined) {
    updates.dimensions =
      typeof body.dimensions === "string" && body.dimensions.trim()
        ? body.dimensions.trim().slice(0, 160)
        : null;
  }
  if (body.care_instructions !== undefined) {
    updates.care_instructions =
      typeof body.care_instructions === "string" && body.care_instructions.trim()
        ? body.care_instructions.trim().slice(0, 600)
        : null;
  }
  if (body.origin_region !== undefined) {
    updates.origin_region =
      typeof body.origin_region === "string" && body.origin_region.trim()
        ? body.origin_region.trim().slice(0, 160)
        : null;
  }
  if (typeof body.category_id === "string" && body.category_id.trim()) {
    updates.category_id = body.category_id.trim();
  }
  if (typeof body.price_inr === "number" && Number.isFinite(body.price_inr) && body.price_inr > 0) {
    updates.price_inr = Math.round(body.price_inr * 100) / 100;
  }
  if (body.compare_at_price_inr !== undefined) {
    if (
      body.compare_at_price_inr === null ||
      Number(body.compare_at_price_inr) <= 0
    ) {
      updates.compare_at_price_inr = null;
    } else if (Number.isFinite(Number(body.compare_at_price_inr))) {
      updates.compare_at_price_inr =
        Math.round(Number(body.compare_at_price_inr) * 100) / 100;
    }
  }
  if (
    typeof body.stock_quantity === "number" &&
    Number.isFinite(body.stock_quantity) &&
    body.stock_quantity >= 0
  ) {
    updates.stock_quantity = Math.floor(body.stock_quantity);
  }
  if (
    typeof body.low_stock_threshold === "number" &&
    Number.isFinite(body.low_stock_threshold) &&
    body.low_stock_threshold >= 0
  ) {
    updates.low_stock_threshold = Math.floor(body.low_stock_threshold);
  }
  if (typeof body.is_active === "boolean") {
    updates.is_active = body.is_active;
  }
  if (typeof body.is_featured === "boolean") {
    updates.is_featured = body.is_featured;
  }
  if (
    body.moderation_status === "pending" ||
    body.moderation_status === "approved" ||
    body.moderation_status === "rejected"
  ) {
    updates.moderation_status = body.moderation_status;
  }
  if (body.moderation_note !== undefined) {
    updates.moderation_note =
      typeof body.moderation_note === "string" && body.moderation_note.trim()
        ? body.moderation_note.trim().slice(0, 500)
        : null;
  }
  if (Array.isArray(body.images)) {
    const cleanImages = body.images
      .filter((u): u is string => typeof u === "string" && u.trim().length > 0)
      .slice(0, 8);
    updates.images = cleanImages;
    if (body.primary_image_url !== undefined) {
      updates.primary_image_url =
        typeof body.primary_image_url === "string" && body.primary_image_url.trim()
          ? body.primary_image_url.trim()
          : cleanImages[0] ?? null;
    } else if (cleanImages.length > 0) {
      updates.primary_image_url = cleanImages[0];
    }
  } else if (body.primary_image_url !== undefined) {
    updates.primary_image_url =
      typeof body.primary_image_url === "string" && body.primary_image_url.trim()
        ? body.primary_image_url.trim()
        : null;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No valid product fields provided for update." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("products")
    .update(updates)
    .eq("id", id)
    .select(
      `
      *,
      category:categories (id, name, slug),
      artisan:artisan_profiles (id, studio_name, slug)
    `
    )
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin/products");
  if (data?.slug) {
    revalidatePath(`/products/${data.slug}`);
  }

  return NextResponse.json({ product: data });
}
