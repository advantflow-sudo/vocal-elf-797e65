
-- 1) Lock down recruiting-portfolios storage bucket
DROP POLICY IF EXISTS "Anyone can read recruiting portfolios" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can upload recruiting portfolios" ON storage.objects;

CREATE POLICY "Public can upload recruiting portfolios (restricted)"
ON storage.objects
FOR INSERT
TO anon, authenticated
WITH CHECK (
  bucket_id = 'recruiting-portfolios'
  AND (lower(storage.extension(name)) = ANY (ARRAY['jpg','jpeg','png','webp','gif','heic','heif']))
  AND COALESCE((metadata->>'size')::bigint, 0) <= 8388608
);

-- 2) Stop broadcasting recruiting_applications via Realtime (PII leak to any authenticated user)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'recruiting_applications'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime DROP TABLE public.recruiting_applications';
  END IF;
END $$;
