
-- 1) Lock down user_roles writes (prevents self-promotion to admin)
REVOKE INSERT, UPDATE, DELETE ON public.user_roles FROM anon, authenticated, PUBLIC;

DROP POLICY IF EXISTS "Block direct user_roles writes" ON public.user_roles;
CREATE POLICY "Block direct user_roles writes"
ON public.user_roles
AS RESTRICTIVE
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- 2) contact_messages: only the service role (via submit-contact-message edge function) may insert
DROP POLICY IF EXISTS "Service role can insert contact messages" ON public.contact_messages;
CREATE POLICY "Service role can insert contact messages"
ON public.contact_messages
FOR INSERT
TO service_role
WITH CHECK (true);

-- 3) Revoke EXECUTE on internal helpers from app roles. RLS uses them
--    transparently via the function owner; client code does not need to call them.
REVOKE EXECUTE ON FUNCTION public.is_owner(uuid)               FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.cleanup_old_appointments()   FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_user()            FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column()   FROM anon, authenticated, PUBLIC;

-- 4) Security audit log
CREATE TABLE IF NOT EXISTS public.security_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  severity text NOT NULL DEFAULT 'info',
  actor_id uuid,
  actor_email text,
  target_table text,
  target_id text,
  details jsonb,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.security_audit_log TO authenticated;
GRANT ALL    ON public.security_audit_log TO service_role;

ALTER TABLE public.security_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners can view security audit log" ON public.security_audit_log;
CREATE POLICY "Owners can view security audit log"
ON public.security_audit_log
FOR SELECT
TO authenticated
USING (public.is_owner(auth.uid()));

-- block any direct write from clients; only service_role writes
DROP POLICY IF EXISTS "Block client writes to security audit log" ON public.security_audit_log;
CREATE POLICY "Block client writes to security audit log"
ON public.security_audit_log
AS RESTRICTIVE
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- 5) Trigger that logs every attempt to mutate user_roles
CREATE OR REPLACE FUNCTION public.log_user_roles_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  acting_role text := current_setting('request.jwt.claim.role', true);
  acting_uid  uuid;
BEGIN
  BEGIN
    acting_uid := auth.uid();
  EXCEPTION WHEN OTHERS THEN
    acting_uid := NULL;
  END;

  INSERT INTO public.security_audit_log (event_type, severity, actor_id, target_table, target_id, details)
  VALUES (
    'user_roles_' || lower(TG_OP),
    CASE WHEN acting_role = 'service_role' THEN 'info' ELSE 'critical' END,
    acting_uid,
    'user_roles',
    COALESCE(NEW.id::text, OLD.id::text),
    jsonb_build_object(
      'op', TG_OP,
      'role', COALESCE(NEW.role::text, OLD.role::text),
      'target_user_id', COALESCE(NEW.user_id, OLD.user_id),
      'acting_role', acting_role
    )
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.log_user_roles_write() FROM anon, authenticated, PUBLIC;

DROP TRIGGER IF EXISTS trg_log_user_roles_write ON public.user_roles;
CREATE TRIGGER trg_log_user_roles_write
AFTER INSERT OR UPDATE OR DELETE
ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.log_user_roles_write();
