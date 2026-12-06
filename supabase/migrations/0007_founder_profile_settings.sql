-- HASTKALA Migration 0007: Admin-Editable Founder Profile & Portrait Settings

CREATE TABLE IF NOT EXISTS public.founder_profiles (
  id text PRIMARY KEY DEFAULT 'default' CHECK (id = 'default'),
  name text NOT NULL DEFAULT 'Bhavesh Yadav',
  role_title text NOT NULL DEFAULT 'Founder & Developer of HASTKALA',
  subtitle text NOT NULL DEFAULT 'Student Developer · Technology & Heritage',
  headline text NOT NULL DEFAULT 'Using Technology to Solve a Real-World Craft Challenge',
  bio text NOT NULL DEFAULT 'Bhavesh Yadav is a student developer deeply interested in coding, technology, robotics, and applied innovation. HASTKALA represents his effort to put software engineering to work on a real-world challenge: helping India''s traditional handicrafts gain stronger digital visibility and more direct access to customers.',
  inspiration text NOT NULL DEFAULT 'Seeing how much skill and heritage exist inside traditional handmade crafts—while modern digital tools and multilingual platforms remain out of reach for many independent artisans—inspired building HASTKALA from the ground up.',
  vision text NOT NULL DEFAULT 'Grow HASTKALA into a dependable, accessible craft platform where Indian-language voice assistants, transparent storytelling, and modern web engineering empower artisans across regions.',
  personal_message text NOT NULL DEFAULT 'I believe technology should do more than make our lives convenient. It should create opportunities, preserve our heritage, and help people move forward. Through HASTKALA, I aim to connect India''s traditional craftsmanship with the possibilities of digital innovation.',
  focus_tags text[] NOT NULL DEFAULT ARRAY['Coding', 'Robotics', 'Innovation'],
  portrait_url text,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_founder_profiles_updated_by
  ON public.founder_profiles(updated_by);

DROP TRIGGER IF EXISTS trg_founder_profiles_updated_at ON public.founder_profiles;
CREATE TRIGGER trg_founder_profiles_updated_at
  BEFORE UPDATE ON public.founder_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.founder_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "founder_profiles_public_read" ON public.founder_profiles;
CREATE POLICY "founder_profiles_public_read"
  ON public.founder_profiles
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "founder_profiles_admin_insert" ON public.founder_profiles;
CREATE POLICY "founder_profiles_admin_insert"
  ON public.founder_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK ((select private.is_admin()));

DROP POLICY IF EXISTS "founder_profiles_admin_update" ON public.founder_profiles;
CREATE POLICY "founder_profiles_admin_update"
  ON public.founder_profiles
  FOR UPDATE
  TO authenticated
  USING ((select private.is_admin()))
  WITH CHECK ((select private.is_admin()));

DROP POLICY IF EXISTS "founder_profiles_admin_delete" ON public.founder_profiles;
CREATE POLICY "founder_profiles_admin_delete"
  ON public.founder_profiles
  FOR DELETE
  TO authenticated
  USING ((select private.is_admin()));

INSERT INTO public.founder_profiles (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;
