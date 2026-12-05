import React from "react";
import { ProductGridSkeleton } from "@/components/ui/Skeleton";

export default function ProductsLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-3 animate-pulse">
        <div className="h-4 w-32 rounded bg-cream-dark" />
        <div className="h-9 w-72 rounded bg-cream-dark" />
      </div>
      <ProductGridSkeleton count={6} />
    </div>
  );
}
