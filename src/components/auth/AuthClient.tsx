"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Mail, Lock, User, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { useStorefront } from "@/components/providers/StorefrontProvider";
import { useToast } from "@/components/ui/ToastProvider";

type AuthMode = "login" | "register" | "reset";

export function AuthClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") || "/account";
  const initialMode =
    searchParams.get("mode") === "register" ? "register" : "login";

  const { refreshSessionData } = useStorefront();
  const { showToast } = useToast();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [accountIntent, setAccountIntent] = useState<"customer" | "artisan">(
    searchParams.get("intent") === "artisan" ? "artisan" : "customer"
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const configured = isSupabaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!configured) {
      setError(
        "Supabase environment variables are not configured yet. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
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
        if (signInError) throw signInError;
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
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
              nextTarget
            )}`,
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
          setMessage(
            "Verification email sent! Please check your inbox and confirm your email address to activate your account."
          );
        }
      } else {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: `${window.location.origin}/auth/callback?next=/account`,
          }
        );
        if (resetError) throw resetError;
        setMessage("Password reset instructions sent to your email.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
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
              ? "Welcome Back"
              : mode === "register"
              ? "Join HASTKALA"
              : "Reset Password"}
          </h1>
          <p className="mt-1 text-sm text-clay">Every craft has a story.</p>
        </div>

        {/* Mode switcher */}
        <div className="grid grid-cols-2 rounded-full bg-cream-dark p-1 mb-6 text-xs font-medium">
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
            Create Account
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900"
          >
            {message}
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
                    Craft Patron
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
                    Artisan / Studio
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

          {mode !== "reset" && (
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
                ? "Create Account & Continue to Onboarding"
                : "Create Account"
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
