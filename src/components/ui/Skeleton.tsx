import React from "react";

export function ProductCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border-warm bg-surface overflow-hidden animate-pulse">
      <div className="aspect-[4/5] bg-cream-dark" />
      <div className="p-4 space-y-3">
        <div className="h-3 w-24 rounded bg-cream-dark" />
        <div className="h-5 w-3/4 rounded bg-cream-dark" />
        <div className="h-4 w-1/2 rounded bg-cream-dark" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-5 w-20 rounded bg-cream-dark" />
          <div className="h-9 w-24 rounded-full bg-cream-dark" />
        </div>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="rounded-2xl border border-border-warm bg-surface p-6 space-y-4 animate-pulse">
      <div className="h-6 w-48 rounded bg-cream-dark" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 w-full rounded-xl bg-cream-dark" />
      ))}
    </div>
  );
}
