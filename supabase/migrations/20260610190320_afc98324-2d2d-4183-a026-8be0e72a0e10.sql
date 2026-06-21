INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'admin'::public.app_role
FROM auth.users u
WHERE lower(u.email) IN ('martynbarbers0@gmail.com','advantflow@gmail.com')
ON CONFLICT (user_id, role) DO NOTHING;