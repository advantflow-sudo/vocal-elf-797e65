
-- Subscription tiers reference table
CREATE TABLE public.subscription_tiers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  trims_per_month INTEGER NOT NULL,
  price_per_month NUMERIC NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.subscription_tiers ENABLE ROW LEVEL SECURITY;

-- Everyone can read tiers (public info)
CREATE POLICY "Anyone can view active tiers"
  ON public.subscription_tiers FOR SELECT
  USING (is_active = true);

-- Insert the 3 tiers
INSERT INTO public.subscription_tiers (name, trims_per_month, price_per_month) VALUES
  ('Basic', 1, 35),
  ('Standard', 2, 60),
  ('Premium', 4, 100);

-- Client subscriptions
CREATE TABLE public.client_subscriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  tier_id UUID NOT NULL REFERENCES public.subscription_tiers(id),
  user_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'cancelled')),
  current_period_start DATE NOT NULL DEFAULT date_trunc('month', now())::date,
  current_period_end DATE NOT NULL DEFAULT (date_trunc('month', now()) + interval '1 month' - interval '1 day')::date,
  trims_used INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.client_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own subscriptions"
  ON public.client_subscriptions FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow edge functions to read subscriptions (for booking logic)
CREATE POLICY "Service role can manage subscriptions"
  ON public.client_subscriptions FOR ALL
  USING (true)
  WITH CHECK (true);

-- Track which appointments used subscription trims
ALTER TABLE public.appointments ADD COLUMN subscription_id UUID REFERENCES public.client_subscriptions(id);
ALTER TABLE public.appointments ADD COLUMN is_subscription_trim BOOLEAN DEFAULT false;

-- Trigger to update updated_at
CREATE TRIGGER update_client_subscriptions_updated_at
  BEFORE UPDATE ON public.client_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
