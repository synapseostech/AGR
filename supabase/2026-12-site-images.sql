-- ============================================================
-- AFRICAN GIRL RISE — SITE IMAGES (admin-changeable page photos)
-- Run once in Supabase → SQL Editor. Safe to re-run.
-- Keys look like "program:rise-rooms". A missing row means the
-- page keeps its built-in photo.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.site_images (
    key         TEXT PRIMARY KEY,
    image_url   TEXT NOT NULL,
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.site_images ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    CREATE POLICY "Public read site images"
        ON public.site_images FOR SELECT TO anon, authenticated USING (true);
EXCEPTION WHEN duplicate_object THEN END; $$;
