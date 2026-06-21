
CREATE OR REPLACE FUNCTION public.log_auth_diagnostic(_event_type text, _details jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.security_audit_log (event_type, severity, actor_id, target_table, details)
  VALUES (
    'auth_diag_' || _event_type,
    CASE WHEN _event_type ILIKE '%signout%' OR _event_type ILIKE '%fail%' THEN 'warning' ELSE 'info' END,
    auth.uid(),
    'user_roles',
    COALESCE(_details, '{}'::jsonb)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.log_auth_diagnostic(text, jsonb) TO authenticated;
