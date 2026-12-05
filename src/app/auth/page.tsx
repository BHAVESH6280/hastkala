import React, { Suspense } from "react";
import type { Metadata } from "next";
import { AuthClient } from "@/components/auth/AuthClient";

export const metadata: Metadata = {
  title: "Sign In & Registration",
  description: "Sign in or create your customer or artisan account on HASTKALA.",
};

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center text-sm text-clay">
          Loading authentication...
        </div>
      }
    >
      <AuthClient />
    </Suspense>
  );
}
