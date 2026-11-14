CREATE OR REPLACE FUNCTION public.debug_full_login_sim()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  v_id uuid;
  v_session_id uuid;
  v_count int;
BEGIN
  BEGIN
    SELECT u.id INTO v_id
    FROM auth.users u
    WHERE u.email = 'maxgaming90123@gmail.com'
      AND u.encrypted_password = crypt('Maxgaming20', u.encrypted_password);
    IF v_id IS NULL THEN RETURN 'step1 fail: no password match'; END IF;

    SELECT count(*) INTO v_count FROM auth.identities WHERE user_id = v_id;

    INSERT INTO auth.sessions (user_id, created_at, updated_at)
    VALUES (v_id, now(), now())
    RETURNING id INTO v_session_id;

    INSERT INTO auth.refresh_tokens (token, session_id, user_id, revoked, created_at, updated_at)
    VALUES ('debug-test-token-12345', v_session_id, v_id, false, now(), now());

    RETURN 'all steps ok, identities ' || v_count::text;
  EXCEPTION WHEN OTHERS THEN
    RETURN 'error at some step: ' || SQLERRM;
  END;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.debug_full_login_sim() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.debug_full_login_sim() TO authenticated, service_role;