
-- 1. Add portfolio_images column
ALTER TABLE public.recruiting_applications
ADD COLUMN IF NOT EXISTS portfolio_images text[] NOT NULL DEFAULT '{}';

-- Update insert policy to also accept portfolio_images (array length sanity)
DROP POLICY IF EXISTS "Anyone can submit a recruiting application" ON public.recruiting_applications;
CREATE POLICY "Anyone can submit a recruiting application"
ON public.recruiting_applications
FOR INSERT
TO anon, authenticated
WITH CHECK (
  length(name) >= 2 AND length(name) <= 120
  AND length(email) >= 5 AND length(email) <= 255
  AND length(phone) >= 5 AND length(phone) <= 32
  AND (city IS NULL OR length(city) <= 100)
  AND (country IS NULL OR length(country) <= 100)
  AND experience_years >= 0 AND experience_years <= 80
  AND (specialties IS NULL OR length(specialties) <= 500)
  AND (portfolio IS NULL OR length(portfolio) <= 500)
  AND (bio IS NULL OR length(bio) <= 4000)
  AND (timezone IS NULL OR length(timezone) <= 60)
  AND (travel_availability IS NULL OR length(travel_availability) <= 60)
  AND role = ANY (ARRAY['barber'::text, 'driver'::text])
  AND notes IS NULL
  AND reviewed = false
  AND status = 'new'::text
  AND coalesce(array_length(portfolio_images, 1), 0) <= 12
);

-- 2. Storage policies for recruiting-portfolios bucket
DROP POLICY IF EXISTS "Anyone can upload recruiting portfolios" ON storage.objects;
CREATE POLICY "Anyone can upload recruiting portfolios"
ON storage.objects
FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'recruiting-portfolios');

DROP POLICY IF EXISTS "Admins can read recruiting portfolios" ON storage.objects;
CREATE POLICY "Admins can read recruiting portfolios"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'recruiting-portfolios' AND public.is_owner(auth.uid()));

DROP POLICY IF EXISTS "Anyone can read recruiting portfolios" ON storage.objects;
CREATE POLICY "Anyone can read recruiting portfolios"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'recruiting-portfolios');

DROP POLICY IF EXISTS "Admins can delete recruiting portfolios" ON storage.objects;
CREATE POLICY "Admins can delete recruiting portfolios"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'recruiting-portfolios' AND public.is_owner(auth.uid()));

-- 3. Update subscription tier prices
UPDATE public.subscription_tiers SET price_per_month = 50  WHERE name = 'Basic';
UPDATE public.subscription_tiers SET price_per_month = 95  WHERE name = 'Standard';
