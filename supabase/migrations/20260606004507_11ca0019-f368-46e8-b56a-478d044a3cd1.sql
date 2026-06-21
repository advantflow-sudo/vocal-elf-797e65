
-- 1. Driver booking audit log
CREATE TABLE public.driver_booking_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id text NOT NULL,
  client_name text,
  service text,
  driver_name text,
  old_status text,
  new_status text NOT NULL,
  action text NOT NULL,
  notes text,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.driver_booking_audit_log TO authenticated;
GRANT ALL ON public.driver_booking_audit_log TO service_role;

ALTER TABLE public.driver_booking_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view all driver audit logs"
  ON public.driver_booking_audit_log FOR SELECT
  TO authenticated
  USING (public.is_owner(auth.uid()));

CREATE POLICY "Admins can insert driver audit logs"
  ON public.driver_booking_audit_log FOR INSERT
  TO authenticated
  WITH CHECK (public.is_owner(auth.uid()) AND auth.uid() = user_id);

CREATE INDEX idx_driver_audit_booking ON public.driver_booking_audit_log(booking_id, created_at DESC);

-- 2. Admins can see all user_roles (needed for admin management UI)
CREATE POLICY "Admins can view all user roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- 3. Promote a user to admin by email (admin-only)
CREATE OR REPLACE FUNCTION public.grant_admin_role(target_email text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Only admins can grant admin role';
  END IF;

  SELECT id INTO target_id FROM auth.users WHERE lower(email) = lower(target_email) LIMIT 1;
  IF target_id IS NULL THEN
    RAISE EXCEPTION 'No user found with email %', target_email;
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (target_id, 'admin'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN jsonb_build_object('success', true, 'user_id', target_id, 'email', target_email);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.grant_admin_role(text) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.grant_admin_role(text) TO authenticated, service_role;

-- 4. Revoke admin (admin-only, cannot revoke self)
CREATE OR REPLACE FUNCTION public.revoke_admin_role(target_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Only admins can revoke admin role';
  END IF;

  IF target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Cannot revoke your own admin role';
  END IF;

  DELETE FROM public.user_roles
  WHERE user_id = target_user_id AND role = 'admin'::public.app_role;

  RETURN jsonb_build_object('success', true, 'user_id', target_user_id);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.revoke_admin_role(uuid) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.revoke_admin_role(uuid) TO authenticated, service_role;

-- 5. List admins with email (admin-only)
CREATE OR REPLACE FUNCTION public.list_admin_users()
RETURNS TABLE(user_id uuid, email text, granted_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Only admins can list admin users';
  END IF;

  RETURN QUERY
  SELECT ur.user_id, u.email::text, ur.created_at
  FROM public.user_roles ur
  JOIN auth.users u ON u.id = ur.user_id
  WHERE ur.role = 'admin'::public.app_role
  ORDER BY ur.created_at ASC;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.list_admin_users() FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_admin_users() TO authenticated, service_role;
