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
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isValidE164, normalizeIndianE164 } from "@/lib/auth/phone";
import { useStorefront } from "@/components/providers/StorefrontProvider";
import { useToast } from "@/components/ui/ToastProvider";

type AuthTab = "login" | "register" | "reset";
type SignInChannel = "password" | "sms" | "mobile_pass" | "email_otp";
type RegisterChannel = "email" | "sms" | "mobile_pass";

interface MobileCapabilityStatus {
  checked: boolean;
  phoneOtpEnabled: boolean;
  mobilePasswordReady: boolean;
}

export function AuthClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") || "/account";
  const initialModeParam = searchParams.get("mode");

  const { refreshSessionData } = useStorefront();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AuthTab>(
    initialModeParam === "register" ? "register" : "login"
  );
  const [signInChannel, setSignInChannel] = useState<SignInChannel>(
    initialModeParam === "sms" ? "sms" : "password"
  );
  const [registerChannel, setRegisterChannel] = useState<RegisterChannel>(
    initialModeParam === "sms" ? "sms" : "email"
  );
  const [accountIntent, setAccountIntent] = useState<"customer" | "artisan">(
    searchParams.get("intent") === "artisan" ? "artisan" : "customer"
  );

  const [mobileStatus, setMobileStatus] = useState<MobileCapabilityStatus>({
    checked: false,
    phoneOtpEnabled: false,
    mobilePasswordReady: false,
  });

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [smsOtp, setSmsOtp] = useState("");
  const [smsSent, setSmsSent] = useState(false);
  const [emailOtp, setEmailOtp] = useState("");
  const [emailOtpSent, setEmailOtpSent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [needsEmailConfirm, setNeedsEmailConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const configured = isSupabaseConfigured();

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/mobile", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { phoneOtpEnabled?: boolean; mobilePasswordReady?: boolean } | null) => {
        if (!data || cancelled) return;
        const phoneOtpEnabled = Boolean(data.phoneOtpEnabled);
        const mobilePasswordReady = Boolean(data.mobilePasswordReady);
        setMobileStatus({
          checked: true,
          phoneOtpEnabled,
          mobilePasswordReady,
        });
        // If SMS OTP is off on Supabase but Mobile + Password is configured, prefer Mobile + Password
        if (!phoneOtpEnabled && mobilePasswordReady) {
          setRegisterChannel((prev) => (prev === "sms" ? "mobile_pass" : prev));
          setSignInChannel((prev) => (prev === "sms" ? "mobile_pass" : prev));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMobileStatus((prev) => ({ ...prev, checked: true }));
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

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
            "Verification could not be completed. Please try again.";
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

  const formatAuthError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : "Authentication failed.";
    const lower = raw.toLowerCase();
    if (
      lower.includes("rate limit") ||
      lower.includes("429") ||
      lower.includes("seconds")
    ) {
      return "Email rate limit exceeded: Supabase's built-in mailer allows only 2 emails/hour on free projects. Wait a few minutes or connect Custom SMTP in Supabase Authentication → SMTP Settings.";
    }
    if (
      lower.includes("unsupported phone provider") ||
      lower.includes("phone logins are disabled") ||
      lower.includes("phone_provider_disabled")
    ) {
      return mobileStatus.mobilePasswordReady
        ? "SMS OTP is not enabled on Supabase yet. Please use Mobile + Password or Email instead."
        : "Mobile SMS OTP is currently disabled on Supabase (no SMS provider configured). Please register or sign in using Email, or ask the site admin to enable Phone Auth / SUPABASE_SERVICE_ROLE_KEY.";
    }
    return raw;
  };

  const resetFeedback = () => {
    setError(null);
    setMessage(null);
    setNeedsEmailConfirm(false);
  };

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
        `A fresh confirmation email was sent to ${email.trim()}. Please check your inbox/spam and click ONLY the latest email.`
      );
      showToast("Confirmation email resent!", "success");
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();

    if (!configured) {
      setError(
        "Supabase environment variables are not configured yet. Please check your environment configuration."
      );
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();

      // REGISTER FLOW
      if (tab === "register") {
        if (!fullName.trim()) {
          throw new Error("Please enter your full name.");
        }

        const nextTarget =
          accountIntent === "artisan" ? "/artisan/onboarding" : redirectTo;

        if (registerChannel === "email") {
          if (password.length < 8) {
            throw new Error("Password must be at least 8 characters long.");
          }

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
              `Confirmation email sent to ${email.trim()}! Open the newest email and click the confirmation link to activate your account.`
            );
          }
          return;
        }

        if (registerChannel === "mobile_pass") {
          const normalizedPhone = normalizeIndianE164(phone);
          if (!isValidE164(normalizedPhone)) {
            throw new Error(
              "Enter a valid 10-digit Indian mobile number (e.g. 9876543210) or full +91 number."
            );
          }
          if (password.length < 8) {
            throw new Error("Password must be at least 8 characters long.");
          }

          const res = await fetch("/api/auth/mobile", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "register",
              fullName: fullName.trim(),
              phone: normalizedPhone,
              password,
            }),
          });
          const data = (await res.json()) as { success?: boolean; error?: string };
          if (!res.ok) {
            throw new Error(data.error || "Mobile registration failed.");
          }

          await refreshSessionData();
          showToast("Account created with your mobile number!", "success");
          router.push(nextTarget);
          router.refresh();
          return;
        }

        // Register with Mobile Number (SMS OTP)
        const normalizedPhone = normalizeIndianE164(phone);
        if (!isValidE164(normalizedPhone)) {
          throw new Error(
            "Enter a valid 10-digit Indian mobile number (e.g. 9876543210) or full E.164 number (+919876543210)."
          );
        }

        if (!smsSent) {
          const { error: smsErr } = await supabase.auth.signInWithOtp({
            phone: normalizedPhone,
            options: {
              shouldCreateUser: true,
              data: {
                full_name: fullName.trim(),
              },
            },
          });
          if (smsErr) throw smsErr;
          setPhone(normalizedPhone);
          setSmsSent(true);
          setCooldown(30);
          setMessage(
            `A 6-digit SMS OTP was sent to ${normalizedPhone}. Enter it below to complete registration.`
          );
          showToast("SMS verification code sent!", "success");
        } else {
          const { error: verifyErr } = await supabase.auth.verifyOtp({
            phone: normalizedPhone,
            token: smsOtp.trim(),
            type: "sms",
          });
          if (verifyErr) throw verifyErr;
          await refreshSessionData();
          showToast("Mobile verified! Welcome to HASTKALA.", "success");
          router.push(nextTarget);
          router.refresh();
        }
        return;
      }

      // SIGN IN FLOW
      if (tab === "login") {
        if (signInChannel === "password") {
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
                "Your email is not confirmed yet. Click 'Resend Confirmation Email' below."
              );
            }
            throw signInError;
          }
          await refreshSessionData();
          showToast("Welcome back to HASTKALA.", "success");
          router.push(redirectTo);
          router.refresh();
          return;
        }

        if (signInChannel === "mobile_pass") {
          const normalizedPhone = normalizeIndianE164(phone);
          if (!isValidE164(normalizedPhone)) {
            throw new Error(
              "Enter a valid 10-digit Indian mobile number (e.g. 9876543210) or full +91 number."
            );
          }

          const res = await fetch("/api/auth/mobile", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "login",
              phone: normalizedPhone,
              password,
            }),
          });
          const data = (await res.json()) as { success?: boolean; error?: string };
          if (!res.ok) {
            throw new Error(data.error || "Mobile sign-in failed.");
          }

          await refreshSessionData();
          showToast("Signed in via mobile number!", "success");
          router.push(redirectTo);
          router.refresh();
          return;
        }

        if (signInChannel === "sms") {
          const normalizedPhone = normalizeIndianE164(phone);
          if (!isValidE164(normalizedPhone)) {
            throw new Error(
              "Enter a valid 10-digit Indian mobile number (e.g. 9876543210) or full E.164 number (+919876543210)."
            );
          }

          if (!smsSent) {
            const { error: smsErr } = await supabase.auth.signInWithOtp({
              phone: normalizedPhone,
            });
            if (smsErr) throw smsErr;
            setPhone(normalizedPhone);
            setSmsSent(true);
            setCooldown(30);
            setMessage(
              `A 6-digit SMS verification code was sent to ${normalizedPhone}.`
            );
            showToast("SMS OTP sent!", "success");
          } else {
            const { error: verifyErr } = await supabase.auth.verifyOtp({
              phone: normalizedPhone,
              token: smsOtp.trim(),
              type: "sms",
            });
            if (verifyErr) throw verifyErr;
            await refreshSessionData();
            showToast("Signed in via mobile!", "success");
            router.push(redirectTo);
            router.refresh();
          }
          return;
        }

        // Email OTP / Magic Link
        if (!emailOtpSent) {
          const { error: otpErr } = await supabase.auth.signInWithOtp({
            email: email.trim(),
            options: {
              emailRedirectTo: getCallbackUrl(redirectTo),
            },
          });
          if (otpErr) throw otpErr;
          setEmailOtpSent(true);
          setCooldown(60);
          setMessage(
            `We sent a login link / 6-digit verification code to ${email.trim()}.`
          );
        } else {
          const { error: verifyErr } = await supabase.auth.verifyOtp({
            email: email.trim(),
            token: emailOtp.trim(),
            type: "email",
          });
          if (verifyErr) throw verifyErr;
          await refreshSessionData();
          showToast("Signed in successfully!", "success");
          router.push(redirectTo);
          router.refresh();
        }
        return;
      }

      // PASSWORD RESET FLOW
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: getCallbackUrl("/account"),
        }
      );
      if (resetError) throw resetError;
      setCooldown(60);
      setMessage("Password reset instructions sent to your email.");
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const isPhoneChannel =
    (tab === "register" &&
      (registerChannel === "sms" || registerChannel === "mobile_pass")) ||
    (tab === "login" &&
      (signInChannel === "sms" || signInChannel === "mobile_pass"));

  const isSmsChannel =
    (tab === "register" && registerChannel === "sms") ||
    (tab === "login" && signInChannel === "sms");

  const smsUnavailableWarning =
    mobileStatus.checked && !mobileStatus.phoneOtpEnabled && isSmsChannel;

  return (
    <div className="min-h-[75vh] bg-indian-pattern py-6 sm:py-12 px-3 sm:px-4 flex items-center justify-center">
      <div className="w-full max-w-md rounded-3xl border border-border-warm bg-surface p-5 sm:p-8 shadow-sm">
        <div className="text-center mb-6">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-terracotta text-white font-serif text-xl font-bold">
            ह
          </span>
          <h1 className="mt-3 font-serif text-2xl sm:text-3xl font-bold text-earthy">
            {tab === "login"
              ? "Sign In to HASTKALA"
              : tab === "register"
              ? "Create Your Account"
              : "Reset Password"}
          </h1>
          <p className="mt-1 text-sm text-clay">Every craft has a story.</p>
        </div>

        {/* Main 2-tab switcher: Sign In | Create Account */}
        <div className="grid grid-cols-2 rounded-full bg-cream-dark p-1 mb-5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setTab("login");
              setSmsSent(false);
              setEmailOtpSent(false);
              resetFeedback();
            }}
            className={`rounded-full py-2.5 transition ${
              tab === "login"
                ? "bg-surface text-earthy shadow-sm"
                : "text-clay hover:text-earthy"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("register");
              setSmsSent(false);
              setEmailOtpSent(false);
              resetFeedback();
            }}
            className={`rounded-full py-2.5 transition ${
              tab === "register"
                ? "bg-surface text-earthy shadow-sm"
                : "text-clay hover:text-earthy"
            }`}
          >
            Create Account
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

        {smsUnavailableWarning && (
          <div
            role="note"
            className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 space-y-2"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
              <p>
                <strong>SMS OTP is not active yet:</strong> Phone authentication
                with Twilio/SMS is currently turned off in Supabase. You can{" "}
                {mobileStatus.mobilePasswordReady
                  ? "use Mobile + Password or Email right now."
                  : "register and sign in with Email right now."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {mobileStatus.mobilePasswordReady && (
                <button
                  type="button"
                  onClick={() => {
                    if (tab === "register") setRegisterChannel("mobile_pass");
                    else setSignInChannel("mobile_pass");
                    resetFeedback();
                  }}
                  className="rounded-full bg-earthy px-3 py-1 text-[11px] font-semibold text-cream hover:opacity-90"
                >
                  Use Mobile + Password
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (tab === "register") setRegisterChannel("email");
                  else setSignInChannel("password");
                  resetFeedback();
                }}
                className="rounded-full bg-terracotta px-3 py-1 text-[11px] font-semibold text-white hover:bg-terracotta-dark"
              >
                Use Email Instead
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === "register" && (
            <>
              {/* Account type */}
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

              {/* Register via Email OR Mobile */}
              <div>
                <label className="block text-xs font-medium text-earthy mb-1.5">
                  Register with
                </label>
                <div
                  className={`grid gap-2 ${
                    mobileStatus.mobilePasswordReady && mobileStatus.phoneOtpEnabled
                      ? "grid-cols-3"
                      : "grid-cols-2"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setRegisterChannel("email");
                      setSmsSent(false);
                      resetFeedback();
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                      registerChannel === "email"
                        ? "border-earthy bg-earthy text-cream"
                        : "border-border-warm bg-cream/50 text-clay"
                    }`}
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Email
                  </button>

                  {mobileStatus.mobilePasswordReady && (
                    <button
                      type="button"
                      onClick={() => {
                        setRegisterChannel("mobile_pass");
                        setSmsSent(false);
                        resetFeedback();
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                        registerChannel === "mobile_pass"
                          ? "border-earthy bg-earthy text-cream"
                          : "border-border-warm bg-cream/50 text-clay"
                      }`}
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      Mobile + Pass
                    </button>
                  )}

                  {(!mobileStatus.mobilePasswordReady || mobileStatus.phoneOtpEnabled) && (
                    <button
                      type="button"
                      onClick={() => {
                        setRegisterChannel("sms");
                        setSmsSent(false);
                        resetFeedback();
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                        registerChannel === "sms"
                          ? "border-earthy bg-earthy text-cream"
                          : "border-border-warm bg-cream/50 text-clay"
                      }`}
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      {mobileStatus.phoneOtpEnabled ? "Mobile OTP" : "Mobile SMS"}
                    </button>
                  )}
                </div>
              </div>

              {/* Full Name */}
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
                    autoComplete="name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ananya Sharma"
                    className="w-full rounded-xl border border-border-warm bg-cream/50 pl-10 pr-4 py-2.5 text-base sm:text-sm text-espresso focus:border-terracotta focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {tab === "login" && (
            <div>
              <label className="block text-xs font-medium text-earthy mb-1.5">
                Sign in using
              </label>
              <div
                className={`grid gap-1.5 text-[11px] ${
                  mobileStatus.mobilePasswordReady && mobileStatus.phoneOtpEnabled
                    ? "grid-cols-2 sm:grid-cols-4"
                    : "grid-cols-3"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSignInChannel("password");
                    setSmsSent(false);
                    setEmailOtpSent(false);
                    resetFeedback();
                  }}
                  className={`rounded-xl border py-2 font-medium transition ${
                    signInChannel === "password"
                      ? "border-earthy bg-earthy text-cream"
                      : "border-border-warm bg-cream/50 text-clay"
                  }`}
                >
                  Email + Pass
                </button>

                {mobileStatus.mobilePasswordReady && (
                  <button
                    type="button"
                    onClick={() => {
                      setSignInChannel("mobile_pass");
                      setSmsSent(false);
                      setEmailOtpSent(false);
                      resetFeedback();
                    }}
                    className={`rounded-xl border py-2 font-medium transition ${
                      signInChannel === "mobile_pass"
                        ? "border-earthy bg-earthy text-cream"
                        : "border-border-warm bg-cream/50 text-clay"
                    }`}
                  >
                    Mobile + Pass
                  </button>
                )}

                {(!mobileStatus.mobilePasswordReady || mobileStatus.phoneOtpEnabled) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSignInChannel("sms");
                      setSmsSent(false);
                      resetFeedback();
                    }}
                    className={`rounded-xl border py-2 font-medium transition ${
                      signInChannel === "sms"
                        ? "border-earthy bg-earthy text-cream"
                        : "border-border-warm bg-cream/50 text-clay"
                    }`}
                  >
                    Mobile OTP
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setSignInChannel("email_otp");
                    setEmailOtpSent(false);
                    resetFeedback();
                  }}
                  className={`rounded-xl border py-2 font-medium transition ${
                    signInChannel === "email_otp"
                      ? "border-earthy bg-earthy text-cream"
                      : "border-border-warm bg-cream/50 text-clay"
                  }`}
                >
                  Email OTP
                </button>
              </div>
            </div>
          )}

          {/* Phone Field when using Mobile SMS or Mobile + Password */}
          {isPhoneChannel && (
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
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    disabled={isSmsChannel && smsSent}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210 or +919876543210"
                    className="w-full rounded-xl border border-border-warm bg-cream/50 pl-10 pr-4 py-2.5 text-base sm:text-sm text-espresso focus:border-terracotta focus:outline-none disabled:opacity-70"
                  />
                </div>
              </div>

              {isSmsChannel && smsSent && (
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
                      autoComplete="one-time-code"
                      required
                      value={smsOtp}
                      onChange={(e) => setSmsOtp(e.target.value)}
                      placeholder="123456"
                      className="w-full rounded-xl border border-border-warm bg-cream/50 pl-10 pr-4 py-2.5 text-base sm:text-sm tracking-widest text-espresso focus:border-terracotta focus:outline-none"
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
                    Change mobile number
                  </button>
                </div>
              )}
            </>
          )}

          {/* Email Field */}
          {((tab === "register" && registerChannel === "email") ||
            (tab === "login" &&
              (signInChannel === "password" || signInChannel === "email_otp")) ||
            tab === "reset") && (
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
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-border-warm bg-cream/50 pl-10 pr-4 py-2.5 text-base sm:text-sm text-espresso focus:border-terracotta focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Password Field (for Email+Pass and Mobile+Pass) */}
          {((tab === "register" &&
            (registerChannel === "email" || registerChannel === "mobile_pass")) ||
            (tab === "login" &&
              (signInChannel === "password" || signInChannel === "mobile_pass"))) && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-earthy"
                >
                  Password
                </label>
                {tab === "login" && signInChannel === "password" && (
                  <button
                    type="button"
                    onClick={() => {
                      setTab("reset");
                      resetFeedback();
                    }}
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
                  autoComplete={
                    tab === "register" ? "new-password" : "current-password"
                  }
                  required
                  minLength={tab === "register" ? 8 : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-border-warm bg-cream/50 pl-10 pr-4 py-2.5 text-base sm:text-sm text-espresso focus:border-terracotta focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Email OTP code field */}
          {tab === "login" && signInChannel === "email_otp" && emailOtpSent && (
            <div>
              <label
                htmlFor="auth-otp"
                className="block text-xs font-medium text-earthy mb-1.5"
              >
                6-Digit Email Verification Code
              </label>
              <div className="relative">
                <KeyRound className="h-4 w-4 text-clay absolute left-3.5 top-3" />
                <input
                  id="auth-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  value={emailOtp}
                  onChange={(e) => setEmailOtp(e.target.value)}
                  placeholder="123456"
                  className="w-full rounded-xl border border-border-warm bg-cream/50 pl-10 pr-4 py-2.5 text-base sm:text-sm tracking-widest text-espresso focus:border-terracotta focus:outline-none"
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
              : tab === "register"
              ? registerChannel === "sms"
                ? smsSent
                  ? "Verify SMS & Create Account"
                  : "Send SMS Verification Code"
                : accountIntent === "artisan"
                ? "Create Account & Continue"
                : "Create Account"
              : tab === "login"
              ? signInChannel === "sms"
                ? smsSent
                  ? "Verify SMS & Sign In"
                  : "Send SMS OTP"
                : signInChannel === "email_otp"
                ? emailOtpSent
                  ? "Verify Code & Sign In"
                  : "Send Email Link / Code"
                : "Sign In"
              : "Send Reset Link"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {tab === "reset" && (
          <button
            type="button"
            onClick={() => {
              setTab("login");
              resetFeedback();
            }}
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
