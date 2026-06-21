
REVOKE EXECUTE ON FUNCTION public.grant_admin_role(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.revoke_admin_role(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.list_admin_users() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.detect_security_spike() FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.grant_admin_role(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_admin_role(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_admin_users() TO authenticated;
