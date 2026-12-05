-- HASTKALA Storage Buckets, Storage RLS Policies, and Core Categories Seed

-- ---------------------------------------------------------------------------
-- 1. STORAGE BUCKETS
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('artisan-media', 'artisan-media', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('avatars', 'avatars', true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read access for public craft imagery
DROP POLICY IF EXISTS "Public read access for HASTKALA media" ON storage.objects;
CREATE POLICY "Public read access for HASTKALA media"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('product-images', 'artisan-media', 'avatars'));

-- Authenticated users can only upload inside their own userId/ folder
DROP POLICY IF EXISTS "Users upload to own folder in HASTKALA buckets" ON storage.objects;
CREATE POLICY "Users upload to own folder in HASTKALA buckets"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('product-images', 'artisan-media', 'avatars')
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

DROP POLICY IF EXISTS "Users update own objects in HASTKALA buckets" ON storage.objects;
CREATE POLICY "Users update own objects in HASTKALA buckets"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id IN ('product-images', 'artisan-media', 'avatars')
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

DROP POLICY IF EXISTS "Users delete own objects in HASTKALA buckets" ON storage.objects;
CREATE POLICY "Users delete own objects in HASTKALA buckets"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('product-images', 'artisan-media', 'avatars')
    AND (
      (storage.foldername(name))[1] = (select auth.uid())::text
      OR (select private.is_admin())
    )
  );

-- ---------------------------------------------------------------------------
-- 2. CORE TAXONOMY SEED: 6 REQUIRED HANDICRAFT CATEGORIES
-- ---------------------------------------------------------------------------
INSERT INTO public.categories (name, name_hi, slug, description, description_hi, image_url, sort_order, is_active)
VALUES
  (
    'Pottery & Ceramics',
    'मिट्टी के बर्तन और सिरेमिक',
    'pottery-ceramics',
    'Hand-thrown terracotta, Jaipur blue pottery, black clay vessels from Manipur, and glazed stoneware fired in traditional kilns.',
    'पारंपरिक भट्टियों में पके हस्तनिर्मित टेराकोटा, जयपुर की नीली मिट्टी के बर्तन और सिरेमिक।',
    '/images/cat-pottery.jpg',
    1,
    true
  ),
  (
    'Textiles',
    'वस्त्र एवं हथकरघा',
    'textiles',
    'Handloom weaves, Banarasi brocades, Bagru & Ajrakh natural block prints, Pashmina, and Phulkari embroidery from weaver clusters.',
    'बुनकर समूहों द्वारा निर्मित हथकरघा बुनाई, बनारसी ब्रोकेड, बगरू और अजरख ब्लॉक प्रिंट।',
    '/images/cat-textiles.jpg',
    2,
    true
  ),
  (
    'Home Decor',
    'गृह सज्जा',
    'home-decor',
    'Lost-wax Dhokra brass art, Moradabad metalware, cane & bamboo lamps, handwoven rugs, and heritage accent pieces.',
    'ढोकरा पीतल कला, बांस और बेंत के लैंप, और पारंपरिक गृह सज्जा कृतियाँ।',
    '/images/cat-homedecor.jpg',
    3,
    true
  ),
  (
    'Jewellery',
    'आभूषण',
    'jewellery',
    'Cuttack silver filigree, Jaipur Meenakari, hand-painted terracotta ornaments, and tribal brass adornments.',
    'कटक चांदी तारकशी, जयपुर मीनाकारी, और हस्तनिर्मित टेराकोटा आभूषण।',
    '/images/cat-jewellery.jpg',
    4,
    true
  ),
  (
    'Paintings',
    'चित्रकला',
    'paintings',
    'Authentic Madhubani, Gond, Warli, Pattachitra, and Kalamkari folk paintings using natural mineral and vegetable pigments.',
    'प्राकृतिक रंगों से बनी मधुबनी, गोंड, वारली, पट्टचित्र और कलमकारी लोक चित्रकला।',
    '/images/cat-paintings.jpg',
    5,
    true
  ),
  (
    'Woodcraft',
    'काष्ठकला',
    'woodcraft',
    'Saharanpur Sheesham carvings, Channapatna natural lacquer toys, Kashmiri walnut wood boxes, and sculpted heritage panels.',
    'सहारनपुर शीशम नक्काशी, चन्नपटना लकड़ी के खिलौने और कश्मीरी अखरोट की लकड़ी की कला।',
    '/images/cat-woodcraft.jpg',
    6,
    true
  )
ON CONFLICT (slug) DO NOTHING;
