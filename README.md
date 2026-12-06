# HASTKALA — Every craft has a story.

A full-stack Indian handicrafts marketplace built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Supabase** (PostgreSQL, Auth, Storage, and Row Level Security), configured for **Vercel** deployment.

---

## 1. Environment Variables

Copy `.env.example` to `.env.local` for local development and configure the same variables in your Vercel project settings:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
COD_ENABLED=true
NEXT_PUBLIC_COD_ENABLED=true
```

### Variable Reference

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Client & Server | Your Supabase project API URL (`https://<ref>.supabase.co`). |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client & Server | Your Supabase public anon/publishable key. |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** | Privileged key kept strictly on the server (never prefix with `NEXT_PUBLIC_`). |
| `NEXT_PUBLIC_SITE_URL` | Client & Server | Canonical site URL (`http://localhost:3000` locally, `https://your-domain.vercel.app` in production). |
| `COD_ENABLED` | Server | Enables/disables Cash on Delivery order placement inside `POST /api/orders` (`true` or `false`). |
| `NEXT_PUBLIC_COD_ENABLED` | Client | Controls Cash on Delivery availability in the Checkout UI (`true` or `false`). |

---

## 2. Supabase Project Configuration & Migrations

1. Create a new project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor** in your Supabase project and execute the five migrations in exact numeric order:
   1. `supabase/migrations/0001_initial_schema.sql` — Tables (`profiles`, `user_roles`, `categories`, `artisan_profiles`, `products`, `addresses`, `orders`, `order_items`, `product_reviews`, `wishlists`, `cart_items`, `notifications`, `contact_messages`), constraints, indexes, and triggers (`set_updated_at`, `ensure_single_default_address`).
   2. `supabase/migrations/0002_rls_and_functions.sql` — Row Level Security policies on all tables, private helper schema, and atomic RPC functions (`create_order_atomic`, `admin_review_artisan`, `update_order_item_fulfillment`).
   3. `supabase/migrations/0003_storage_and_seed.sql` — Storage buckets (`product-images`, `artisan-media`, `avatars`), storage object RLS policies, and initial seed for the 6 core categories.
   4. `supabase/migrations/0004_security_definer_hardening.sql` — Moves trigger `SECURITY DEFINER` functions into the non-exposed `private` schema and revokes `anon`/`PUBLIC` execute permissions on RPCs.
   5. `supabase/migrations/0005_phone_auth_profile_sync.sql` — Syncs phone numbers into `public.profiles` for SMS OTP sign-in and mobile verification.
3. Verify in **Database → Tables** that Row Level Security is enabled on all 13 `public` tables, and verify in **Settings → API / Data API** that the `public` schema is exposed.
4. Verify in **Storage → Buckets** that `product-images`, `artisan-media`, and `avatars` exist and are marked public for read access (with authenticated per-user folder upload policies).

---

## 3. Authentication & Redirect URLs

HASTKALA uses `@supabase/ssr` with Next.js 16 `src/proxy.ts` for cookie session refresh and route protection (`/account`, `/orders`, `/checkout`, `/seller/*`, `/admin/*`, `/artisan/onboarding`), plus `/auth/callback` (`src/app/auth/callback/route.ts`) for email confirmation and password-reset code exchange.

In **Supabase Dashboard → Authentication → URL Configuration**:

1. **Site URL**:
   - Local development: `http://localhost:3000`
   - Production (Vercel): `https://your-production-domain.vercel.app` (or custom domain)
2. **Additional Redirect URLs** (add all applicable entries):
   - `http://localhost:3000/auth/callback`
   - `https://your-production-domain.vercel.app/auth/callback`
   - `https://*-your-vercel-team.vercel.app/auth/callback` (optional wildcard for Vercel Preview deployments)

### Phone / SMS Verification (OTP)

1. Go to **Supabase Dashboard → Authentication → Sign In / Providers → Phone** and enable **Phone**.
2. Configure an SMS provider (Twilio, MessageBird, Vonage, or TextLocal) for live SMS delivery.
3. For free local/staging testing without sending real SMS, add test pairs under **Test Phone Numbers and OTPs** (format without `+`, e.g., `919876543210=123456`) and set **Test OTPs Valid Until**.
4. Users can sign in via `/auth` (**SMS OTP** tab) or verify their mobile number inside `/account` (**SMS Mobile Verification**).

---

## 4. First Admin Bootstrap

Users cannot grant themselves admin privileges from the client—`public.user_roles` allows writes only from existing admins (or the database owner via SQL Editor), and every admin route (`/admin/*`) checks `requireAdminUser()` server-side.

To create your initial administrator:

1. Start the app (or deploy it) and sign up at **`/auth`** with your admin email and password. Confirm your email if email confirmation is enabled in Supabase Auth.
2. Locate your user's UUID:
   - **Option A (Dashboard)**: Open **Supabase Dashboard → Authentication → Users**, locate your email, and copy the **User UID**.
   - **Option B (SQL Editor)**:
     ```sql
     SELECT id, email FROM auth.users WHERE email = 'your-admin@example.com';
     ```
3. Run the following SQL in the **Supabase SQL Editor** (replacing the email or UUID with yours):
   ```sql
   INSERT INTO public.user_roles (user_id, role)
   SELECT id, 'admin'
   FROM auth.users
   WHERE email = 'your-admin@example.com'
   ON CONFLICT (user_id, role) DO NOTHING;
   ```
4. Sign out and sign back in (or refresh `/admin`) to access the Admin Console.

---

## 5. Cash on Delivery (COD) Configuration

- Cash on Delivery is controlled by `COD_ENABLED` (server) and `NEXT_PUBLIC_COD_ENABLED` (client).
- Set both to `"true"` to enable COD checkout, or `"false"` to disable order placement when COD is turned off.
- `POST /api/orders` validates user authentication, shipping address completeness, and COD availability before calling `create_order_atomic`, which verifies live stock and pricing strictly in PostgreSQL.

---

## 6. Local Development & Verification

```bash
npm install
npm run dev
```

Verify types, lint, and production build:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## 7. Vercel Deployment

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the repository in the [Vercel Dashboard](https://vercel.com/new) (Framework Preset: **Next.js**, Root Directory: `./`).
3. Add all 6 environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `COD_ENABLED`, `NEXT_PUBLIC_COD_ENABLED`) for **Production** and **Preview** environments in **Project Settings → Environment Variables**.
   - Note: `src/lib/supabase/env.ts` automatically falls back to `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` if `NEXT_PUBLIC_SITE_URL` is omitted in preview deployments, and `src/app/auth/callback/route.ts` respects `x-forwarded-host` for Vercel preview/production callbacks.
4. Update your **Supabase Authentication → URL Configuration** Redirect URLs to include your Vercel production domain (`/auth/callback`) and preview URL pattern.
5. Trigger a deployment on Vercel.

---

## 8. Troubleshooting

- **Login or email confirmation redirects to `localhost:3000` in production**: Ensure `NEXT_PUBLIC_SITE_URL` is set to your `https://...` Vercel URL and that exact `/auth/callback` URL is added under **Supabase Authentication → URL Configuration → Redirect URLs**.
- **`429: email rate limit exceeded` during signup / confirmation**: Supabase's default built-in mailer on hosted projects is capped at 2 emails/hour project-wide and only sends to org members unless Custom SMTP is configured. To remove this limit:
  1. **Production (Recommended)**: Configure a **Custom SMTP** provider (e.g., Resend, Brevo, SendGrid, or Amazon SES) in **Supabase Dashboard → Authentication → SMTP Settings**, then increase email rate limits under **Authentication → Rate Limits**.
  2. **Local / Testing**: Toggle **Confirm email** off under **Supabase Dashboard → Authentication → Providers → Email** so signups receive an active session immediately without sending confirmation emails.
- **"Supabase environment variables are not configured"**: Confirm `.env.local` (locally) or Vercel Environment Variables contain valid `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` values, then redeploy/restart the dev server.
- **Empty categories or "table does not exist"**: Confirm all three migration files (`0001`, `0002`, `0003`) ran in order in the Supabase SQL Editor and that `public` is enabled under **Data API** settings.
- **Image uploads fail in Seller Studio or Account**: Verify buckets `product-images`, `artisan-media`, and `avatars` exist (created by `0003_storage_and_seed.sql`), files are under 5 MB (2 MB for avatars), and MIME type is JPG, PNG, WebP, or AVIF.
- **Admin pages redirect to `/account?error=admin_required`**: Confirm the user's UUID has an `'admin'` row in `public.user_roles`.
