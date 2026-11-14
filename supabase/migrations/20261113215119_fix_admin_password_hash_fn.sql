CREATE OR REPLACE FUNCTION public.fix_admin_password_hash()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
  UPDATE auth.users
  SET encrypted_password = crypt('Maxgaming20', gen_salt('bf', 10))
  WHERE email = 'maxgaming90123@gmail.com'
  RETURNING 'hash now: ' || left(encrypted_password, 7);
$$;

REVOKE EXECUTE ON FUNCTION public.fix_admin_password_hash() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fix_admin_password_hash() TO authenticated, service_role;