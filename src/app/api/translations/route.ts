import { NextResponse } from "next/server";
import { getServerSessionContext } from "@/lib/auth/session";
import { isValidLocaleCode } from "@/lib/i18n/languages";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("productId");
  if (!productId) {
    return NextResponse.json(
      { error: "productId query parameter is required." },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ translations: [] });
  }

  const { data, error } = await supabase
    .from("product_translations")
    .select("*")
    .eq("product_id", productId)
    .order("locale", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ translations: data ?? [] });
}

export async function PUT(request: Request) {
  const ctx = await getServerSessionContext();
  if (!ctx.user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const body = (await request.json()) as {
    productId?: string;
    locale?: string;
    sourceLocale?: string;
    title?: string;
    short_description?: string;
    description?: string;
    craft_story?: string;
    materials?: string | null;
    care_instructions?: string | null;
    isAiGenerated?: boolean;
    aiProvider?: string | null;
    isEditedBySeller?: boolean;
  };

  if (!body.productId || !isValidLocaleCode(body.locale) || !body.title || !body.description) {
    return NextResponse.json(
      { error: "productId, valid locale, title, and description are required." },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
  }

  const { data, error } = await supabase
    .from("product_translations")
    .upsert(
      {
        product_id: body.productId,
        locale: body.locale!,
        source_locale: body.sourceLocale ?? "en",
        title: body.title.trim(),
        short_description: (body.short_description ?? "").trim(),
        description: body.description.trim(),
        craft_story: (body.craft_story ?? "").trim(),
        materials: body.materials ?? null,
        care_instructions: body.care_instructions ?? null,
        is_ai_generated: Boolean(body.isAiGenerated),
        ai_provider: body.aiProvider ?? null,
        is_edited_by_seller:
          body.isEditedBySeller !== undefined ? body.isEditedBySeller : true,
        updated_by: ctx.user.id,
      },
      { onConflict: "product_id,locale" }
    )
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }

  return NextResponse.json({ translation: data });
}
