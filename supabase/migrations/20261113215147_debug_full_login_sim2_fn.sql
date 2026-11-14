CREATE OR REPLACE FUNCTION public.debug_full_login_sim2()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  v_id uuid;
  v_session_id uuid;
  v_token_id bigint;
BEGIN
  BEGIN
    SELECT u.id INTO v_id
    FROM auth.users u
    WHERE u.email = 'maxgaming90123@gmail.com'
      AND u.encrypted_password = crypt('Maxgaming20', u.encrypted_password);
    IF v_id IS NULL THEN RETURN 'step1 fail: no password match'; END IF;

    INSERT INTO auth.sessions (id, user_id, created_at, updated_at)
    VALUES (gen_random_uuid(), v_id, now(), now())
    RETURNING id INTO v_session_id;

    INSERT INTO auth.refresh_tokens (token, session_id, user_id, revoked, created_at, updated_at)
    VALUES ('debug-test-token-abcde-67890', v_session_id, v_id, false, now(), now())
    RETURNING id INTO v_token_id;

    DELETE FROM auth.refresh_tokens WHERE id = v_token_id;
    DELETE FROM auth.sessions WHERE id = v_session_id;

    RETURN 'session+token insert ok (cleaned up)';
  EXCEPTION WHEN OTHERS THEN
    RETURN 'error: ' || SQLERRM;
  END;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.debug_full_login_sim2() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.debug_full_login_sim2() TO authenticated, service_role;