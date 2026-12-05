import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const errorParam = searchParams.get("error");
  const errorCode = searchParams.get("error_code");
  const errorDescription = searchParams.get("error_description");
  const next = searchParams.get("next") ?? "/account";
  const safeNext =
    next.startsWith("/") && !next.startsWith("//") ? next : "/account";

  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") ?? "https";
  const isLocal = process.env.NODE_ENV === "development";

  const redirectBase =
    !isLocal && forwardedHost ? `${forwardedProto}://${forwardedHost}` : origin;

  // Forward upstream auth errors clearly to /auth
  if (errorParam || errorDescription) {
    const errUrl = new URL("/auth", redirectBase);
    if (errorParam) errUrl.searchParams.set("error", errorParam);
    if (errorCode) errUrl.searchParams.set("error_code", errorCode);
    if (errorDescription) {
      errUrl.searchParams.set("error_description", errorDescription);
    }
    return NextResponse.redirect(errUrl);
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(
      `${redirectBase}/auth?error=supabase_not_configured`
    );
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const successRes = NextResponse.redirect(`${redirectBase}${safeNext}`);
      successRes.headers.set("Cache-Control", "private, no-store");
      return successRes;
    }
    const errUrl = new URL("/auth", redirectBase);
    errUrl.searchParams.set("error", "verification_failed");
    errUrl.searchParams.set("error_description", error.message);
    return NextResponse.redirect(errUrl);
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      const successRes = NextResponse.redirect(`${redirectBase}${safeNext}`);
      successRes.headers.set("Cache-Control", "private, no-store");
      return successRes;
    }
    const errUrl = new URL("/auth", redirectBase);
    errUrl.searchParams.set("error", "otp_failed");
    errUrl.searchParams.set("error_description", error.message);
    return NextResponse.redirect(errUrl);
  }

  return NextResponse.redirect(
    `${redirectBase}/auth?error=missing_token&error_description=${encodeURIComponent(
      "The confirmation link was missing or expired. Please request a new confirmation email below."
    )}`
  );
}
