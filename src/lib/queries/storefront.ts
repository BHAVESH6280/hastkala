import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import type {
  ArtisanProfile,
  Category,
  Product,
  ProductReview,
} from "@/types/database";

export interface ProductFilterParams {
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStockOnly?: boolean;
  dealsOnly?: boolean;
  sort?: "newest" | "price_asc" | "price_desc" | "rating";
  artisanId?: string;
  featuredOnly?: boolean;
  page?: number;
  pageSize?: number;
}

const STOREFRONT_REVALIDATE_SECONDS = 15;

const fetchActiveCategoriesCached = unstable_cache(
  async (): Promise<Category[]> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return [];

    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error || !data) return [];
    return data as Category[];
  },
  ["storefront-active-categories"],
  { revalidate: STOREFRONT_REVALIDATE_SECONDS, tags: ["storefront"] }
);

export const getActiveCategories = cache(async (): Promise<Category[]> => {
  return fetchActiveCategoriesCached();
});

async function queryPublishedProducts(
  filters: ProductFilterParams = {}
): Promise<{ products: Product[]; total: number }> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return { products: [], total: 0 };

  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, filters.pageSize ?? 12));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let categoryId: string | null = null;
  if (filters.category) {
    const categories = await getActiveCategories();
    const matched = categories.find((c) => c.slug === filters.category);
    if (!matched) return { products: [], total: 0 };
    categoryId = matched.id;
  }

  let query = supabase
    .from("products")
    .select(
      `
      *,
      category:categories (id, name, name_hi, slug),
      artisan:artisan_profiles!inner (
        id, studio_name, slug, craft_specialization,
        location_city, location_state, verified_badge, avatar_url, application_status
      ),
      translations:product_translations (*)
    `,
      { count: "exact" }
    )
    .eq("is_active", true)
    .eq("moderation_status", "approved")
    .eq("artisan.application_status", "approved");

  if (categoryId) {
    query = query.eq("category_id", categoryId);
  }
  if (filters.artisanId) {
    query = query.eq("artisan_id", filters.artisanId);
  }
  if (filters.featuredOnly) {
    query = query.eq("is_featured", true);
  }
  if (filters.inStockOnly) {
    query = query.gt("stock_quantity", 0);
  }
  if (filters.dealsOnly) {
    query = query.not("compare_at_price_inr", "is", null);
  }
  if (typeof filters.minPrice === "number" && !Number.isNaN(filters.minPrice)) {
    query = query.gte("price_inr", filters.minPrice);
  }
  if (typeof filters.maxPrice === "number" && !Number.isNaN(filters.maxPrice)) {
    query = query.lte("price_inr", filters.maxPrice);
  }
  if (typeof filters.minRating === "number" && filters.minRating > 0) {
    query = query.gte("avg_rating", filters.minRating);
  }
  if (filters.q && filters.q.trim()) {
    const safeQ = filters.q.trim().replace(/[,%()]/g, " ");
    query = query.or(
      `title.ilike.%${safeQ}%,short_description.ilike.%${safeQ}%,materials.ilike.%${safeQ}%,origin_region.ilike.%${safeQ}%`
    );
  }

  switch (filters.sort) {
    case "price_asc":
      query = query.order("price_inr", { ascending: true });
      break;
    case "price_desc":
      query = query.order("price_inr", { ascending: false });
      break;
    case "rating":
      query = query
        .order("avg_rating", { ascending: false })
        .order("review_count", { ascending: false });
      break;
    case "newest":
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }

  const { data, count, error } = await query.range(from, to);
  if (error || !data) return { products: [], total: 0 };

  let products = data as unknown as Product[];
  if (filters.dealsOnly) {
    products = products.filter(
      (p) =>
        p.compare_at_price_inr !== null &&
        Number(p.compare_at_price_inr) > Number(p.price_inr)
    );
  }

  return {
    products,
    total: filters.dealsOnly ? products.length : count ?? products.length,
  };
}

const fetchPublishedProductsCached = unstable_cache(
  async (serializedFilters: string) => {
    const parsed = JSON.parse(serializedFilters) as ProductFilterParams;
    return queryPublishedProducts(parsed);
  },
  ["storefront-published-products"],
  { revalidate: STOREFRONT_REVALIDATE_SECONDS, tags: ["storefront"] }
);

export const getPublishedProducts = cache(
  async (
    filters: ProductFilterParams = {}
  ): Promise<{ products: Product[]; total: number }> => {
    const normalized: ProductFilterParams = {
      q: filters.q || undefined,
      category: filters.category || undefined,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      minRating: filters.minRating,
      inStockOnly: Boolean(filters.inStockOnly) || undefined,
      dealsOnly: Boolean(filters.dealsOnly) || undefined,
      sort: filters.sort || "newest",
      artisanId: filters.artisanId || undefined,
      featuredOnly: Boolean(filters.featuredOnly) || undefined,
      page: filters.page ?? 1,
      pageSize: filters.pageSize ?? 12,
    };
    return fetchPublishedProductsCached(JSON.stringify(normalized));
  }
);

const fetchProductBySlugCached = unstable_cache(
  async (slug: string): Promise<Product | null> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("products")
      .select(
        `
        *,
        category:categories (id, name, name_hi, slug),
        artisan:artisan_profiles!inner (
          id, studio_name, slug, craft_specialization,
          location_city, location_state, verified_badge, avatar_url, application_status
        ),
        translations:product_translations (*)
      `
      )
      .eq("slug", slug)
      .eq("is_active", true)
      .eq("moderation_status", "approved")
      .eq("artisan.application_status", "approved")
      .maybeSingle();

    if (error || !data) return null;
    return data as unknown as Product;
  },
  ["storefront-product-by-slug"],
  { revalidate: STOREFRONT_REVALIDATE_SECONDS, tags: ["storefront"] }
);

export const getProductBySlug = cache(
  async (slug: string): Promise<Product | null> => {
    return fetchProductBySlugCached(slug);
  }
);

const fetchProductReviewsCached = unstable_cache(
  async (productId: string): Promise<ProductReview[]> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return [];

    const { data, error } = await supabase
      .from("product_reviews")
      .select("*")
      .eq("product_id", productId)
      .eq("status", "published")
      .order("created_at", { ascending: false });

    if (error || !data) return [];
    return data as unknown as ProductReview[];
  },
  ["storefront-product-reviews"],
  { revalidate: STOREFRONT_REVALIDATE_SECONDS, tags: ["storefront"] }
);

export const getProductReviews = cache(
  async (productId: string): Promise<ProductReview[]> => {
    return fetchProductReviewsCached(productId);
  }
);

const fetchApprovedArtisansCached = unstable_cache(
  async (serializedFilters: string): Promise<ArtisanProfile[]> => {
    const filters = JSON.parse(serializedFilters) as {
      q?: string;
      state?: string;
      craft?: string;
    };
    const supabase = createPublicSupabaseClient();
    if (!supabase) return [];

    let query = supabase
      .from("artisan_profiles")
      .select("*")
      .eq("application_status", "approved")
      .order("verified_badge", { ascending: false })
      .order("created_at", { ascending: false });

    if (filters?.state) {
      query = query.ilike("location_state", `%${filters.state}%`);
    }
    if (filters?.craft) {
      query = query.ilike("craft_specialization", `%${filters.craft}%`);
    }
    if (filters?.q) {
      const safeQ = filters.q.trim().replace(/[,%()]/g, " ");
      query = query.or(
        `studio_name.ilike.%${safeQ}%,craft_specialization.ilike.%${safeQ}%,location_city.ilike.%${safeQ}%,location_state.ilike.%${safeQ}%`
      );
    }

    const { data, error } = await query;
    if (error || !data) return [];
    return data as ArtisanProfile[];
  },
  ["storefront-approved-artisans"],
  { revalidate: STOREFRONT_REVALIDATE_SECONDS, tags: ["storefront"] }
);

export const getApprovedArtisans = cache(
  async (filters?: {
    q?: string;
    state?: string;
    craft?: string;
  }): Promise<ArtisanProfile[]> => {
    const normalized = {
      q: filters?.q || undefined,
      state: filters?.state || undefined,
      craft: filters?.craft || undefined,
    };
    return fetchApprovedArtisansCached(JSON.stringify(normalized));
  }
);

const fetchArtisanBySlugCached = unstable_cache(
  async (slug: string): Promise<ArtisanProfile | null> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("artisan_profiles")
      .select("*")
      .eq("slug", slug)
      .eq("application_status", "approved")
      .maybeSingle();

    if (error || !data) return null;
    return data as ArtisanProfile;
  },
  ["storefront-artisan-by-slug"],
  { revalidate: STOREFRONT_REVALIDATE_SECONDS, tags: ["storefront"] }
);

export const getArtisanBySlug = cache(
  async (slug: string): Promise<ArtisanProfile | null> => {
    return fetchArtisanBySlugCached(slug);
  }
);

export const getHomeStorefrontData = unstable_cache(
  async () => {
    const [categories, featuredRes, latestRes, dealsRes, ratingRes, artisans] =
      await Promise.all([
        fetchActiveCategoriesCached(),
        queryPublishedProducts({ featuredOnly: true, pageSize: 8 }),
        queryPublishedProducts({ pageSize: 8 }),
        queryPublishedProducts({ dealsOnly: true, pageSize: 4 }),
        queryPublishedProducts({ sort: "rating", pageSize: 4 }),
        fetchApprovedArtisansCached("{}"),
      ]);

    const featuredProducts =
      featuredRes.products.length > 0 ? featuredRes.products : latestRes.products;

    return {
      categories,
      featuredProducts,
      dealProducts: dealsRes.products,
      topRatedProducts: ratingRes.products,
      artisans,
    };
  },
  ["storefront-home-bundle"],
  { revalidate: STOREFRONT_REVALIDATE_SECONDS, tags: ["storefront"] }
);
