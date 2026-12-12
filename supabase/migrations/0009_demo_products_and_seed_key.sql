-- HASTKALA Migration 0009: Deterministic seed keys, demo badge flag, and craft technique metadata

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS seed_key text,
  ADD COLUMN IF NOT EXISTS craft_technique text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_products_seed_key
  ON public.products(seed_key)
  WHERE seed_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_products_is_demo
  ON public.products(is_demo);
