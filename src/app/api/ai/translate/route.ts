import { NextResponse } from "next/server";
import { AiProviderNotConfiguredError } from "@/lib/ai/config";
import { draftProductFromSellerInput } from "@/lib/ai/orchestrator";
import {
  translateProductContent,
  translateText,
  type ProductTranslationInput,
} from "@/lib/ai/translate";
import { getServerSessionContext } from "@/lib/auth/session";
import { isValidLocaleCode } from "@/lib/i18n/languages";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      mode?: "text" | "product" | "draft_listing";
      text?: string;
      sourceLocale?: string;
      targetLocale?: string;
      productId?: string;
      saveToDb?: boolean;
      fields?: ProductTranslationInput;
      notes?: string;
    };

    const mode = body.mode ?? "text";

    if (mode === "draft_listing") {
      const ctx = await getServerSessionContext();
      if (!ctx.user) {
        return NextResponse.json(
          { error: "Please sign in as an artisan to draft product listings." },
          { status: 401 }
        );
      }
      const notes = typeof body.notes === "string" ? body.notes.trim() : "";
      if (!notes) {
        return NextResponse.json(
          { error: "Please speak or enter a brief product description." },
          { status: 400 }
        );
      }
      const drafted = await draftProductFromSellerInput({
        notes,
        locale: body.sourceLocale,
      });
      return NextResponse.json(drafted);
    }

    const targetLocale = body.targetLocale ?? "hi";
    if (!isValidLocaleCode(targetLocale)) {
      return NextResponse.json(
        { error: "Invalid target language code." },
        { status: 400 }
      );
    }

    if (mode === "product") {
      if (!body.fields?.title || !body.fields?.description) {
        return NextResponse.json(
          { error: "Product title and description are required to translate." },
          { status: 400 }
        );
      }

      const translated = await translateProductContent({
        fields: body.fields,
        targetLocale,
        sourceLocale: body.sourceLocale ?? "en",
      });

      if (body.saveToDb && body.productId) {
        const ctx = await getServerSessionContext();
        if (!ctx.user) {
          return NextResponse.json(
            { error: "Authentication required to save product translations." },
            { status: 401 }
          );
        }

        const supabase = await createServerSupabaseClient();
        if (!supabase) {
          return NextResponse.json(
            { error: "Database not configured." },
            { status: 500 }
          );
        }

        const { error } = await supabase.from("product_translations").upsert(
          {
            product_id: body.productId,
            locale: targetLocale,
            source_locale: body.sourceLocale ?? "en",
            title: translated.title,
            short_description: translated.short_description,
            description: translated.description,
            craft_story: translated.craft_story,
            materials: translated.materials,
            care_instructions: translated.care_instructions,
            is_ai_generated: true,
            ai_provider: translated.ai_provider,
            is_edited_by_seller: false,
            updated_by: ctx.user.id,
          },
          { onConflict: "product_id,locale" }
        );

        if (error) {
          return NextResponse.json({ error: error.message }, { status: 403 });
        }
      }

      return NextResponse.json({
        locale: targetLocale,
        translation: translated,
      });
    }

    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text) {
      return NextResponse.json(
        { error: "Text is required for translation." },
        { status: 400 }
      );
    }

    const result = await translateText({
      text,
      targetLocale,
      sourceLocale: body.sourceLocale ?? "en",
    });

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AiProviderNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, errorCode: err.errorCode },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Translation failed.",
      },
      { status: 500 }
    );
  }
}
