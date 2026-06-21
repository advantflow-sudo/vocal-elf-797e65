
CREATE TABLE public.recruiting_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  city text,
  country text,
  experience_years integer NOT NULL DEFAULT 0,
  specialties text,
  portfolio text,
  bio text,
  status text NOT NULL DEFAULT 'new',
  reviewed boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT INSERT ON public.recruiting_applications TO anon;
GRANT INSERT ON public.recruiting_applications TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.recruiting_applications TO authenticated;
GRANT ALL ON public.recruiting_applications TO service_role;

ALTER TABLE public.recruiting_applications ENABLE ROW LEVEL SECURITY;

-- Public submissions allowed but bounded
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
    AND (notes IS NULL)
    AND reviewed = false
    AND status = 'new'
  );

CREATE POLICY "Admins can view all recruiting applications"
  ON public.recruiting_applications
  FOR SELECT
  TO authenticated
  USING (public.is_owner(auth.uid()));

CREATE POLICY "Admins can update recruiting applications"
  ON public.recruiting_applications
  FOR UPDATE
  TO authenticated
  USING (public.is_owner(auth.uid()))
  WITH CHECK (public.is_owner(auth.uid()));

CREATE POLICY "Admins can delete recruiting applications"
  ON public.recruiting_applications
  FOR DELETE
  TO authenticated
  USING (public.is_owner(auth.uid()));

CREATE TRIGGER update_recruiting_applications_updated_at
  BEFORE UPDATE ON public.recruiting_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_recruiting_applications_created_at ON public.recruiting_applications (created_at DESC);
CREATE INDEX idx_recruiting_applications_reviewed ON public.recruiting_applications (reviewed);
