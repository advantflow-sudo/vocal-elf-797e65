-- Create a function to check if a user is an owner
CREATE OR REPLACE FUNCTION public.is_owner(check_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = check_user_id
    AND email IN ('martynbarbers0@gmail.com', 'advantflow@gmail.com')
  )
$$;

-- Drop existing restrictive policies on appointments
DROP POLICY IF EXISTS "Users can manage own appointments" ON public.appointments;

-- Create new policy: owners can manage ALL appointments
CREATE POLICY "Owners can manage all appointments"
ON public.appointments
FOR ALL
TO authenticated
USING (public.is_owner(auth.uid()))
WITH CHECK (public.is_owner(auth.uid()));

-- Do the same for clients
DROP POLICY IF EXISTS "Users can manage own clients" ON public.clients;
CREATE POLICY "Owners can manage all clients"
ON public.clients
FOR ALL
TO authenticated
USING (public.is_owner(auth.uid()))
WITH CHECK (public.is_owner(auth.uid()));

-- And for client_subscriptions
DROP POLICY IF EXISTS "Users can manage own subscriptions" ON public.client_subscriptions;
CREATE POLICY "Owners can manage all subscriptions"
ON public.client_subscriptions
FOR ALL
TO authenticated
USING (public.is_owner(auth.uid()))
WITH CHECK (public.is_owner(auth.uid()));

-- And for loyalty_rewards
DROP POLICY IF EXISTS "Users can manage own rewards" ON public.loyalty_rewards;
CREATE POLICY "Owners can manage all rewards"
ON public.loyalty_rewards
FOR ALL
TO authenticated
USING (public.is_owner(auth.uid()))
WITH CHECK (public.is_owner(auth.uid()));

-- And for loyalty_redemptions
DROP POLICY IF EXISTS "Users can manage own redemptions" ON public.loyalty_redemptions;
CREATE POLICY "Owners can manage all redemptions"
ON public.loyalty_redemptions
FOR ALL
TO authenticated
USING (public.is_owner(auth.uid()))
WITH CHECK (public.is_owner(auth.uid()));

-- And for quick_reply_templates
DROP POLICY IF EXISTS "Users can manage own templates" ON public.quick_reply_templates;
CREATE POLICY "Owners can manage all templates"
ON public.quick_reply_templates
FOR ALL
TO authenticated
USING (public.is_owner(auth.uid()))
WITH CHECK (public.is_owner(auth.uid()));