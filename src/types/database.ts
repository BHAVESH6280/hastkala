export type Locale = string;

export interface ProductTranslation {
  id: string;
  product_id: string;
  locale: string;
  source_locale: string;
  title: string;
  short_description: string;
  description: string;
  craft_story: string;
  materials: string | null;
  care_instructions: string | null;
  is_ai_generated: boolean;
  ai_provider: string | null;
  is_edited_by_seller: boolean;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export type AppRole = "customer" | "artisan" | "admin";

export type ArtisanApplicationStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "suspended";

export type ModerationStatus = "pending" | "approved" | "rejected";

export type OrderStatus =
  | "placed"
  | "confirmed"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentMethod = "cod";

export type PaymentStatus =
  | "pending"
  | "authorized"
  | "paid"
  | "failed"
  | "refunded";

export type ReviewStatus = "published" | "hidden" | "flagged";

export interface Profile {
  id: string;
  email: string | null;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  preferred_locale: Locale;
  created_at: string;
  updated_at: string;
}

export interface UserRoleRow {
  id: string;
  user_id: string;
  role: AppRole;
  assigned_by: string | null;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  name_hi: string;
  slug: string;
  description: string;
  description_hi: string;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ArtisanProfile {
  id: string;
  user_id: string;
  studio_name: string;
  slug: string;
  craft_specialization: string;
  location_city: string;
  location_state: string;
  years_of_experience: number;
  biography: string;
  story: string;
  story_hi: string | null;
  heritage_technique: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  application_status: ArtisanApplicationStatus;
  rejection_reason: string | null;
  verified_badge: boolean;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  profile?: Pick<Profile, "full_name" | "email" | "avatar_url"> | null;
}

export interface Product {
  id: string;
  artisan_id: string;
  category_id: string;
  title: string;
  title_hi: string | null;
  slug: string;
  short_description: string;
  description: string;
  craft_story: string;
  craft_technique?: string | null;
  materials: string;
  dimensions: string | null;
  care_instructions: string | null;
  origin_region: string | null;
  price_inr: number;
  compare_at_price_inr: number | null;
  stock_quantity: number;
  low_stock_threshold: number;
  sku: string | null;
  images: string[];
  primary_image_url: string | null;
  is_active: boolean;
  is_demo?: boolean;
  seed_key?: string | null;
  moderation_status: ModerationStatus;
  moderation_note: string | null;
  is_featured: boolean;
  avg_rating: number;
  review_count: number;
  created_at: string;
  updated_at: string;
  category?: Pick<Category, "id" | "name" | "name_hi" | "slug"> | null;
  artisan?: Pick<
    ArtisanProfile,
    | "id"
    | "studio_name"
    | "slug"
    | "craft_specialization"
    | "location_city"
    | "location_state"
    | "verified_badge"
    | "avatar_url"
    | "application_status"
  > | null;
  translations?: ProductTranslation[] | null;
}

export interface ProductReview {
  id: string;
  product_id: string;
  user_id: string;
  order_id: string | null;
  rating: number;
  title: string;
  comment: string;
  reviewer_name?: string | null;
  is_verified_purchase: boolean;
  status: ReviewStatus;
  moderation_note: string | null;
  created_at: string;
  updated_at: string;
  profile?: Pick<Profile, "full_name" | "avatar_url"> | null;
  product?: Pick<Product, "id" | "title" | "slug"> | null;
}

export interface Address {
  id: string;
  user_id: string;
  label: string;
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface ShippingAddressSnapshot {
  label?: string;
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2?: string | null;
  landmark?: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  item_id?: string;
  item_status?: OrderStatus;
  timestamp: string;
  note?: string;
}

export interface Order {
  id: string;
  order_number: string;
  customer_id: string;
  shipping_address: ShippingAddressSnapshot;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  subtotal_inr: number;
  shipping_inr: number;
  total_inr: number;
  customer_notes: string | null;
  tracking_number: string | null;
  courier_name: string | null;
  status_history: OrderStatusHistoryEntry[];
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
  customer?: Pick<Profile, "full_name" | "email" | "phone"> | null;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  artisan_id: string;
  product_title: string;
  product_slug: string | null;
  product_image: string | null;
  unit_price_inr: number;
  quantity: number;
  line_total_inr: number;
  fulfillment_status: OrderStatus;
  tracking_number: string | null;
  courier_name: string | null;
  created_at: string;
  updated_at: string;
  order?: Pick<
    Order,
    | "id"
    | "order_number"
    | "customer_id"
    | "shipping_address"
    | "payment_method"
    | "payment_status"
    | "order_status"
    | "created_at"
  > | null;
  artisan?: Pick<ArtisanProfile, "id" | "studio_name" | "slug"> | null;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface WishlistItem {
  id: string;
  user_id: string;
  product_id: string;
  created_at: string;
  product?: Product | null;
}

export interface CartItemLocal {
  productId: string;
  slug: string;
  title: string;
  titleHi?: string | null;
  priceInr: number;
  image: string | null;
  artisanName: string;
  artisanSlug: string;
  stockQuantity: number;
  quantity: number;
}

export interface FounderProfile {
  id: string;
  name: string;
  role_title: string;
  subtitle: string;
  headline: string;
  bio: string;
  inspiration: string;
  vision: string;
  personal_message: string;
  focus_tags: string[];
  portrait_url: string | null;
  updated_by?: string | null;
  created_at?: string;
  updated_at?: string;
}
