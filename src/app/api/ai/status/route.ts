import { NextResponse } from "next/server";
import { getAiCapabilities } from "@/lib/ai/config";
import { getServerSessionContext } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  const capabilities = getAiCapabilities();
  const ctx = await getServerSessionContext();

  let savedMessages: unknown[] = [];
  if (ctx.user) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from("ai_conversations")
        .select("messages")
        .eq("user_id", ctx.user.id)
        .maybeSingle();
      if (Array.isArray(data?.messages)) {
        savedMessages = data.messages;
      }
    }
  }

  return NextResponse.json({
    ...capabilities,
    authenticated: Boolean(ctx.user),
    isApprovedArtisan:
      ctx.artisanProfile?.application_status === "approved" || ctx.isArtisan,
    savedMessages,
  });
}
