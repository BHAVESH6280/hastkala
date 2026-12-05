"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { useStorefront } from "@/components/providers/StorefrontProvider";
import type { Product } from "@/types/database";
import { ProductCard } from "@/components/storefront/ProductCard";
import { ProductGridSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";

export default function WishlistPage() {
  const { userId, wishlistIds, loadingAuth } = useStorefront();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadWishlist = async () => {
      if (!userId || !isSupabaseConfigured() || wishlistIds.length === 0) {
        setProducts([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      const supabase = createClient();
      const { data } = await supabase
        .from("products")
        .select(
          `
          *,
          category:categories (id, name, name_hi, slug),
          artisan:artisan_profiles (
            id, studio_name, slug, craft_specialization,
            location_city, location_state, verified_badge, avatar_url, application_status
          )
        `
        )
        .in("id", wishlistIds)
        .eq("is_active", true)
        .eq("moderation_status", "approved");

      setProducts((data as unknown as Product[]) ?? []);
      setLoading(false);
    };

    if (!loadingAuth) {
      loadWishlist();
    }
  }, [userId, wishlistIds, loadingAuth]);

  return (
    <div className="bg-cream min-h-[75vh] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
            Curated Favourites
          </p>
          <h1 className="mt-2 font-serif text-4xl font-bold text-earthy">
            Your Wishlist
          </h1>
        </div>

        {loading || loadingAuth ? (
          <ProductGridSkeleton count={3} />
        ) : !userId ? (
          <EmptyState
            icon={<Heart className="h-6 w-6" />}
            title="Sign in to view your saved crafts"
            description="Create a HASTKALA account or sign in to preserve your favourite artisan creations across devices."
            actionLabel="Sign In"
            actionHref="/auth?redirectTo=/wishlist"
          />
        ) : products.length === 0 ? (
          <EmptyState
            icon={<Heart className="h-6 w-6" />}
            title="Your wishlist is empty"
            description="Tap the heart icon on any handcrafted piece to save it here."
            actionLabel="Explore Catalogue"
            actionHref="/products"
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            <div className="mt-8 text-center">
              <Link
                href="/products"
                className="text-sm font-semibold text-terracotta hover:underline"
              >
                Continue discovering handicrafts →
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
