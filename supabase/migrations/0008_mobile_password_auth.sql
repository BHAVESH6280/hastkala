-- HASTKALA Migration 0008: Clean profile sync for Mobile Number + Password auth

CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_locale text;
  v_public_email text;
BEGIN
  v_locale := COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'preferred_locale'), ''), 'en');
  IF v_locale !~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$' THEN
    v_locale := 'en';
  END IF;

  IF NEW.email IS NOT NULL AND NEW.email LIKE '%@mobile.hastkala.in' THEN
    v_public_email := NULL;
  ELSE
    v_public_email := NEW.email;
  END IF;

  INSERT INTO public.profiles (id, email, phone, full_name, preferred_locale)
  VALUES (
    NEW.id,
    v_public_email,
    COALESCE(NULLIF(trim(NEW.phone), ''), NULLIF(trim(NEW.raw_user_meta_data->>'mobile_phone'), '')),
    COALESCE(
      NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
      NULLIF(split_part(COALESCE(v_public_email, ''), '@', 1), ''),
      NULLIF(trim(NEW.phone), ''),
      NULLIF(trim(NEW.raw_user_meta_data->>'mobile_phone'), ''),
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
