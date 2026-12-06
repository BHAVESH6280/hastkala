-- HASTKALA Migration 0006: 22 Indian Languages (Eighth Schedule), Product Translations & AI Conversations

-- ---------------------------------------------------------------------------
-- 1. EXPAND profiles.preferred_locale FOR ALL INDIAN LANGUAGES & DIALECT TAGS
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_preferred_locale_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_preferred_locale_check
  CHECK (preferred_locale ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$');

CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_locale text;
BEGIN
  v_locale := COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'preferred_locale'), ''), 'en');
  IF v_locale !~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$' THEN
    v_locale := 'en';
  END IF;

  INSERT INTO public.profiles (id, email, phone, full_name, preferred_locale)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.phone,
    COALESCE(
      NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
      NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
      NULLIF(NEW.phone, ''),
      'HASTKALA Patron'
    ),
    v_locale
  )
  ON CONFLICT (id) DO UPDATE
    SET email = COALESCE(EXCLUDED.email, public.profiles.email),
        phone = COALESCE(EXCLUDED.phone, public.profiles.phone);

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.handle_new_user() FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. SCALABLE MULTILINGUAL PRODUCT TRANSLATIONS
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_translations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  locale text NOT NULL CHECK (locale ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$'),
  source_locale text NOT NULL DEFAULT 'en' CHECK (source_locale ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$'),
  title text NOT NULL,
  short_description text NOT NULL DEFAULT '',
  description text NOT NULL,
  craft_story text NOT NULL DEFAULT '',
  materials text,
  care_instructions text,
  is_ai_generated boolean NOT NULL DEFAULT false,
  ai_provider text,
  is_edited_by_seller boolean NOT NULL DEFAULT false,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, locale)
);

CREATE INDEX IF NOT EXISTS idx_product_translations_product_locale
  ON public.product_translations(product_id, locale);
CREATE INDEX IF NOT EXISTS idx_product_translations_locale
  ON public.product_translations(locale);
CREATE INDEX IF NOT EXISTS idx_product_translations_updated_by
  ON public.product_translations(updated_by);

DROP TRIGGER IF EXISTS trg_product_translations_updated_at ON public.product_translations;
CREATE TRIGGER trg_product_translations_updated_at
  BEFORE UPDATE ON public.product_translations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.product_translations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "product_translations_public_read" ON public.product_translations;
CREATE POLICY "product_translations_public_read"
  ON public.product_translations
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.products p
      JOIN public.artisan_profiles ap ON ap.id = p.artisan_id
      WHERE p.id = product_translations.product_id
        AND (
          (p.is_active = true AND p.moderation_status = 'approved' AND ap.application_status = 'approved')
          OR ap.user_id = (select auth.uid())
          OR private.is_admin()
        )
    )
  );

DROP POLICY IF EXISTS "product_translations_seller_write" ON public.product_translations;
CREATE POLICY "product_translations_seller_write"
  ON public.product_translations
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.products p
      WHERE p.id = product_translations.product_id
        AND (private.is_artisan_owner(p.artisan_id) OR private.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.products p
      WHERE p.id = product_translations.product_id
        AND (private.is_artisan_owner(p.artisan_id) OR private.is_admin())
    )
  );

-- ---------------------------------------------------------------------------
-- 3. AUTHENTICATED AI ASSISTANT CONVERSATION HISTORY (PRIVATE PER USER)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  locale text NOT NULL DEFAULT 'en' CHECK (locale ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$'),
  messages jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);

CREATE INDEX IF NOT EXISTS idx_ai_conversations_user_id ON public.ai_conversations(user_id);

DROP TRIGGER IF EXISTS trg_ai_conversations_updated_at ON public.ai_conversations;
CREATE TRIGGER trg_ai_conversations_updated_at
  BEFORE UPDATE ON public.ai_conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ai_conversations_owner_only" ON public.ai_conversations;
CREATE POLICY "ai_conversations_owner_only"
  ON public.ai_conversations
  FOR ALL
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);
