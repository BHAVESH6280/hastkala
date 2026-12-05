# HASTKALA — Every craft has a story.

A full-stack Indian handicrafts marketplace built from scratch with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Supabase** (PostgreSQL, Auth, Storage, and Row Level Security), configured for **Netlify** deployment.

## Key Capabilities

- **Bilingual Storefront (English & Hindi)**: Curated editorial design in cream, terracotta, and earthy brown (`Cormorant Garamond`, `Plus Jakarta Sans`, and `Noto Sans Devanagari`).
- **Customer Experience**: Live product search, category/price/rating filters, sorting, product detail pages with JSON-LD SEO, artisan studio pages, wishlist, persistent cart (guest `localStorage` synced into Supabase `cart_items` on sign-in), saved addresses, checkout, order history, order tracking timeline, verified-purchase product reviews, and notifications.
- **6 Core Handicraft Categories**: Pottery & Ceramics, Textiles, Home Decor, Jewellery, Paintings, and Woodcraft.
- **Artisan & Seller Studio**: Artisan registration & onboarding workflow, approval status tracking, studio profile & storytelling editor, product CRUD with Supabase Storage uploads (`product-images`, `artisan-media`), stock management, active/inactive toggles, sales overview, and order fulfillment updates.
- **Admin Governance Console**: User & role management (`customer`, `artisan`, `admin`), artisan approval/verification/suspension, product moderation & stock alerts, category management, platform order updates, review moderation, analytics, and platform notifications.
- **Payments Architecture**:
  - **Cash on Delivery (COD)** enabled when `COD_ENABLED=true`.
  - **Razorpay** server-side integration (`/api/payments/razorpay/create-order`, `/verify`, `/webhook`) with HMAC-SHA256 verification. Online payments remain disabled until real merchant credentials (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) are supplied.

## Environment Variables

Copy `.env.example` to `.env.local` and configure:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000

COD_ENABLED=true
NEXT_PUBLIC_COD_ENABLED=true

# Optional: Razorpay activates automatically once real keys are provided
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
```

> **Security Note:** Never expose `SUPABASE_SERVICE_ROLE_KEY` or `RAZORPAY_KEY_SECRET` with a `NEXT_PUBLIC_` prefix.

## Supabase Setup

1. Create a new Supabase project.
2. Run the SQL migrations in order in the Supabase SQL Editor (or via Supabase CLI):
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_and_functions.sql`
   - `supabase/migrations/0003_storage_and_seed.sql`
3. In **Supabase Authentication → URL Configuration**, add your Site URL (`http://localhost:3000` and your Netlify production URL) and Redirect URL `https://your-domain.netlify.app/auth/callback`.
4. **Bootstrapping your first Admin user**:
   Sign up via `/auth` on the site, then run in Supabase SQL Editor:
   ```sql
   INSERT INTO public.user_roles (user_id, role)
   SELECT id, 'admin' FROM auth.users WHERE email = 'your-admin@example.com'
   ON CONFLICT DO NOTHING;
   ```

## Local Development & Verification

```bash
npm install
npm run dev
```

Run checks:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## Netlify Deployment

1. Connect this repository to Netlify (`netlify.toml` is preconfigured with `@netlify/plugin-nextjs`).
2. Add all environment variables from `.env.example` in **Site configuration → Environment variables**.
3. Set `NEXT_PUBLIC_SITE_URL` to your production `https://...` URL.
4. Deploy.
