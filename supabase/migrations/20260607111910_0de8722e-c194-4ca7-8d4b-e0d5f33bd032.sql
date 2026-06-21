
-- 1) Harden admin RPCs with extra server-side checks + audit logging
CREATE OR REPLACE FUNCTION public.grant_admin_role(target_email text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  target_id uuid;
  caller_role text := current_setting('request.jwt.claim.role', true);
BEGIN
  -- Reject anonymous and service_role direct calls (must be an authenticated admin)
  IF auth.uid() IS NULL OR caller_role NOT IN ('authenticated') THEN
    INSERT INTO public.security_audit_log (event_type, severity, actor_id, target_table, details)
    VALUES ('denied_grant_admin_role', 'critical', auth.uid(), 'user_roles',
            jsonb_build_object('reason','non-authenticated caller','target_email', target_email, 'caller_role', caller_role));
    RAISE EXCEPTION 'Only authenticated admins can grant admin role';
  END IF;

  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    INSERT INTO public.security_audit_log (event_type, severity, actor_id, target_table, details)
    VALUES ('denied_grant_admin_role', 'critical', auth.uid(), 'user_roles',
            jsonb_build_object('reason','not an admin','target_email', target_email));
    RAISE EXCEPTION 'Only admins can grant admin role';
  END IF;

  SELECT id INTO target_id FROM auth.users WHERE lower(email) = lower(target_email) LIMIT 1;
  IF target_id IS NULL THEN
    RAISE EXCEPTION 'No user found with email %', target_email;
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (target_id, 'admin'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.security_audit_log (event_type, severity, actor_id, target_table, target_id, details)
  VALUES ('grant_admin_role', 'warning', auth.uid(), 'user_roles', target_id::text,
          jsonb_build_object('target_email', target_email));

  RETURN jsonb_build_object('success', true, 'user_id', target_id, 'email', target_email);
END;
$function$;

CREATE OR REPLACE FUNCTION public.revoke_admin_role(target_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  caller_role text := current_setting('request.jwt.claim.role', true);
BEGIN
  IF auth.uid() IS NULL OR caller_role NOT IN ('authenticated') THEN
    INSERT INTO public.security_audit_log (event_type, severity, actor_id, target_table, details)
    VALUES ('denied_revoke_admin_role', 'critical', auth.uid(), 'user_roles',
            jsonb_build_object('reason','non-authenticated caller','target_user_id', target_user_id, 'caller_role', caller_role));
    RAISE EXCEPTION 'Only authenticated admins can revoke admin role';
  END IF;

  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    INSERT INTO public.security_audit_log (event_type, severity, actor_id, target_table, details)
    VALUES ('denied_revoke_admin_role', 'critical', auth.uid(), 'user_roles',
            jsonb_build_object('reason','not an admin','target_user_id', target_user_id));
    RAISE EXCEPTION 'Only admins can revoke admin role';
  END IF;

  IF target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Cannot revoke your own admin role';
  END IF;

  DELETE FROM public.user_roles
  WHERE user_id = target_user_id AND role = 'admin'::public.app_role;

  INSERT INTO public.security_audit_log (event_type, severity, actor_id, target_table, target_id, details)
  VALUES ('revoke_admin_role', 'warning', auth.uid(), 'user_roles', target_user_id::text, '{}'::jsonb);

  RETURN jsonb_build_object('success', true, 'user_id', target_user_id);
END;
$function$;

CREATE OR REPLACE FUNCTION public.list_admin_users()
RETURNS TABLE(user_id uuid, email text, granted_at timestamp with time zone)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  caller_role text := current_setting('request.jwt.claim.role', true);
BEGIN
  IF auth.uid() IS NULL OR caller_role NOT IN ('authenticated') THEN
    INSERT INTO public.security_audit_log (event_type, severity, actor_id, target_table, details)
    VALUES ('denied_list_admin_users', 'warning', auth.uid(), 'user_roles',
            jsonb_build_object('reason','non-authenticated caller','caller_role', caller_role));
    RAISE EXCEPTION 'Only authenticated admins can list admin users';
  END IF;

  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    INSERT INTO public.security_audit_log (event_type, severity, actor_id, target_table, details)
    VALUES ('denied_list_admin_users', 'warning', auth.uid(), 'user_roles',
            jsonb_build_object('reason','not an admin'));
    RAISE EXCEPTION 'Only admins can list admin users';
  END IF;

  RETURN QUERY
  SELECT ur.user_id, u.email::text, ur.created_at
  FROM public.user_roles ur
  JOIN auth.users u ON u.id = ur.user_id
  WHERE ur.role = 'admin'::public.app_role
  ORDER BY ur.created_at ASC;
END;
$function$;

-- 2) Realtime stricter RLS — clients can only read broadcasts addressed to themselves
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_tables WHERE schemaname = 'realtime' AND tablename = 'messages'
  ) THEN
    EXECUTE 'ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS "realtime_messages_select" ON realtime.messages';
    EXECUTE 'DROP POLICY IF EXISTS "realtime_messages_insert" ON realtime.messages';
    -- Owners (admins) can read everything; other authenticated users can only see
    -- broadcasts in a topic that matches their own uid (e.g. "user:<uid>" or "private:<uid>").
    EXECUTE $POL$
      CREATE POLICY "realtime_messages_select"
        ON realtime.messages
        FOR SELECT
        TO authenticated
        USING (
          public.is_owner(auth.uid())
          OR topic = ('user:'    || auth.uid()::text)
          OR topic = ('private:' || auth.uid()::text)
        )
    $POL$;
    EXECUTE $POL$
      CREATE POLICY "realtime_messages_insert"
        ON realtime.messages
        FOR INSERT
        TO authenticated
        WITH CHECK (
          public.is_owner(auth.uid())
          OR topic = ('user:'    || auth.uid()::text)
          OR topic = ('private:' || auth.uid()::text)
        )
    $POL$;
  END IF;
END $$;

-- 3) Alert trigger: if the same actor accumulates 5+ denied/critical events
-- within a 5-minute rolling window, raise a critical "alert_spike" row that
-- shows up in the admin Audit Log dashboard.
CREATE OR REPLACE FUNCTION public.detect_security_spike()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  recent_count int;
BEGIN
  IF NEW.event_type NOT LIKE 'denied_%' AND NEW.severity NOT IN ('warning','critical') THEN
    RETURN NEW;
  END IF;

  SELECT count(*) INTO recent_count
    FROM public.security_audit_log
    WHERE actor_id IS NOT DISTINCT FROM NEW.actor_id
      AND created_at > now() - interval '5 minutes'
      AND (event_type LIKE 'denied_%' OR severity IN ('warning','critical'))
      AND event_type <> 'alert_spike';

  IF recent_count >= 5 THEN
    -- Avoid alert storms: only insert one alert per actor per 5 minutes.
    IF NOT EXISTS (
      SELECT 1 FROM public.security_audit_log
       WHERE event_type = 'alert_spike'
         AND actor_id IS NOT DISTINCT FROM NEW.actor_id
         AND created_at > now() - interval '5 minutes'
    ) THEN
      INSERT INTO public.security_audit_log
        (event_type, severity, actor_id, actor_email, target_table, target_id, details, ip_address)
      VALUES
        ('alert_spike', 'critical', NEW.actor_id, NEW.actor_email,
         NEW.target_table, NEW.target_id,
         jsonb_build_object(
           'window_minutes', 5,
           'event_count', recent_count,
           'last_event_type', NEW.event_type,
           'last_endpoint', COALESCE(NEW.details->>'endpoint', NEW.target_table)
         ),
         NEW.ip_address);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_detect_security_spike ON public.security_audit_log;
CREATE TRIGGER trg_detect_security_spike
AFTER INSERT ON public.security_audit_log
FOR EACH ROW EXECUTE FUNCTION public.detect_security_spike();
