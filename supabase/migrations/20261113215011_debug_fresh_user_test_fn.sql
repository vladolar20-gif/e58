CREATE OR REPLACE FUNCTION public.debug_fresh_user_test()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  v_id uuid;
BEGIN
  BEGIN
    SELECT u.id INTO v_id
    FROM auth.users u
    LEFT JOIN auth.identities i ON i.user_id = u.id AND i.provider = 'email'
    WHERE u.email = 'maxgaming90123@gmail.com'
      AND (u.encrypted_password = crypt('Maxgaming20', u.encrypted_password));
    IF v_id IS NULL THEN
      RETURN 'password match failed';
    END IF;
    RETURN 'join query ok, user ' || v_id::text;
  EXCEPTION WHEN OTHERS THEN
    RETURN 'join query error: ' || SQLERRM;
  END;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.debug_fresh_user_test() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.debug_fresh_user_test() TO authenticated, service_role;