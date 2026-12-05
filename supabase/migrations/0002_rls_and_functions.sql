-- HASTKALA Row Level Security, Private Authorization Helpers, and Atomic RPC Functions

-- ---------------------------------------------------------------------------
-- 1. PRIVATE SCHEMA & SECURITY DEFINER HELPERS (non-exposed, prevents RLS recursion)
-- ---------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO anon, authenticated;

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = (select auth.uid())
      AND ur.role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION private.is_artisan_owner(p_artisan_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.artisan_profiles ap
    WHERE ap.id = p_artisan_id
      AND ap.user_id = (select auth.uid())
  );
$$;

CREATE OR REPLACE FUNCTION private.is_artisan_for_order(p_order_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.order_items oi
    JOIN public.artisan_profiles ap ON ap.id = oi.artisan_id
    WHERE oi.order_id = p_order_id
      AND ap.user_id = (select auth.uid())
  );
$$;

CREATE OR REPLACE FUNCTION private.is_customer_for_order(p_order_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.orders o
    WHERE o.id = p_order_id
      AND o.customer_id = (select auth.uid())
  );
$$;

GRANT EXECUTE ON FUNCTION private.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.is_artisan_owner(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.is_artisan_for_order(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_customer_for_order(uuid) TO authenticated;

-- ---------------------------------------------------------------------------
-- 2. PROTECTION TRIGGERS (prevent client privilege escalation via REST)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.protect_artisan_admin_fields()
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

DROP TRIGGER IF EXISTS trg_protect_artisan_admin_fields ON public.artisan_profiles;
CREATE TRIGGER trg_protect_artisan_admin_fields
  BEFORE INSERT OR UPDATE ON public.artisan_profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_artisan_admin_fields();

CREATE OR REPLACE FUNCTION public.protect_product_moderation_fields()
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

DROP TRIGGER IF EXISTS trg_protect_product_moderation_fields ON public.products;
CREATE TRIGGER trg_protect_product_moderation_fields
  BEFORE INSERT OR UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.protect_product_moderation_fields();

CREATE OR REPLACE FUNCTION public.enrich_product_review()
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

DROP TRIGGER IF EXISTS trg_enrich_product_review ON public.product_reviews;
CREATE TRIGGER trg_enrich_product_review
  BEFORE INSERT OR UPDATE ON public.product_reviews
  FOR EACH ROW EXECUTE FUNCTION public.enrich_product_review();

-- ---------------------------------------------------------------------------
-- 3. ENABLE ROW LEVEL SECURITY ON ALL TABLES
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artisan_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- 4. RLS POLICIES (single permissive policy per action, (select auth.uid()) cached)
-- ---------------------------------------------------------------------------

-- PROFILES
CREATE POLICY "Users read own profile and admins read all"
  ON public.profiles FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = id OR (select private.is_admin()));

CREATE POLICY "Users and admins update profiles"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = id OR (select private.is_admin()))
  WITH CHECK ((select auth.uid()) = id OR (select private.is_admin()));

-- USER ROLES
CREATE POLICY "Users read own roles and admins read all"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id OR (select private.is_admin()));

CREATE POLICY "Admins insert user roles"
  ON public.user_roles FOR INSERT
  TO authenticated
  WITH CHECK ((select private.is_admin()));

CREATE POLICY "Admins update user roles"
  ON public.user_roles FOR UPDATE
  TO authenticated
  USING ((select private.is_admin()))
  WITH CHECK ((select private.is_admin()));

CREATE POLICY "Admins delete user roles"
  ON public.user_roles FOR DELETE
  TO authenticated
  USING ((select private.is_admin()));

-- CATEGORIES
CREATE POLICY "Public read active categories and admins read all"
  ON public.categories FOR SELECT
  USING (is_active = true OR (select private.is_admin()));

CREATE POLICY "Admins insert categories"
  ON public.categories FOR INSERT
  TO authenticated
  WITH CHECK ((select private.is_admin()));

CREATE POLICY "Admins update categories"
  ON public.categories FOR UPDATE
  TO authenticated
  USING ((select private.is_admin()))
  WITH CHECK ((select private.is_admin()));

CREATE POLICY "Admins delete categories"
  ON public.categories FOR DELETE
  TO authenticated
  USING ((select private.is_admin()));

-- ARTISAN PROFILES
CREATE POLICY "Public read approved artisans, owners & admins see own/all"
  ON public.artisan_profiles FOR SELECT
  USING (
    application_status = 'approved'
    OR (select auth.uid()) = user_id
    OR (select private.is_admin())
  );

CREATE POLICY "Authenticated users submit own artisan application"
  ON public.artisan_profiles FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Artisan owners and admins update artisan profiles"
  ON public.artisan_profiles FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id OR (select private.is_admin()))
  WITH CHECK ((select auth.uid()) = user_id OR (select private.is_admin()));

CREATE POLICY "Admins delete artisan profiles"
  ON public.artisan_profiles FOR DELETE
  TO authenticated
  USING ((select private.is_admin()));

-- PRODUCTS
CREATE POLICY "Public read approved active products; owners & admins read all"
  ON public.products FOR SELECT
  USING (
    (
      is_active = true
      AND moderation_status = 'approved'
      AND EXISTS (
        SELECT 1 FROM public.artisan_profiles ap
        WHERE ap.id = products.artisan_id AND ap.application_status = 'approved'
      )
    )
    OR (select private.is_artisan_owner(artisan_id))
    OR (select private.is_admin())
  );

CREATE POLICY "Approved artisans insert own products"
  ON public.products FOR INSERT
  TO authenticated
  WITH CHECK (
    (select private.is_artisan_owner(artisan_id))
    AND EXISTS (
      SELECT 1 FROM public.artisan_profiles ap
      WHERE ap.id = artisan_id AND ap.application_status = 'approved'
    )
  );

CREATE POLICY "Artisans update own products and admins update any"
  ON public.products FOR UPDATE
  TO authenticated
  USING ((select private.is_artisan_owner(artisan_id)) OR (select private.is_admin()))
  WITH CHECK ((select private.is_artisan_owner(artisan_id)) OR (select private.is_admin()));

CREATE POLICY "Artisans delete own products and admins delete any"
  ON public.products FOR DELETE
  TO authenticated
  USING ((select private.is_artisan_owner(artisan_id)) OR (select private.is_admin()));

-- ADDRESSES
CREATE POLICY "Users and admins read addresses"
  ON public.addresses FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id OR (select private.is_admin()));

CREATE POLICY "Users and admins insert addresses"
  ON public.addresses FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id OR (select private.is_admin()));

CREATE POLICY "Users and admins update addresses"
  ON public.addresses FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id OR (select private.is_admin()))
  WITH CHECK ((select auth.uid()) = user_id OR (select private.is_admin()));

CREATE POLICY "Users and admins delete addresses"
  ON public.addresses FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id OR (select private.is_admin()));

-- ORDERS
CREATE POLICY "Customers, involved artisans, and admins read orders"
  ON public.orders FOR SELECT
  TO authenticated
  USING (
    customer_id = (select auth.uid())
    OR (select private.is_admin())
    OR (select private.is_artisan_for_order(id))
  );

CREATE POLICY "Admins update orders"
  ON public.orders FOR UPDATE
  TO authenticated
  USING ((select private.is_admin()))
  WITH CHECK ((select private.is_admin()));

-- ORDER ITEMS
CREATE POLICY "Customers, owning artisans, and admins read order items"
  ON public.order_items FOR SELECT
  TO authenticated
  USING (
    (select private.is_customer_for_order(order_id))
    OR (select private.is_artisan_owner(artisan_id))
    OR (select private.is_admin())
  );

-- PRODUCT REVIEWS
CREATE POLICY "Public read published reviews; owners & admins read all"
  ON public.product_reviews FOR SELECT
  USING (
    status = 'published'
    OR user_id = (select auth.uid())
    OR (select private.is_admin())
  );

CREATE POLICY "Authenticated users create own reviews"
  ON public.product_reviews FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users update own reviews; admins moderate any"
  ON public.product_reviews FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id OR (select private.is_admin()))
  WITH CHECK ((select auth.uid()) = user_id OR (select private.is_admin()));

CREATE POLICY "Users delete own reviews; admins delete any"
  ON public.product_reviews FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id OR (select private.is_admin()));

-- WISHLISTS
CREATE POLICY "Users read own wishlists"
  ON public.wishlists FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users insert own wishlists"
  ON public.wishlists FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users delete own wishlists"
  ON public.wishlists FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- CART ITEMS
CREATE POLICY "Users read own cart items"
  ON public.cart_items FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users insert own cart items"
  ON public.cart_items FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users update own cart items"
  ON public.cart_items FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users delete own cart items"
  ON public.cart_items FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- NOTIFICATIONS
CREATE POLICY "Users read own notifications and admins read all"
  ON public.notifications FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id OR (select private.is_admin()));

CREATE POLICY "Users mark own notifications read and admins update any"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id OR (select private.is_admin()))
  WITH CHECK ((select auth.uid()) = user_id OR (select private.is_admin()));

CREATE POLICY "Admins insert notifications"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK ((select private.is_admin()));

CREATE POLICY "Users and admins delete notifications"
  ON public.notifications FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id OR (select private.is_admin()));

-- CONTACT MESSAGES
CREATE POLICY "Anyone can submit validated contact messages"
  ON public.contact_messages FOR INSERT
  WITH CHECK (
    length(trim(name)) > 0
    AND length(trim(email)) > 0
    AND length(trim(message)) > 0
    AND (user_id IS NULL OR user_id = (select auth.uid()))
  );

CREATE POLICY "Admins read contact messages"
  ON public.contact_messages FOR SELECT
  TO authenticated
  USING ((select private.is_admin()));

CREATE POLICY "Admins update contact messages"
  ON public.contact_messages FOR UPDATE
  TO authenticated
  USING ((select private.is_admin()))
  WITH CHECK ((select private.is_admin()));

CREATE POLICY "Admins delete contact messages"
  ON public.contact_messages FOR DELETE
  TO authenticated
  USING ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- 5. ATOMIC DATABASE RPC FUNCTIONS
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.create_order_atomic(
  p_shipping_address jsonb,
  p_payment_method text,
  p_items jsonb,
  p_customer_notes text DEFAULT NULL,
  p_cod_enabled boolean DEFAULT true
)
RETURNS TABLE (
  order_id uuid,
  order_number text,
  subtotal_inr numeric,
  shipping_inr numeric,
  total_inr numeric,
  payment_status text,
  order_status text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_order_id uuid;
  v_order_number text;
  v_subtotal numeric(10, 2) := 0;
  v_shipping numeric(10, 2) := 0;
  v_total numeric(10, 2) := 0;
  v_item record;
  v_prod record;
  v_new_stock integer;
  v_admin_row record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to place an order';
  END IF;

  IF p_payment_method <> 'cod' THEN
    RAISE EXCEPTION 'Invalid payment method. Only Cash on Delivery (cod) is supported.';
  END IF;

  IF NOT p_cod_enabled THEN
    RAISE EXCEPTION 'Cash on Delivery is currently disabled';
  END IF;

  IF p_shipping_address IS NULL OR jsonb_typeof(p_shipping_address) <> 'object' THEN
    RAISE EXCEPTION 'Valid shipping address is required';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;

  FOR v_item IN
    SELECT
      (elem->>'product_id')::uuid AS product_id,
      SUM((elem->>'quantity')::integer)::integer AS quantity
    FROM jsonb_array_elements(p_items) AS elem
    GROUP BY (elem->>'product_id')::uuid
    ORDER BY (elem->>'product_id')::uuid
  LOOP
    IF v_item.quantity IS NULL OR v_item.quantity <= 0 OR v_item.quantity > 50 THEN
      RAISE EXCEPTION 'Invalid item quantity';
    END IF;

    SELECT
      p.id,
      p.artisan_id,
      p.title,
      p.slug,
      p.primary_image_url,
      p.images,
      p.price_inr,
      p.stock_quantity,
      p.low_stock_threshold,
      p.is_active,
      p.moderation_status,
      ap.application_status,
      ap.user_id AS artisan_user_id
    INTO v_prod
    FROM public.products p
    JOIN public.artisan_profiles ap ON ap.id = p.artisan_id
    WHERE p.id = v_item.product_id
    FOR UPDATE OF p;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product not found: %', v_item.product_id;
    END IF;

    IF NOT v_prod.is_active OR v_prod.moderation_status <> 'approved' OR v_prod.application_status <> 'approved' THEN
      RAISE EXCEPTION 'Product "%" is currently unavailable for purchase', v_prod.title;
    END IF;

    IF v_prod.stock_quantity < v_item.quantity THEN
      RAISE EXCEPTION 'Insufficient stock for "%". Available: %', v_prod.title, v_prod.stock_quantity;
    END IF;

    v_subtotal := v_subtotal + (v_prod.price_inr * v_item.quantity);
  END LOOP;

  IF v_subtotal >= 1499 THEN
    v_shipping := 0;
  ELSE
    v_shipping := 99;
  END IF;
  v_total := v_subtotal + v_shipping;

  v_order_number := 'HK-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  INSERT INTO public.orders (
    order_number,
    customer_id,
    shipping_address,
    payment_method,
    payment_status,
    order_status,
    subtotal_inr,
    shipping_inr,
    total_inr,
    customer_notes,
    status_history
  )
  VALUES (
    v_order_number,
    v_uid,
    p_shipping_address,
    'cod',
    'pending',
    'placed',
    v_subtotal,
    v_shipping,
    v_total,
    p_customer_notes,
    jsonb_build_array(
      jsonb_build_object(
        'status', 'placed',
        'timestamp', now(),
        'note', 'Order placed with Cash on Delivery'
      )
    )
  )
  RETURNING id INTO v_order_id;

  FOR v_item IN
    SELECT
      (elem->>'product_id')::uuid AS product_id,
      SUM((elem->>'quantity')::integer)::integer AS quantity
    FROM jsonb_array_elements(p_items) AS elem
    GROUP BY (elem->>'product_id')::uuid
    ORDER BY (elem->>'product_id')::uuid
  LOOP
    SELECT
      p.id,
      p.artisan_id,
      p.title,
      p.slug,
      COALESCE(p.primary_image_url, p.images[1]) AS img,
      p.price_inr,
      p.stock_quantity,
      p.low_stock_threshold,
      ap.user_id AS artisan_user_id
    INTO v_prod
    FROM public.products p
    JOIN public.artisan_profiles ap ON ap.id = p.artisan_id
    WHERE p.id = v_item.product_id;

    v_new_stock := v_prod.stock_quantity - v_item.quantity;

    UPDATE public.products
    SET stock_quantity = v_new_stock
    WHERE id = v_prod.id;

    INSERT INTO public.order_items (
      order_id,
      product_id,
      artisan_id,
      product_title,
      product_slug,
      product_image,
      unit_price_inr,
      quantity,
      line_total_inr,
      fulfillment_status
    )
    VALUES (
      v_order_id,
      v_prod.id,
      v_prod.artisan_id,
      v_prod.title,
      v_prod.slug,
      v_prod.img,
      v_prod.price_inr,
      v_item.quantity,
      v_prod.price_inr * v_item.quantity,
      'placed'
    );

    INSERT INTO public.notifications (user_id, type, title, message, link, metadata)
    VALUES (
      v_prod.artisan_user_id,
      'order_placed',
      'New order received: ' || v_order_number,
      format('Customer ordered %s x "%s".', v_item.quantity, v_prod.title),
      '/seller/orders',
      jsonb_build_object('order_id', v_order_id, 'order_number', v_order_number, 'product_id', v_prod.id)
    );

    IF v_new_stock <= v_prod.low_stock_threshold THEN
      INSERT INTO public.notifications (user_id, type, title, message, link, metadata)
      VALUES (
        v_prod.artisan_user_id,
        'low_stock',
        'Low stock alert: ' || v_prod.title,
        format('Only %s unit(s) remaining for "%s".', v_new_stock, v_prod.title),
        '/seller/products',
        jsonb_build_object('product_id', v_prod.id, 'stock_quantity', v_new_stock)
      );

      FOR v_admin_row IN
        SELECT user_id FROM public.user_roles WHERE role = 'admin'
      LOOP
        INSERT INTO public.notifications (user_id, type, title, message, link, metadata)
        VALUES (
          v_admin_row.user_id,
          'low_stock',
          'Low stock alert: ' || v_prod.title,
          format('"%s" is down to %s unit(s).', v_prod.title, v_new_stock),
          '/admin/products',
          jsonb_build_object('product_id', v_prod.id, 'stock_quantity', v_new_stock)
        );
      END LOOP;
    END IF;
  END LOOP;

  INSERT INTO public.notifications (user_id, type, title, message, link, metadata)
  VALUES (
    v_uid,
    'order_placed',
    'Order placed: ' || v_order_number,
    format('Your HASTKALA order %s for Rs %s has been received.', v_order_number, to_char(v_total, 'FM999999990.00')),
    '/orders/' || v_order_id::text,
    jsonb_build_object('order_id', v_order_id, 'order_number', v_order_number)
  );

  DELETE FROM public.cart_items WHERE user_id = v_uid;

  RETURN QUERY SELECT
    v_order_id,
    v_order_number,
    v_subtotal,
    v_shipping,
    v_total,
    'pending'::text,
    'placed'::text;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_review_artisan(
  p_artisan_id uuid,
  p_status text,
  p_reason text DEFAULT NULL,
  p_verified boolean DEFAULT false
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_artisan_user_id uuid;
  v_studio_name text;
BEGIN
  IF v_uid IS NULL OR NOT private.is_admin() THEN
    RAISE EXCEPTION 'Admin privileges required';
  END IF;

  IF p_status NOT IN ('pending', 'approved', 'rejected', 'suspended') THEN
    RAISE EXCEPTION 'Invalid artisan status';
  END IF;

  SELECT user_id, studio_name
  INTO v_artisan_user_id, v_studio_name
  FROM public.artisan_profiles
  WHERE id = p_artisan_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Artisan profile not found';
  END IF;

  UPDATE public.artisan_profiles
  SET application_status = p_status,
      rejection_reason = CASE WHEN p_status IN ('rejected', 'suspended') THEN p_reason ELSE NULL END,
      verified_badge = CASE WHEN p_status = 'approved' THEN p_verified ELSE false END,
      reviewed_by = v_uid,
      reviewed_at = now()
  WHERE id = p_artisan_id;

  IF p_status = 'approved' THEN
    INSERT INTO public.user_roles (user_id, role, assigned_by)
    VALUES (v_artisan_user_id, 'artisan', v_uid)
    ON CONFLICT (user_id, role) DO NOTHING;

    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (
      v_artisan_user_id,
      'artisan_application',
      'Artisan studio approved!',
      format('Congratulations! "%s" is now approved on HASTKALA. You can start listing your handcrafted creations.', v_studio_name),
      '/seller'
    );
  ELSE
    DELETE FROM public.user_roles
    WHERE user_id = v_artisan_user_id AND role = 'artisan';

    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (
      v_artisan_user_id,
      'artisan_application',
      format('Artisan application %s', p_status),
      COALESCE(p_reason, format('Your studio "%s" status was updated to %s.', v_studio_name, p_status)),
      '/artisan/onboarding'
    );
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_order_item_fulfillment(
  p_order_item_id uuid,
  p_status text,
  p_tracking_number text DEFAULT NULL,
  p_courier_name text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_item record;
  v_order record;
  v_is_admin boolean;
  v_new_order_status text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_status NOT IN ('placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled') THEN
    RAISE EXCEPTION 'Invalid fulfillment status';
  END IF;

  SELECT oi.*, ap.user_id AS artisan_user_id
  INTO v_item
  FROM public.order_items oi
  JOIN public.artisan_profiles ap ON ap.id = oi.artisan_id
  WHERE oi.id = p_order_item_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order item not found';
  END IF;

  v_is_admin := private.is_admin();
  IF NOT v_is_admin AND v_item.artisan_user_id <> v_uid THEN
    RAISE EXCEPTION 'Not authorized to update this order item';
  END IF;

  IF p_status = 'cancelled' AND v_item.fulfillment_status <> 'cancelled' THEN
    UPDATE public.products
    SET stock_quantity = stock_quantity + v_item.quantity
    WHERE id = v_item.product_id;
  END IF;

  UPDATE public.order_items
  SET fulfillment_status = p_status,
      tracking_number = COALESCE(NULLIF(trim(p_tracking_number), ''), tracking_number),
      courier_name = COALESCE(NULLIF(trim(p_courier_name), ''), courier_name)
  WHERE id = p_order_item_id;

  SELECT * INTO v_order FROM public.orders WHERE id = v_item.order_id;

  SELECT
    CASE
      WHEN COUNT(*) = COUNT(*) FILTER (WHERE fulfillment_status = 'cancelled') THEN 'cancelled'
      WHEN COUNT(*) FILTER (WHERE fulfillment_status <> 'cancelled') = COUNT(*) FILTER (WHERE fulfillment_status = 'delivered') THEN 'delivered'
      WHEN BOOL_OR(fulfillment_status = 'shipped') THEN 'shipped'
      WHEN BOOL_OR(fulfillment_status = 'packed') THEN 'packed'
      WHEN BOOL_OR(fulfillment_status = 'confirmed') THEN 'confirmed'
      ELSE 'placed'
    END
  INTO v_new_order_status
  FROM public.order_items
  WHERE order_id = v_item.order_id;

  UPDATE public.orders
  SET order_status = v_new_order_status,
      tracking_number = COALESCE(NULLIF(trim(p_tracking_number), ''), tracking_number),
      courier_name = COALESCE(NULLIF(trim(p_courier_name), ''), courier_name),
      status_history = status_history || jsonb_build_array(
        jsonb_build_object(
          'status', v_new_order_status,
          'item_id', p_order_item_id,
          'item_status', p_status,
          'timestamp', now(),
          'note', format('%s updated to %s', v_item.product_title, p_status)
        )
      )
  WHERE id = v_item.order_id;

  INSERT INTO public.notifications (user_id, type, title, message, link, metadata)
  VALUES (
    v_order.customer_id,
    'order_status',
    format('Order %s: %s', v_order.order_number, initcap(p_status)),
    format('"%s" in your order %s is now %s.', v_item.product_title, v_order.order_number, p_status),
    '/orders/' || v_order.id::text,
    jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number, 'status', p_status)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_order_atomic(jsonb, text, jsonb, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_order_atomic(jsonb, text, jsonb, text, boolean) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_review_artisan(uuid, text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_review_artisan(uuid, text, text, boolean) TO authenticated;

REVOKE ALL ON FUNCTION public.update_order_item_fulfillment(uuid, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_order_item_fulfillment(uuid, text, text, text) TO authenticated;
