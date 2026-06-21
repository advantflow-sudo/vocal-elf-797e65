ALTER TABLE public.recruiting_applications
  ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'barber',
  ADD COLUMN IF NOT EXISTS timezone text,
  ADD COLUMN IF NOT EXISTS travel_availability text;

-- Replace insert policy to include new fields (anon submissions)
DROP POLICY IF EXISTS "Anyone can submit a recruiting application" ON public.recruiting_applications;

CREATE POLICY "Anyone can submit a recruiting application"
ON public.recruiting_applications
FOR INSERT
TO anon, authenticated
WITH CHECK (
  length(name) BETWEEN 2 AND 120
  AND length(email) BETWEEN 5 AND 255
  AND length(phone) BETWEEN 5 AND 32
  AND (city IS NULL OR length(city) <= 100)
  AND (country IS NULL OR length(country) <= 100)
  AND experience_years BETWEEN 0 AND 80
  AND (specialties IS NULL OR length(specialties) <= 500)
  AND (portfolio IS NULL OR length(portfolio) <= 500)
  AND (bio IS NULL OR length(bio) <= 4000)
  AND (timezone IS NULL OR length(timezone) <= 60)
  AND (travel_availability IS NULL OR length(travel_availability) <= 60)
  AND role IN ('barber','driver')
  AND notes IS NULL
  AND reviewed = false
  AND status = 'new'
);