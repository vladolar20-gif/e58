CREATE OR REPLACE FUNCTION public.debug_check_account2(check_email text)
RETURNS TABLE (
  user_id uuid,
  email text,
  email_confirmed boolean,
  confirmation_token_len int,
  recovery_token_len int,
  email_change_token_len int,
  has_phone bool,
  email_change_sent boolean,
  reauthentication_sent boolean,
  raw_app_meta text,
  raw_user_meta text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT u.id, u.email::text,
    u.email_confirmed_at IS NOT NULL,
    length(coalesce(u.confirmation_token,'')),
    length(coalesce(u.recovery_token,'')),
    length(coalesce(u.email_change_token_new,'')),
    u.phone IS NOT NULL,
    u.email_change_sent_at IS NOT NULL,
    u.reauthentication_sent_at IS NOT NULL,
    u.raw_app_meta_data::text,
    u.raw_user_meta_data::text
  FROM auth.users u
  WHERE u.email = check_email;
$$;

REVOKE EXECUTE ON FUNCTION public.debug_check_account2(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.debug_check_account2(text) TO authenticated, service_role;