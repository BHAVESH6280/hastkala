import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/supabase/env";
import {
  getApprovedArtisans,
  getPublishedProducts,
} from "@/lib/queries/storefront";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes = [
    "",
    "/products",
    "/categories",
    "/artisans",
    "/about",
    "/contact",
    "/privacy-policy",
    "/terms",
    "/shipping-policy",
    "/returns-policy",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  const [{ products }, artisans] = await Promise.all([
    getPublishedProducts({ pageSize: 48 }),
    getApprovedArtisans(),
  ]);

  const productRoutes = products.map((p) => ({
    url: `${baseUrl}/products/${p.slug}`,
    lastModified: new Date(p.updated_at),
    changeFrequency: "daily" as const,
    priority: 0.9,
  }));

  const artisanRoutes = artisans.map((a) => ({
    url: `${baseUrl}/artisans/${a.slug}`,
    lastModified: new Date(a.updated_at),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...productRoutes, ...artisanRoutes];
}
