import { NextResponse } from "next/server";
import { AiProviderNotConfiguredError } from "@/lib/ai/config";
import {
  runHastkalaAssistant,
  type AssistantChatMessage,
} from "@/lib/ai/orchestrator";
import { getServerSessionContext } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      message?: string;
      history?: AssistantChatMessage[];
      locale?: string;
      previousInteractionId?: string;
      currentRoute?: string;
    };

    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message) {
      return NextResponse.json(
        { error: "Please enter a message or voice transcript." },
        { status: 400 }
      );
    }
    if (message.length > 2000) {
      return NextResponse.json(
        { error: "Message is too long (maximum 2,000 characters)." },
        { status: 400 }
      );
    }

    const sessionCtx = await getServerSessionContext();
    const result = await runHastkalaAssistant({
      message,
      history: Array.isArray(body.history) ? body.history.slice(-10) : [],
      locale: body.locale,
      previousInteractionId: body.previousInteractionId,
      currentRoute: body.currentRoute,
      sessionCtx,
    });

    // Persist private conversation history for authenticated users
    if (sessionCtx.user) {
      const supabase = await createServerSupabaseClient();
      if (supabase) {
        const nextHistory = [
          ...(Array.isArray(body.history) ? body.history.slice(-16) : []),
          { role: "user", content: message },
          { role: "assistant", content: result.reply },
        ].slice(-20);

        await supabase.from("ai_conversations").upsert(
          {
            user_id: sessionCtx.user.id,
            locale: result.locale,
            messages: nextHistory,
          },
          { onConflict: "user_id" }
        );
      }
    }

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AiProviderNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, errorCode: err.errorCode },
        { status: err.statusCode }
      );
    }
    console.error("HASTKALA AI chat error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "HASTKALA AI failed to process your request.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const sessionCtx = await getServerSessionContext();
  if (!sessionCtx.user) {
    return NextResponse.json({ cleared: true });
  }
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    await supabase
      .from("ai_conversations")
      .delete()
      .eq("user_id", sessionCtx.user.id);
  }
  return NextResponse.json({ cleared: true });
}
