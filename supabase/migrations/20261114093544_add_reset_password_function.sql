/*
# Add reset_user_password function

1. New Functions
- `reset_user_password(target_user_uuid uuid, new_password text)` — allows Discord Developer rank to reset any user's password. Uses `crypt()` with `gen_salt('bf', 10)` for proper bcrypt hashing. Checks caller rank before allowing the operation.

2. Security
- SECURITY DEFINER with search_path = public, auth, extensions
- REVOKE EXECUTE from PUBLIC, anon
- GRANT EXECUTE to authenticated only
- Only `discord_developer` rank can call this function
*/

CREATE OR REPLACE FUNCTION public.reset_user_password(
  target_user_uuid uuid,
  new_password text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  caller_rank text;
BEGIN
  IF length(new_password) < 6 THEN
    RAISE EXCEPTION 'Parola trebuie sa aiba cel putin 6 caractere.';
  END IF;

  SELECT sp.rank INTO caller_rank
  FROM public.staff_profiles sp
  WHERE sp.user_id = auth.uid();

  IF caller_rank IS NULL THEN
    RAISE EXCEPTION 'Nu ai profil de staff.';
  END IF;

  IF caller_rank NOT IN ('discord_developer') THEN
    RAISE EXCEPTION 'Nu ai permisiunea sa resetezi parole.';
  END IF;

  UPDATE auth.users
  SET encrypted_password = crypt(new_password, gen_salt('bf', 10)),
      updated_at = now()
  WHERE id = target_user_uuid;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Utilizatorul nu a fost gasit.';
  END IF;

  RETURN 'ok';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.reset_user_password(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reset_user_password(uuid, text) TO authenticated;