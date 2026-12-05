import React from "react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] bg-indian-pattern flex items-center justify-center px-4 py-16">
      <div className="max-w-md text-center space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
          404 · Page Not Found
        </p>
        <h1 className="font-serif text-4xl font-bold text-earthy">
          This craft path has wandered off the loom.
        </h1>
        <p className="text-sm text-clay">
          The page or craft you are looking for may have moved or been archived.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <Link
            href="/"
            className="rounded-full bg-terracotta px-6 py-2.5 text-xs font-semibold text-white hover:bg-terracotta-dark transition"
          >
            Return Home
          </Link>
          <Link
            href="/products"
            className="rounded-full border border-border-warm bg-surface px-6 py-2.5 text-xs font-semibold text-earthy hover:border-terracotta transition"
          >
            Explore Catalogue
          </Link>
        </div>
      </div>
    </div>
  );
}
