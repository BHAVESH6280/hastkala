"use client";

import React from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[70vh] bg-cream flex items-center justify-center px-4 py-16">
      <div className="max-w-md rounded-3xl border border-border-warm bg-surface p-8 text-center space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
          Something Went Wrong
        </p>
        <h2 className="font-serif text-3xl font-bold text-earthy">
          Unable to load this page
        </h2>
        <p className="text-xs text-clay">
          {error.message || "An unexpected error occurred."}
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-full bg-terracotta px-5 py-2 text-xs font-semibold text-white"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="rounded-full border border-border-warm px-5 py-2 text-xs font-semibold text-earthy"
          >
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
