import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { getSupabaseEnv, isSupabaseConfigured } from "@/lib/supabase/env";
import {
  isValidE164,
  normalizeIndianE164,
  toInternalMobileEmail,
} from "@/lib/auth/phone";

interface MobileAuthBody {
  action?: "register" | "login";
  fullName?: string;
  phone?: string;
  password?: string;
}

interface SupabaseAuthSettingsResponse {
  external?: {
    email?: boolean;
    phone?: boolean;
  };
  sms_provider?: string;
}

export async function GET() {
  const configured = isSupabaseConfigured();
  const mobilePasswordReady = Boolean(createServiceRoleClient());

  if (!configured) {
    return NextResponse.json({
      configured: false,
      phoneOtpEnabled: false,
      mobilePasswordReady: false,
      emailAuthEnabled: false,
      smsProvider: null,
    });
  }

  const { url, anonKey } = getSupabaseEnv();
  let phoneOtpEnabled = false;
  let emailAuthEnabled = true;
  let smsProvider: string | null = null;

  try {
    const res = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: anonKey },
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as SupabaseAuthSettingsResponse;
      phoneOtpEnabled = Boolean(data.external?.phone);
      emailAuthEnabled = data.external?.email ?? true;
      smsProvider = data.sms_provider ?? null;
    }
  } catch {
    // Keep safe defaults when settings lookup fails
  }

  return NextResponse.json({
    configured: true,
    phoneOtpEnabled,
    mobilePasswordReady,
    emailAuthEnabled,
    smsProvider,
  });
}

export async function POST(request: Request) {
  let body: MobileAuthBody;
  try {
    body = (await request.json()) as MobileAuthBody;
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const action = body.action;
  if (action !== "register" && action !== "login") {
    return NextResponse.json({ error: "Unsupported mobile auth action." }, { status: 400 });
  }

  const normalizedPhone = normalizeIndianE164(body.phone ?? "");
  if (!isValidE164(normalizedPhone)) {
    return NextResponse.json(
      {
        error:
          "Enter a valid 10-digit Indian mobile number (e.g. 9876543210) or full +91 number.",
      },
      { status: 400 }
    );
  }

  const password = body.password ?? "";
  if (action === "register" && password.length < 8) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters long." },
      { status: 400 }
    );
  }
  if (action === "login" && password.length < 6) {
    return NextResponse.json(
      { error: "Please enter your password." },
      { status: 400 }
    );
  }

  const admin = createServiceRoleClient();
  const ssrSupabase = await createServerSupabaseClient();
  if (!admin || !ssrSupabase) {
    return NextResponse.json(
      {
        error:
          "Mobile + Password requires SUPABASE_SERVICE_ROLE_KEY on the server, or enable Phone SMS OTP in Supabase Authentication → Providers → Phone.",
      },
      { status: 503 }
    );
  }

  const internalEmail = toInternalMobileEmail(normalizedPhone);

  if (action === "register") {
    const fullName = (body.fullName ?? "").trim();
    if (fullName.length < 2) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }

    const { data: existingProfile } = await admin
      .from("profiles")
      .select("id")
      .eq("phone", normalizedPhone)
      .maybeSingle();

    if (existingProfile) {
      return NextResponse.json(
        {
          error:
            "An account with this mobile number already exists. Please sign in instead.",
        },
        { status: 409 }
      );
    }

    const { error: createErr } = await admin.auth.admin.createUser({
      email: internalEmail,
      email_confirm: true,
      phone: normalizedPhone,
      phone_confirm: false,
      password,
      user_metadata: {
        full_name: fullName,
        mobile_phone: normalizedPhone,
        auth_channel: "mobile_password",
      },
    });

    if (createErr) {
      const msg = createErr.message.toLowerCase();
      if (msg.includes("already") || msg.includes("registered") || msg.includes("exists")) {
        return NextResponse.json(
          {
            error:
              "An account with this mobile number already exists. Please sign in instead.",
          },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: createErr.message }, { status: 400 });
    }

    const { error: signInErr } = await ssrSupabase.auth.signInWithPassword({
      email: internalEmail,
      password,
    });
    if (signInErr) {
      return NextResponse.json(
        { error: "Account created, please sign in with your mobile number and password." },
        { status: 201 }
      );
    }

    return NextResponse.json({ success: true, phone: normalizedPhone });
  }

  // Login with Mobile Number + Password
  const candidateEmails = new Set<string>([internalEmail]);
  const { data: matchedProfile } = await admin
    .from("profiles")
    .select("id, email")
    .eq("phone", normalizedPhone)
    .maybeSingle();

  if (matchedProfile?.email) {
    candidateEmails.add(matchedProfile.email);
  } else if (matchedProfile?.id) {
    const { data: authUserRes } = await admin.auth.admin.getUserById(
      matchedProfile.id
    );
    if (authUserRes?.user?.email) {
      candidateEmails.add(authUserRes.user.email);
    }
  }

  for (const candidate of candidateEmails) {
    const { error: signInErr } = await ssrSupabase.auth.signInWithPassword({
      email: candidate,
      password,
    });
    if (!signInErr) {
      return NextResponse.json({ success: true, phone: normalizedPhone });
    }
  }

  return NextResponse.json(
    { error: "Invalid mobile number or password." },
    { status: 401 }
  );
}
