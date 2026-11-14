CREATE OR REPLACE FUNCTION public.debug_check_account(check_email text)
RETURNS TABLE (
  user_id uuid,
  email text,
  email_confirmed boolean,
  has_password boolean,
  user_role text,
  aud text,
  banned boolean,
  deleted boolean,
  has_identity boolean,
  identity_count bigint,
  profile_rank text,
  instance_id uuid
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT u.id, u.email::text,
    u.email_confirmed_at IS NOT NULL,
    u.encrypted_password IS NOT NULL AND length(u.encrypted_password) > 0,
    u.role, u.aud,
    u.banned_until IS NOT NULL,
    u.deleted_at IS NOT NULL,
    EXISTS (SELECT 1 FROM auth.identities i WHERE i.user_id = u.id),
    (SELECT count(*) FROM auth.identities i WHERE i.user_id = u.id),
    (SELECT sp.rank FROM public.staff_profiles sp WHERE sp.user_id = u.id),
    u.instance_id
  FROM auth.users u
  WHERE u.email = check_email;
$$;

REVOKE EXECUTE ON FUNCTION public.debug_check_account(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.debug_check_account(text) TO authenticated, service_role;