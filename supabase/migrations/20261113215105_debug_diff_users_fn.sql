CREATE OR REPLACE FUNCTION public.debug_diff_users()
RETURNS TABLE (
  email text,
  instance_id uuid,
  aud text,
  role text,
  email_confirmed boolean,
  confirmed_at boolean,
  is_sso boolean,
  is_anon boolean,
  app_meta text,
  pass_prefix text,
  identity_cnt bigint,
  created_order bigint
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT u.email::text, u.instance_id, u.aud::text, u.role::text,
    u.email_confirmed_at IS NOT NULL,
    u.confirmed_at IS NOT NULL,
    u.is_sso_user, u.is_anonymous,
    u.raw_app_meta_data::text,
    left(u.encrypted_password, 7),
    (SELECT count(*) FROM auth.identities i WHERE i.user_id = u.id),
    row_number() OVER (ORDER BY u.created_at)
  FROM auth.users u
  ORDER BY u.created_at;
$$;

REVOKE EXECUTE ON FUNCTION public.debug_diff_users() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.debug_diff_users() TO authenticated, service_role;