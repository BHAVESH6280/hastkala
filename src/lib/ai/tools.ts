import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { SessionContext } from "@/lib/auth/session";
import { translateText } from "./translate";

export interface ProductCardSummary {
  id: string;
  slug: string;
  title: string;
  title_hi: string | null;
  price_inr: number;
  compare_at_price_inr: number | null;
  stock_quantity: number;
  primary_image_url: string | null;
  origin_region: string | null;
  avg_rating: number;
  artisan_name: string;
  artisan_slug: string;
  category_name: string;
}

export interface ArtisanSummary {
  id: string;
  slug: string;
  studio_name: string;
  craft_specialization: string;
  location_city: string;
  location_state: string;
  verified_badge: boolean;
  avatar_url: string | null;
}

export interface ProductDraftPayload {
  title: string;
  title_hi?: string;
  category_id: string;
  category_name: string;
  short_description: string;
  description: string;
  craft_story: string;
  materials: string;
  origin_region: string;
  dimensions?: string;
  care_instructions?: string;
  price_inr: number | null;
  stock_quantity: number;
}

export interface ClientUiAction {
  type: "navigate" | "add_to_cart" | "remove_from_cart" | "fill_product_draft";
  requiresConfirmation?: boolean;
  label: string;
  url?: string;
  product?: {
    productId: string;
    slug: string;
    title: string;
    titleHi: string | null;
    priceInr: number;
    image: string | null;
    artisanName: string;
    artisanSlug: string;
    stockQuantity: number;
    quantity: number;
  };
  productId?: string;
  draft?: ProductDraftPayload;
}

export interface ToolExecutionAccumulator {
  products: ProductCardSummary[];
  artisans: ArtisanSummary[];
  clientActions: ClientUiAction[];
  toolsUsed: string[];
  draftListing: ProductDraftPayload | null;
}

const ALLOWLISTED_STATIC_ROUTES = new Set([
  "/",
  "/products",
  "/categories",
  "/artisans",
  "/cart",
  "/wishlist",
  "/orders",
  "/account",
  "/checkout",
  "/auth",
  "/about",
  "/contact",
  "/shipping-policy",
  "/returns-policy",
  "/privacy-policy",
  "/terms",
  "/artisan/onboarding",
  "/seller",
  "/seller/products",
  "/seller/products/new",
  "/seller/orders",
  "/seller/profile",
]);

export function isSafeMarketplaceRoute(route: string): boolean {
  const trimmed = route.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return false;
  const basePath = trimmed.split("?")[0];
  if (ALLOWLISTED_STATIC_ROUTES.has(basePath)) return true;
  if (/^\/products\/[a-z0-9-]+$/i.test(basePath)) return true;
  if (/^\/artisans\/[a-z0-9-]+$/i.test(basePath)) return true;
  if (/^\/orders\/[0-9a-f-]+$/i.test(basePath)) return true;
  return false;
}

export const AI_TOOL_DECLARATIONS = [
  {
    type: "function" as const,
    name: "search_products",
    description:
      "Search and filter approved HASTKALA handcrafted products by keyword, category, price range in INR, origin region, rating, or stock availability.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Keywords e.g. pottery, saree, wooden toy, brass" },
        category_slug: {
          type: "string",
          description:
            "Optional category slug: pottery-ceramics, textiles, home-decor, jewellery, paintings, woodcraft",
        },
        max_price: { type: "number", description: "Maximum price in INR" },
        min_price: { type: "number", description: "Minimum price in INR" },
        origin_region: { type: "string", description: "City or state e.g. Rajasthan, Jaipur, Bihar" },
        deals_only: { type: "boolean" },
        sort: { type: "string", enum: ["newest", "price_asc", "price_desc", "rating"] },
        limit: { type: "number" },
      },
    },
  },
  {
    type: "function" as const,
    name: "compare_products",
    description: "Fetch side-by-side details of 2 to 4 products by their slugs.",
    parameters: {
      type: "object",
      properties: {
        slugs: {
          type: "array",
          items: { type: "string" },
        },
      },
      required: ["slugs"],
    },
  },
  {
    type: "function" as const,
    name: "get_categories",
    description: "List all active handicraft categories on HASTKALA.",
    parameters: { type: "object", properties: {} },
  },
  {
    type: "function" as const,
    name: "search_artisans",
    description: "Search verified artisan studios by craft, studio name, city, or state.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string" },
        state: { type: "string" },
      },
    },
  },
  {
    type: "function" as const,
    name: "get_my_orders",
    description:
      "Retrieve the currently authenticated customer's own recent orders and status. Fails safely if user is not signed in.",
    parameters: {
      type: "object",
      properties: {
        limit: { type: "number" },
      },
    },
  },
  {
    type: "function" as const,
    name: "navigate_to",
    description:
      "Navigate the user to an allowlisted HASTKALA page such as /cart, /wishlist, /orders, /products, /categories, /artisans, /seller, /seller/products/new, or a product page.",
    parameters: {
      type: "object",
      properties: {
        route: { type: "string" },
        label: { type: "string" },
      },
      required: ["route"],
    },
  },
  {
    type: "function" as const,
    name: "add_to_cart_action",
    description:
      "Queue adding a published product (validated by slug or product_id on the server) to the user's shopping basket. Requires user confirmation for safety.",
    parameters: {
      type: "object",
      properties: {
        slug: { type: "string" },
        product_id: { type: "string" },
        quantity: { type: "number" },
      },
    },
  },
  {
    type: "function" as const,
    name: "remove_from_cart_action",
    description: "Queue removing a product from the user's cart with user confirmation.",
    parameters: {
      type: "object",
      properties: {
        product_id: { type: "string" },
        title: { type: "string" },
      },
      required: ["product_id"],
    },
  },
  {
    type: "function" as const,
    name: "explain_policy",
    description:
      "Retrieve official HASTKALA marketplace policies on shipping, Cash on Delivery, returns, privacy, or artisan onboarding.",
    parameters: {
      type: "object",
      properties: {
        topic: {
          type: "string",
          enum: ["shipping", "cod", "returns", "privacy", "artisan_onboarding"],
        },
      },
      required: ["topic"],
    },
  },
  {
    type: "function" as const,
    name: "get_seller_inventory_and_orders",
    description:
      "For signed-in approved artisans: inspect their own stock levels, low-stock items, and pending fulfillment orders.",
    parameters: { type: "object", properties: {} },
  },
  {
    type: "function" as const,
    name: "draft_product_listing",
    description:
      "Create a reviewable product listing draft from an artisan's spoken or typed description, suggesting title, description, craft story, materials, category, and extracted INR price. Never auto-publishes.",
    parameters: {
      type: "object",
      properties: {
        title: { type: "string" },
        title_hi: { type: "string" },
        category_slug: { type: "string" },
        short_description: { type: "string" },
        description: { type: "string" },
        craft_story: { type: "string" },
        materials: { type: "string" },
        origin_region: { type: "string" },
        dimensions: { type: "string" },
        care_instructions: { type: "string" },
        price_inr: { type: "number" },
        stock_quantity: { type: "number" },
      },
      required: ["title", "description", "category_slug"],
    },
  },
  {
    type: "function" as const,
    name: "translate_content",
    description: "Translate text or a product description into a target Indian language or English.",
    parameters: {
      type: "object",
      properties: {
        text: { type: "string" },
        target_locale: { type: "string" },
      },
      required: ["text", "target_locale"],
    },
  },
];

export async function executeAiTool(
  name: string,
  args: Record<string, unknown>,
  sessionCtx: SessionContext,
  acc: ToolExecutionAccumulator,
  currentRoute?: string
): Promise<Record<string, unknown>> {
  acc.toolsUsed.push(name);
  const publicClient = createPublicSupabaseClient();

  switch (name) {
    case "get_categories": {
      if (!publicClient) return { error: "Database unavailable" };
      const { data } = await publicClient
        .from("categories")
        .select("id, name, name_hi, slug, description")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      return { categories: data ?? [] };
    }

    case "search_products": {
      if (!publicClient) return { error: "Database unavailable" };
      const limit = Math.min(8, Math.max(1, Number(args.limit) || 6));

      let categoryId: string | null = null;
      if (typeof args.category_slug === "string" && args.category_slug.trim()) {
        const { data: cat } = await publicClient
          .from("categories")
          .select("id")
          .eq("slug", args.category_slug.trim())
          .maybeSingle();
        if (cat) categoryId = cat.id;
      }

      let q = publicClient
        .from("products")
        .select(
          `
          id, slug, title, title_hi, price_inr, compare_at_price_inr, stock_quantity,
          primary_image_url, origin_region, avg_rating,
          category:categories (name),
          artisan:artisan_profiles!inner (studio_name, slug, application_status)
        `
        )
        .eq("is_active", true)
        .eq("moderation_status", "approved")
        .eq("artisan.application_status", "approved");

      if (categoryId) q = q.eq("category_id", categoryId);
      if (typeof args.max_price === "number") q = q.lte("price_inr", args.max_price);
      if (typeof args.min_price === "number") q = q.gte("price_inr", args.min_price);
      if (typeof args.origin_region === "string" && args.origin_region.trim()) {
        q = q.ilike("origin_region", `%${args.origin_region.trim()}%`);
      }
      if (args.deals_only === true) {
        q = q.not("compare_at_price_inr", "is", null);
      }
      if (typeof args.query === "string" && args.query.trim()) {
        const safeQ = args.query.trim().replace(/[,%()]/g, " ");
        q = q.or(
          `title.ilike.%${safeQ}%,short_description.ilike.%${safeQ}%,description.ilike.%${safeQ}%,materials.ilike.%${safeQ}%,origin_region.ilike.%${safeQ}%`
        );
      }

      switch (args.sort) {
        case "price_asc":
          q = q.order("price_inr", { ascending: true });
          break;
        case "price_desc":
          q = q.order("price_inr", { ascending: false });
          break;
        case "rating":
          q = q.order("avg_rating", { ascending: false });
          break;
        default:
          q = q.order("created_at", { ascending: false });
      }

      const { data } = await q.limit(limit);
      const rows = (data ?? []) as Array<Record<string, unknown>>;
      const mapped: ProductCardSummary[] = rows.map((r) => {
        const art = r.artisan as { studio_name?: string; slug?: string } | null;
        const cat = r.category as { name?: string } | null;
        return {
          id: String(r.id),
          slug: String(r.slug),
          title: String(r.title),
          title_hi: (r.title_hi as string | null) ?? null,
          price_inr: Number(r.price_inr),
          compare_at_price_inr:
            r.compare_at_price_inr !== null ? Number(r.compare_at_price_inr) : null,
          stock_quantity: Number(r.stock_quantity),
          primary_image_url: (r.primary_image_url as string | null) ?? null,
          origin_region: (r.origin_region as string | null) ?? null,
          avg_rating: Number(r.avg_rating ?? 0),
          artisan_name: art?.studio_name ?? "HASTKALA Artisan",
          artisan_slug: art?.slug ?? "",
          category_name: cat?.name ?? "Handicraft",
        };
      });

      acc.products.push(...mapped);
      return {
        count: mapped.length,
        products: mapped,
      };
    }

    case "compare_products": {
      if (!publicClient) return { error: "Database unavailable" };
      const slugs = Array.isArray(args.slugs)
        ? args.slugs.filter((s): s is string => typeof s === "string").slice(0, 4)
        : [];
      if (slugs.length === 0) return { error: "No product slugs provided" };

      const { data } = await publicClient
        .from("products")
        .select(
          "id, slug, title, price_inr, materials, dimensions, origin_region, avg_rating, stock_quantity, artisan:artisan_profiles!inner(studio_name, application_status)"
        )
        .in("slug", slugs)
        .eq("is_active", true)
        .eq("moderation_status", "approved")
        .eq("artisan.application_status", "approved");

      return { comparison: data ?? [] };
    }

    case "search_artisans": {
      if (!publicClient) return { error: "Database unavailable" };
      let q = publicClient
        .from("artisan_profiles")
        .select(
          "id, slug, studio_name, craft_specialization, location_city, location_state, verified_badge, avatar_url"
        )
        .eq("application_status", "approved")
        .order("verified_badge", { ascending: false })
        .limit(6);

      if (typeof args.state === "string" && args.state.trim()) {
        q = q.ilike("location_state", `%${args.state.trim()}%`);
      }
      if (typeof args.query === "string" && args.query.trim()) {
        const safeQ = args.query.trim().replace(/[,%()]/g, " ");
        q = q.or(
          `studio_name.ilike.%${safeQ}%,craft_specialization.ilike.%${safeQ}%,location_city.ilike.%${safeQ}%,location_state.ilike.%${safeQ}%`
        );
      }

      const { data } = await q;
      const artisans = (data ?? []) as ArtisanSummary[];
      acc.artisans.push(...artisans);
      return { count: artisans.length, artisans };
    }

    case "get_my_orders": {
      if (!sessionCtx.user) {
        return {
          error: "UNAUTHORIZED",
          message:
            "Authentication required. Ask the user to sign in at /auth before viewing their private order status.",
        };
      }
      const serverSupabase = await createServerSupabaseClient();
      if (!serverSupabase) return { error: "Database unavailable" };

      const limit = Math.min(10, Math.max(1, Number(args.limit) || 5));
      const { data, error } = await serverSupabase
        .from("orders")
        .select(
          "id, order_number, order_status, payment_method, payment_status, total_inr, tracking_number, courier_name, created_at, order_items(product_title, quantity, fulfillment_status)"
        )
        .eq("customer_id", sessionCtx.user.id)
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error) return { error: error.message };
      return { orders: data ?? [] };
    }

    case "navigate_to": {
      const route = typeof args.route === "string" ? args.route.trim() : "/";
      if (!isSafeMarketplaceRoute(route)) {
        return { error: "Navigation blocked: route is outside the HASTKALA allowlist." };
      }

      const requiresConfirmation = route.startsWith("/checkout");
      acc.clientActions.push({
        type: "navigate",
        url: route,
        label:
          typeof args.label === "string" && args.label.trim()
            ? args.label.trim()
            : `Open ${route}`,
        requiresConfirmation,
      });

      return {
        scheduled_navigation: route,
        requires_confirmation: requiresConfirmation,
      };
    }

    case "add_to_cart_action": {
      if (!publicClient) return { error: "Database unavailable" };
      let slug = typeof args.slug === "string" ? args.slug.trim() : "";
      const productId =
        typeof args.product_id === "string" ? args.product_id.trim() : "";

      if (!slug && !productId && currentRoute?.startsWith("/products/")) {
        slug = currentRoute.replace("/products/", "").split("?")[0];
      }

      if (!slug && !productId) {
        return { error: "Specify a product slug or open a product page first." };
      }

      let q = publicClient
        .from("products")
        .select(
          "id, slug, title, title_hi, price_inr, primary_image_url, images, stock_quantity, artisan:artisan_profiles!inner(studio_name, slug, application_status)"
        )
        .eq("is_active", true)
        .eq("moderation_status", "approved")
        .eq("artisan.application_status", "approved");

      q = productId ? q.eq("id", productId) : q.eq("slug", slug);

      const { data: prod } = await q.maybeSingle();
      if (!prod) {
        return { error: "Product not found or currently unavailable." };
      }
      if (Number(prod.stock_quantity) <= 0) {
        return { error: "Product is currently sold out." };
      }

      const qty = Math.min(Math.max(1, Math.floor(Number(args.quantity) || 1)), Number(prod.stock_quantity), 10);
      const art = prod.artisan as unknown as { studio_name?: string; slug?: string } | null;

      // Authoritative DB price & stock — never trust client prices
      acc.clientActions.push({
        type: "add_to_cart",
        requiresConfirmation: true,
        label: `Add ${qty} × ${prod.title} (₹${prod.price_inr}) to cart`,
        product: {
          productId: prod.id,
          slug: prod.slug,
          title: prod.title,
          titleHi: prod.title_hi ?? null,
          priceInr: Number(prod.price_inr),
          image: prod.primary_image_url ?? prod.images?.[0] ?? null,
          artisanName: art?.studio_name ?? "HASTKALA Artisan",
          artisanSlug: art?.slug ?? "",
          stockQuantity: Number(prod.stock_quantity),
          quantity: qty,
        },
      });

      return {
        pending_confirmation: true,
        product: { id: prod.id, title: prod.title, price_inr: Number(prod.price_inr), quantity: qty },
      };
    }

    case "remove_from_cart_action": {
      const productId =
        typeof args.product_id === "string" ? args.product_id.trim() : "";
      if (!productId) return { error: "product_id required" };
      acc.clientActions.push({
        type: "remove_from_cart",
        requiresConfirmation: true,
        productId,
        label: `Remove ${typeof args.title === "string" ? args.title : "item"} from cart`,
      });
      return { pending_confirmation: true, product_id: productId };
    }

    case "explain_policy": {
      const topic = String(args.topic ?? "shipping");
      const policies: Record<string, string> = {
        shipping:
          "Pan-India shipping via verified artisan dispatch. Complimentary shipping on orders of ₹1,499 or above; ₹99 flat shipping below ₹1,499. Delivery typically takes 4–7 business days.",
        cod: "Cash on Delivery (COD) is available across India. Patrons pay upon doorstep delivery via cash or UPI.",
        returns:
          "HASTKALA offers a Craft Authenticity Guarantee. Damaged or mismatched items can be reported for return/replacement review.",
        privacy:
          "Customer addresses, phone numbers, and order histories are private and protected by Supabase Row Level Security. HASTKALA AI never accesses another customer's orders.",
        artisan_onboarding:
          "Artisans can apply at /artisan/onboarding. Once approved by HASTKALA admins, they unlock Seller Studio (/seller) to list crafts and fulfill orders.",
      };
      return { topic, policy: policies[topic] ?? policies.shipping };
    }

    case "get_seller_inventory_and_orders": {
      if (!sessionCtx.user) {
        return { error: "UNAUTHORIZED", message: "Please sign in first." };
      }
      if (
        !sessionCtx.artisanProfile ||
        sessionCtx.artisanProfile.application_status !== "approved"
      ) {
        return {
          error: "ARTISAN_REQUIRED",
          message:
            "Approved artisan profile required. User can apply or check status at /artisan/onboarding.",
        };
      }
      const serverSupabase = await createServerSupabaseClient();
      if (!serverSupabase) return { error: "Database unavailable" };

      const [{ data: products }, { data: orderItems }] = await Promise.all([
        serverSupabase
          .from("products")
          .select("id, title, price_inr, stock_quantity, low_stock_threshold, moderation_status, is_active")
          .eq("artisan_id", sessionCtx.artisanProfile.id)
          .order("stock_quantity", { ascending: true })
          .limit(20),
        serverSupabase
          .from("order_items")
          .select("id, product_title, quantity, line_total_inr, fulfillment_status, created_at")
          .eq("artisan_id", sessionCtx.artisanProfile.id)
          .order("created_at", { ascending: false })
          .limit(15),
      ]);

      return {
        studio_name: sessionCtx.artisanProfile.studio_name,
        products: products ?? [],
        recent_order_items: orderItems ?? [],
      };
    }

    case "draft_product_listing": {
      if (!publicClient) return { error: "Database unavailable" };
      const { data: categories } = await publicClient
        .from("categories")
        .select("id, name, slug")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      const catList = (categories ?? []) as Array<{
        id: string;
        name: string;
        slug: string;
      }>;
      const requestedSlug =
        typeof args.category_slug === "string" ? args.category_slug.trim() : "";
      const matchedCat =
        catList.find((c) => c.slug === requestedSlug) ??
        catList.find((c) =>
          c.name.toLowerCase().includes(requestedSlug.toLowerCase())
        ) ??
        catList[0];

      if (!matchedCat) {
        return { error: "No active categories available in database." };
      }

      const rawPrice = Number(args.price_inr);
      const draft: ProductDraftPayload = {
        title: String(args.title ?? "Handcrafted Artisan Piece").trim(),
        title_hi:
          typeof args.title_hi === "string" && args.title_hi.trim()
            ? args.title_hi.trim()
            : undefined,
        category_id: matchedCat.id,
        category_name: matchedCat.name,
        short_description: String(args.short_description ?? "").trim(),
        description: String(args.description ?? "").trim(),
        craft_story: String(args.craft_story ?? "").trim(),
        materials: String(args.materials ?? "").trim(),
        origin_region: String(args.origin_region ?? "").trim(),
        dimensions:
          typeof args.dimensions === "string" ? args.dimensions.trim() : undefined,
        care_instructions:
          typeof args.care_instructions === "string"
            ? args.care_instructions.trim()
            : undefined,
        price_inr: !Number.isNaN(rawPrice) && rawPrice > 0 ? Math.round(rawPrice) : null,
        stock_quantity: Math.max(1, Math.floor(Number(args.stock_quantity) || 5)),
      };

      acc.draftListing = draft;
      acc.clientActions.push({
        type: "fill_product_draft",
        requiresConfirmation: true,
        url: "/seller/products/new",
        label: `Review & Fill "${draft.title}" in Seller Form`,
        draft,
      });

      return {
        draft_created: true,
        auto_published: false,
        note: "Draft prepared for artisan review. Never auto-published.",
        draft,
      };
    }

    case "translate_content": {
      const text = typeof args.text === "string" ? args.text : "";
      const targetLocale =
        typeof args.target_locale === "string" ? args.target_locale : "hi";
      if (!text.trim()) return { error: "No text provided" };
      const res = await translateText({ text, targetLocale });
      return res;
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}
