-- HASTKALA Migration 0004: Move trigger SECURITY DEFINER functions to private schema
-- and explicitly revoke anon/PUBLIC execute privileges on RPCs.

-- 1. Move trigger functions into non-exposed `private` schema
CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, preferred_locale)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''), split_part(COALESCE(NEW.email, 'User'), '@', 1)),
    CASE WHEN NEW.raw_user_meta_data->>'preferred_locale' = 'hi' THEN 'hi' ELSE 'en' END
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.recalculate_product_rating()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  target_product_id uuid;
  v_avg numeric(3, 2);
  v_count integer;
BEGIN
  target_product_id := COALESCE(NEW.product_id, OLD.product_id);

  SELECT
    COALESCE(ROUND(AVG(rating)::numeric, 2), 0.00),
    COUNT(*)::integer
  INTO v_avg, v_count
  FROM public.product_reviews
  WHERE product_id = target_product_id
    AND status = 'published';

  UPDATE public.products
  SET avg_rating = v_avg,
      review_count = v_count
  WHERE id = target_product_id;

  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION private.protect_artisan_admin_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF (select auth.uid()) IS NOT NULL AND NOT private.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.application_status := 'pending';
      NEW.verified_badge := false;
      NEW.rejection_reason := NULL;
      NEW.reviewed_by := NULL;
      NEW.reviewed_at := NULL;
    ELSIF TG_OP = 'UPDATE' THEN
      IF OLD.application_status = 'rejected' AND NEW.application_status = 'pending' THEN
        NEW.rejection_reason := NULL;
        NEW.reviewed_by := NULL;
        NEW.reviewed_at := NULL;
      ELSE
        NEW.application_status := OLD.application_status;
        NEW.rejection_reason := OLD.rejection_reason;
        NEW.reviewed_by := OLD.reviewed_by;
        NEW.reviewed_at := OLD.reviewed_at;
      END IF;
      NEW.verified_badge := OLD.verified_badge;
      NEW.user_id := OLD.user_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.protect_product_moderation_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF (select auth.uid()) IS NOT NULL AND NOT private.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.moderation_status := 'pending';
      NEW.moderation_note := NULL;
      NEW.is_featured := false;
      NEW.avg_rating := 0.00;
      NEW.review_count := 0;
    ELSIF TG_OP = 'UPDATE' THEN
      IF OLD.moderation_status = 'rejected' AND NEW.moderation_status = 'pending' THEN
        NEW.moderation_note := NULL;
      ELSE
        NEW.moderation_status := OLD.moderation_status;
        NEW.moderation_note := OLD.moderation_note;
      END IF;
      NEW.is_featured := OLD.is_featured;
      NEW.avg_rating := OLD.avg_rating;
      NEW.review_count := OLD.review_count;
      NEW.artisan_id := OLD.artisan_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.enrich_product_review()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_order_id uuid;
BEGIN
  IF (select auth.uid()) IS NOT NULL AND NOT private.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.status := 'published';
      NEW.moderation_note := NULL;
    ELSE
      NEW.status := OLD.status;
      NEW.moderation_note := OLD.moderation_note;
    END IF;
  END IF;

  SELECT oi.order_id
  INTO v_order_id
  FROM public.order_items oi
  JOIN public.orders o ON o.id = oi.order_id
  WHERE o.customer_id = NEW.user_id
    AND oi.product_id = NEW.product_id
    AND o.order_status <> 'cancelled'
  ORDER BY o.created_at DESC
  LIMIT 1;

  SELECT COALESCE(NULLIF(trim(p.full_name), ''), 'HASTKALA Patron')
  INTO NEW.reviewer_name
  FROM public.profiles p
  WHERE p.id = NEW.user_id;

  NEW.order_id := v_order_id;
  NEW.is_verified_purchase := (v_order_id IS NOT NULL);
  RETURN NEW;
END;
$$;

-- Rebind triggers to private functions
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.handle_new_user();

DROP TRIGGER IF EXISTS trg_reviews_recalculate ON public.product_reviews;
CREATE TRIGGER trg_reviews_recalculate
  AFTER INSERT OR UPDATE OR DELETE ON public.product_reviews
  FOR EACH ROW EXECUTE FUNCTION private.recalculate_product_rating();

DROP TRIGGER IF EXISTS trg_protect_artisan_admin_fields ON public.artisan_profiles;
CREATE TRIGGER trg_protect_artisan_admin_fields
  BEFORE INSERT OR UPDATE ON public.artisan_profiles
  FOR EACH ROW EXECUTE FUNCTION private.protect_artisan_admin_fields();

DROP TRIGGER IF EXISTS trg_protect_product_moderation_fields ON public.products;
CREATE TRIGGER trg_protect_product_moderation_fields
  BEFORE INSERT OR UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION private.protect_product_moderation_fields();

DROP TRIGGER IF EXISTS trg_enrich_product_review ON public.product_reviews;
CREATE TRIGGER trg_enrich_product_review
  BEFORE INSERT OR UPDATE ON public.product_reviews
  FOR EACH ROW EXECUTE FUNCTION private.enrich_product_review();

-- Revoke direct execution on private trigger functions
REVOKE ALL ON FUNCTION private.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.recalculate_product_rating() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.protect_artisan_admin_fields() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.protect_product_moderation_fields() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.enrich_product_review() FROM PUBLIC, anon, authenticated;

-- Drop old public trigger functions
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP FUNCTION IF EXISTS public.recalculate_product_rating();
DROP FUNCTION IF EXISTS public.protect_artisan_admin_fields();
DROP FUNCTION IF EXISTS public.protect_product_moderation_fields();
DROP FUNCTION IF EXISTS public.enrich_product_review();

-- 2. Revoke anon & PUBLIC execution on public RPC functions (authenticated only)
REVOKE ALL ON FUNCTION public.create_order_atomic(jsonb, text, jsonb, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_order_atomic(jsonb, text, jsonb, text, boolean) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_review_artisan(uuid, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_artisan(uuid, text, text, boolean) TO authenticated;

REVOKE ALL ON FUNCTION public.update_order_item_fulfillment(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_order_item_fulfillment(uuid, text, text, text) TO authenticated;
