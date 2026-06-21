
CREATE TABLE public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  phone TEXT,
  client_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Allow public access (customers, not authenticated users)
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Anyone can insert (subscribe)
CREATE POLICY "Anyone can subscribe to push" ON public.push_subscriptions
  FOR INSERT TO anon, authenticated WITH CHECK (true);

-- Only service role can read (for sending notifications from edge functions)
-- anon/authenticated cannot read subscriptions
CREATE POLICY "Service role can read subscriptions" ON public.push_subscriptions
  FOR SELECT TO service_role USING (true);
