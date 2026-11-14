CREATE OR REPLACE FUNCTION public.debug_user_row_shape()
RETURNS TABLE (colname text, datatype text, val text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  r record;
  v_uid uuid;
  v_val text;
BEGIN
  SELECT id INTO v_uid FROM auth.users WHERE email = 'maxgaming90123@gmail.com';
  FOR r IN
    SELECT column_name, data_type FROM information_schema.columns
    WHERE table_schema='auth' AND table_name='users'
  LOOP
    BEGIN
      EXECUTE format(
        'SELECT COALESCE(%I::text, ''<NULL>'') FROM auth.users WHERE id = %L',
        r.column_name, v_uid
      ) INTO v_val;
    EXCEPTION WHEN OTHERS THEN
      v_val := '<ERROR: ' || SQLERRM || '>';
    END;
    colname := r.column_name;
    datatype := r.data_type;
    val := left(v_val, 200);
    RETURN NEXT;
  END LOOP;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.debug_user_row_shape() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.debug_user_row_shape() TO authenticated, service_role;