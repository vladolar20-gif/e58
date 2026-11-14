CREATE OR REPLACE FUNCTION public.delete_admin_user_v3()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_id uuid;
  v_profile_id uuid;
BEGIN
  SELECT id INTO v_id FROM auth.users WHERE email = 'maxgaming90123@gmail.com';
  IF v_id IS NULL THEN
    RETURN 'no user found';
  END IF;

  SELECT sp.id INTO v_profile_id FROM public.staff_profiles sp WHERE sp.user_id = v_id;

  IF v_profile_id IS NOT NULL THEN
    DELETE FROM public.rank_history WHERE profile_id = v_profile_id;
  END IF;
  DELETE FROM public.staff_profiles WHERE user_id = v_id;
  DELETE FROM public.shifts WHERE user_id = v_id;
  DELETE FROM public.sanctions WHERE issued_by = v_id;
  DELETE FROM public.warnings WHERE issued_by = v_id;
  DELETE FROM public.invoiri WHERE user_id = v_id;
  DELETE FROM public.staff_sanctions WHERE issued_by = v_id;
  DELETE FROM auth.refresh_tokens WHERE user_id = v_id::text;
  DELETE FROM auth.sessions WHERE user_id = v_id;
  DELETE FROM auth.identities WHERE user_id = v_id;
  DELETE FROM auth.users WHERE id = v_id;
  RETURN 'deleted user ' || v_id::text;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.delete_admin_user_v3() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_admin_user_v3() TO authenticated, service_role;