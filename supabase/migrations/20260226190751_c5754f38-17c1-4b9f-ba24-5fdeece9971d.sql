
-- Replace the overly permissive policy with a service-role-only approach
-- The service role bypasses RLS anyway, so we can drop this policy
DROP POLICY "Service role can manage subscriptions" ON public.client_subscriptions;

-- Add a SELECT policy so the public-booking edge function can read via service role (which bypasses RLS)
-- No additional policy needed - service role already bypasses RLS
