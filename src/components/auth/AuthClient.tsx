"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Mail,
  Lock,
  User,
  Sparkles,
  RefreshCw,
  KeyRound,
  Smartphone,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { useStorefront } from "@/components/providers/StorefrontProvider";
import { useToast } from "@/components/ui/ToastProvider";

type AuthMode = "login" | "register" | "sms" | "otp" | "reset";

function normalizeE164(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, "");
  if (cleaned.startsWith("+")) return cleaned;
  if (/^[6-9]\d{9}$/.test(cleaned)) return `+91${cleaned}`;
  if (/^\d{10,15}$/.test(cleaned)) return `+${cleaned}`;
  return cleaned;
}

export function AuthClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") || "/account";
  const initialModeParam = searchParams.get("mode");
  const initialMode: AuthMode =
    initialModeParam === "register"
      ? "register"
      : initialModeParam === "sms"
      ? "sms"
      : "login";

  const { refreshSessionData } = useStorefront();
  const { showToast } = useToast();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [accountIntent, setAccountIntent] = useState<"customer" | "artisan">(
    searchParams.get("intent") === "artisan" ? "artisan" : "customer"
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [smsOtp, setSmsOtp] = useState("");
  const [smsSent, setSmsSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [needsEmailConfirm, setNeedsEmailConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const configured = isSupabaseConfigured();

  useEffect(() => {
    const queryErrDesc = searchParams.get("error_description");
    const queryErrCode = searchParams.get("error_code");
    const queryErr = searchParams.get("error");

    let hashErrDesc: string | null = null;
    let hashErrCode: string | null = null;
    if (typeof window !== "undefined" && window.location.hash) {
      const hashParams = new URLSearchParams(
        window.location.hash.replace(/^#/, "")
      );
      hashErrDesc = hashParams.get("error_description");
      hashErrCode = hashParams.get("error_code");
    }

    const combinedDesc = queryErrDesc || hashErrDesc;
    const combinedCode = queryErrCode || hashErrCode;

    if (combinedDesc || queryErr) {
      const friendly =
        combinedCode === "otp_expired"
          ? "Your email confirmation link expired or was already used (if you signed up twice, only the newest email works). Enter your email below and click 'Resend Confirmation Email'."
          : combinedDesc ||
            "Verification could not be completed. Please try again or sign in with SMS OTP.";
      queueMicrotask(() => {
        setError(friendly);
        setNeedsEmailConfirm(true);
      });
    }
  }, [searchParams]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const getCallbackUrl = (target: string) =>
    `${window.location.origin}/auth/callback?next=${encodeURIComponent(target)}`;

  const handleResendConfirmation = async () => {
    if (!email.trim()) {
      setError("Please enter your email address first so we can resend confirmation.");
      return;
    }
    if (!configured || cooldown > 0) return;

    setResending(true);
    setError(null);
    setMessage(null);
    try {
      const supabase = createClient();
      const target =
        accountIntent === "artisan" ? "/artisan/onboarding" : redirectTo;
      const { error: resendErr } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: {
          emailRedirectTo: getCallbackUrl(target),
        },
      });
      if (resendErr) throw resendErr;
      setCooldown(60);
      setMessage(
        `A fresh confirmation email was sent to ${email.trim()}. Please wait a moment and click ONLY the latest email.`
      );
      showToast("Confirmation email resent!", "success");
    } catch (err) {
      const raw =
        err instanceof Error
          ? err.message
          : "Could not resend confirmation email.";
      if (
        raw.toLowerCase().includes("rate limit") ||
        raw.toLowerCase().includes("429")
      ) {
        setError(
          "Email rate limit exceeded: Supabase's built-in mailer allows only 2 emails/hour. Use SMS OTP verification, configure Custom SMTP, or disable 'Confirm email' in Supabase Auth → Providers."
        );
      } else {
        setError(raw);
      }
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!configured) {
      setError(
        "Supabase environment variables are not configured yet. Please check .env.local."
      );
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();

      if (mode === "login") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) {
          if (
            signInError.message.toLowerCase().includes("email not confirmed")
          ) {
            setNeedsEmailConfirm(true);
            throw new Error(
              "Your email is not confirmed yet. Click 'Resend Confirmation Email' below, or switch to the 'SMS OTP' tab."
            );
          }
          throw signInError;
        }
        await refreshSessionData();
        showToast("Welcome back to HASTKALA.", "success");
        router.push(redirectTo);
        router.refresh();
      } else if (mode === "register") {
        if (!fullName.trim()) {
          throw new Error("Please enter your full name.");
        }
        if (password.length < 8) {
          throw new Error("Password must be at least 8 characters long.");
        }

        const nextTarget =
          accountIntent === "artisan" ? "/artisan/onboarding" : redirectTo;

        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: getCallbackUrl(nextTarget),
            data: {
              full_name: fullName.trim(),
            },
          },
        });
        if (signUpError) throw signUpError;

        if (data.session) {
          await refreshSessionData();
          showToast("Your HASTKALA account is ready.", "success");
          router.push(nextTarget);
          router.refresh();
        } else {
          setNeedsEmailConfirm(true);
          setCooldown(60);
          setMessage(
            `Confirmation email sent to ${email.trim()}! Open the newest email and click the link once to verify your account.`
          );
        }
      } else if (mode === "sms") {
        const normalizedPhone = normalizeE164(phone);
        if (!/^\+\d{10,15}$/.test(normalizedPhone)) {
          throw new Error(
            "Enter a valid 10-digit Indian mobile number (e.g. 9876543210) or full E.164 number (+919876543210)."
          );
        }

        if (!smsSent) {
          const { error: smsErr } = await supabase.auth.signInWithOtp({
            phone: normalizedPhone,
          });
          if (smsErr) {
            if (
              smsErr.message.toLowerCase().includes("phone") ||
              smsErr.message.toLowerCase().includes("provider") ||
              smsErr.message.toLowerCase().includes("sms")
            ) {
              throw new Error(
                `${smsErr.message}. Enable the Phone provider + SMS provider (Twilio / Test Phone Numbers) in Supabase Dashboard → Authentication → Providers → Phone.`
              );
            }
            throw smsErr;
          }
          setPhone(normalizedPhone);
          setSmsSent(true);
          setCooldown(30);
          setMessage(`A 6-digit SMS verification code was sent to ${normalizedPhone}.`);
          showToast("SMS OTP sent!", "success");
        } else {
          const { error: verifyErr } = await supabase.auth.verifyOtp({
            phone: normalizedPhone,
            token: smsOtp.trim(),
            type: "sms",
          });
          if (verifyErr) throw verifyErr;
          await refreshSessionData();
          showToast("Phone verified! Welcome to HASTKALA.", "success");
          router.push(redirectTo);
          router.refresh();
        }
      } else if (mode === "otp") {
        if (!otpSent) {
          const { error: otpErr } = await supabase.auth.signInWithOtp({
            email: email.trim(),
            options: {
              emailRedirectTo: getCallbackUrl(redirectTo),
            },
          });
          if (otpErr) throw otpErr;
          setOtpSent(true);
          setCooldown(60);
          setMessage(
            `We sent a login link / 6-digit verification code to ${email.trim()}.`
          );
        } else {
          const { error: verifyErr } = await supabase.auth.verifyOtp({
            email: email.trim(),
            token: otpCode.trim(),
            type: "email",
          });
          if (verifyErr) throw verifyErr;
          await refreshSessionData();
          showToast("Signed in successfully!", "success");
          router.push(redirectTo);
          router.refresh();
        }
      } else {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: getCallbackUrl("/account"),
          }
        );
        if (resetError) throw resetError;
        setCooldown(60);
        setMessage("Password reset instructions sent to your email.");
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Authentication failed.";
      if (
        raw.toLowerCase().includes("rate limit") ||
        raw.toLowerCase().includes("429") ||
        raw.toLowerCase().includes("seconds")
      ) {
        setError(
          "Email rate limit exceeded: Supabase's built-in mailer allows only 2 emails/hour on hosted projects. Use SMS OTP verification, connect Custom SMTP in Supabase Authentication → SMTP Settings, or toggle 'Confirm email' off under Authentication → Providers → Email."
        );
      } else {
        setError(raw);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] bg-indian-pattern py-12 px-4 flex items-center justify-center">
      <div className="w-full max-w-md rounded-3xl border border-border-warm bg-surface p-8 shadow-sm">
        <div className="text-center mb-6">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-terracotta text-white font-serif text-xl font-bold">
            ह
          </span>
          <h1 className="mt-3 font-serif text-3xl font-bold text-earthy">
            {mode === "login"
              ? "Sign In to HASTKALA"
              : mode === "register"
              ? "Create Account"
              : mode === "sms"
              ? "Phone / SMS Verification"
              : mode === "otp"
              ? "Email Code / Link"
              : "Reset Password"}
          </h1>
          <p className="mt-1 text-sm text-clay">Every craft has a story.</p>
        </div>

        {/* Mode switcher */}
        <div className="grid grid-cols-4 rounded-full bg-cream-dark p-1 mb-6 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
              setMessage(null);
            }}
            className={`rounded-full py-2 transition ${
              mode === "login"
                ? "bg-surface text-earthy shadow-sm"
                : "text-clay hover:text-earthy"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
              setMessage(null);
            }}
            className={`rounded-full py-2 transition ${
              mode === "register"
                ? "bg-surface text-earthy shadow-sm"
                : "text-clay hover:text-earthy"
            }`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("sms");
              setSmsSent(false);
              setError(null);
              setMessage(null);
            }}
            className={`rounded-full py-2 transition ${
              mode === "sms"
                ? "bg-surface text-earthy shadow-sm"
                : "text-clay hover:text-earthy"
            }`}
          >
            SMS OTP
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("otp");
              setOtpSent(false);
              setError(null);
              setMessage(null);
            }}
            className={`rounded-full py-2 transition ${
              mode === "otp"
                ? "bg-surface text-earthy shadow-sm"
                : "text-clay hover:text-earthy"
            }`}
          >
            Email OTP
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900 space-y-2"
          >
            <p>{error}</p>
            {needsEmailConfirm && (
              <button
                type="button"
                disabled={resending || cooldown > 0}
                onClick={handleResendConfirmation}
                className="inline-flex items-center gap-1.5 rounded-full bg-terracotta px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-terracotta-dark disabled:opacity-50"
              >
                <RefreshCw className="h-3 w-3" />
                {resending
                  ? "Sending..."
                  : cooldown > 0
                  ? `Resend available in ${cooldown}s`
                  : "Resend Confirmation Email"}
              </button>
            )}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 space-y-2"
          >
            <p>{message}</p>
            {needsEmailConfirm && (
              <button
                type="button"
                disabled={resending || cooldown > 0}
                onClick={handleResendConfirmation}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-white px-3 py-1 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50"
              >
                <RefreshCw className="h-3 w-3" />
                {cooldown > 0
                  ? `Resend in ${cooldown}s`
                  : "Resend Confirmation Email"}
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <>
              <div>
                <label className="block text-xs font-medium text-earthy mb-1.5">
                  I am joining as
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAccountIntent("customer")}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                      accountIntent === "customer"
                        ? "border-terracotta bg-terracotta-soft text-terracotta-dark"
                        : "border-border-warm bg-cream/50 text-clay"
                    }`}
                  >
                    Customer / Patron
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccountIntent("artisan")}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium transition inline-flex items-center justify-center gap-1 ${
                      accountIntent === "artisan"
                        ? "border-terracotta bg-terracotta-soft text-terracotta-dark"
                        : "border-border-warm bg-cream/50 text-clay"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Artisan / Seller
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-fullname"
                  className="block text-xs font-medium text-earthy mb-1.5"
                >
                  Full Name
                </label>
                <div className="relative">
                  <User className="h-4 w-4 text-clay absolute left-3.5 top-3" />
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ananya Sharma"
                    className="w-full rounded-xl border border-border-warm bg-cream/50 pl-10 pr-4 py-2.5 text-sm text-espresso focus:border-terracotta focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {mode === "sms" ? (
            <>
              <div>
                <label
                  htmlFor="auth-phone"
                  className="block text-xs font-medium text-earthy mb-1.5"
                >
                  Mobile Number (India +91 or E.164)
                </label>
                <div className="relative">
                  <Smartphone className="h-4 w-4 text-clay absolute left-3.5 top-3" />
                  <input
                    id="auth-phone"
                    type="tel"
                    required
                    disabled={smsSent}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210 or +919876543210"
                    className="w-full rounded-xl border border-border-warm bg-cream/50 pl-10 pr-4 py-2.5 text-sm text-espresso focus:border-terracotta focus:outline-none disabled:opacity-70"
                  />
                </div>
              </div>

              {smsSent && (
                <div className="space-y-2">
                  <label
                    htmlFor="auth-sms-otp"
                    className="block text-xs font-medium text-earthy"
                  >
                    6-Digit SMS Verification Code
                  </label>
                  <div className="relative">
                    <KeyRound className="h-4 w-4 text-clay absolute left-3.5 top-3" />
                    <input
                      id="auth-sms-otp"
                      type="text"
                      inputMode="numeric"
                      required
                      value={smsOtp}
                      onChange={(e) => setSmsOtp(e.target.value)}
                      placeholder="123456"
                      className="w-full rounded-xl border border-border-warm bg-cream/50 pl-10 pr-4 py-2.5 text-sm tracking-widest text-espresso focus:border-terracotta focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSmsSent(false);
                      setSmsOtp("");
                      setMessage(null);
                    }}
                    className="text-xs text-terracotta hover:underline"
                  >
                    Change phone number
                  </button>
                </div>
              )}
            </>
          ) : (
            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium text-earthy mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-clay absolute left-3.5 top-3" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-border-warm bg-cream/50 pl-10 pr-4 py-2.5 text-sm text-espresso focus:border-terracotta focus:outline-none"
                />
              </div>
            </div>
          )}

          {(mode === "login" || mode === "register") && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-earthy"
                >
                  Password
                </label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => setMode("reset")}
                    className="text-xs text-terracotta hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="h-4 w-4 text-clay absolute left-3.5 top-3" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-border-warm bg-cream/50 pl-10 pr-4 py-2.5 text-sm text-espresso focus:border-terracotta focus:outline-none"
                />
              </div>
            </div>
          )}

          {mode === "otp" && otpSent && (
            <div>
              <label
                htmlFor="auth-otp"
                className="block text-xs font-medium text-earthy mb-1.5"
              >
                6-Digit Verification Code (if sent in email)
              </label>
              <div className="relative">
                <KeyRound className="h-4 w-4 text-clay absolute left-3.5 top-3" />
                <input
                  id="auth-otp"
                  type="text"
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                  className="w-full rounded-xl border border-border-warm bg-cream/50 pl-10 pr-4 py-2.5 text-sm tracking-widest text-espresso focus:border-terracotta focus:outline-none"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-terracotta px-6 py-3 text-sm font-semibold text-white transition hover:bg-terracotta-dark disabled:opacity-60"
          >
            {submitting
              ? "Please wait..."
              : mode === "login"
              ? "Sign In"
              : mode === "register"
              ? accountIntent === "artisan"
                ? "Create Account & Continue"
                : "Create Account"
              : mode === "sms"
              ? smsSent
                ? "Verify SMS Code & Sign In"
                : "Send SMS Verification Code"
              : mode === "otp"
              ? otpSent
                ? "Verify Code & Sign In"
                : "Send Email Link / Code"
              : "Send Reset Link"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {mode === "reset" && (
          <button
            type="button"
            onClick={() => setMode("login")}
            className="mt-4 w-full text-center text-xs text-clay hover:text-earthy"
          >
            Back to Sign In
          </button>
        )}

        <p className="mt-6 text-center text-[11px] text-clay leading-relaxed">
          By continuing, you agree to HASTKALA&apos;s{" "}
          <Link href="/terms" className="underline hover:text-terracotta">
            Terms
          </Link>{" "}
          and{" "}
          <Link
            href="/privacy-policy"
            className="underline hover:text-terracotta"
          >
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
