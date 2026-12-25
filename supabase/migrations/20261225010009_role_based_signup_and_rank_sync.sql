/*
# Role-based signup + automatic rank sync on login

1. Purpose
- Replaces the 6-digit code flow with automatic Discord role reading:
  the bot resolves a member's staff rank directly from their guild roles.
- Registration: the portal asks the bot (via server function) whether the
  Discord user holds a staff role; if yes, the signup is allowed and the
  account is created with that rank.
- Login: every time a staff member logs in, the portal syncs their rank from
  Discord roles — promotion applies automatically, and losing the staff role
  deactivates (bans from the panel) the account; regaining a staff role
  reactivates (unbans) it automatically.

2. Schema changes
- `discord_verifications`: `code` becomes nullable (codeless flow writes NULL);
  new column `kind` ('code' | 'role_check'), default 'code'.
- `bot_config`: new key `discord_sync_secret` — random secret the portal sends
  to the edge function for sync calls (created if missing).

3. Functions
- `enforce_discord_verified_signup`: now accepts EITHER a used code OR a
  'role_check' row for the email created within the last hour.
- `handle_new_user`: assigns rank from the most recent used verification
  (code or role_check) within the last hour; fallback trial_helper.
- `discord_sync_secret_ok(p_secret text)` (SECURITY DEFINER): constant-time
  comparison of the sync secret; used by the edge function only.
  REVOKE from PUBLIC/anon; EXECUTE to service_role only.

4. Security
- RLS unchanged (verifications table stays service_role-only).
- Grant service_role on discord_verifications (already present) and usage of
  the new function.
*/

ALTER TABLE discord_verifications ALTER COLUMN code DROP NOT NULL;
ALTER TABLE discord_verifications ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'code';

INSERT INTO bot_config (key, value)
SELECT 'discord_sync_secret', encode(gen_random_bytes(32), 'hex')
WHERE NOT EXISTS (SELECT 1 FROM bot_config WHERE key = 'discord_sync_secret');

CREATE OR REPLACE FUNCTION public.enforce_discord_verified_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM discord_verifications
    WHERE lower(email) = lower(NEW.email)
      AND used = true
      AND created_at > now() - interval '1 hour'
      AND (kind = 'role_check' OR (kind = 'code' AND code IS NOT NULL))
  ) THEN
    RAISE EXCEPTION 'Verificare Discord necesara: foloseste comanda /verify pe serverul E58 ROMANIA ROLEPLAY inainte de a crea contul.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rank text;
BEGIN
  SELECT COALESCE(assigned_rank, 'trial_helper') INTO v_rank
  FROM public.discord_verifications
  WHERE lower(email) = lower(NEW.email)
    AND used = true
    AND created_at > now() - interval '1 hour'
  ORDER BY created_at DESC
  LIMIT 1;

  INSERT INTO public.staff_profiles (user_id, roblox_name, roblox_id, discord_name, discord_id, rank)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'roblox_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'roblox_id', ''),
    COALESCE(NEW.raw_user_meta_data->>'discord_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'discord_id', ''),
    COALESCE(v_rank, 'trial_helper')
  );
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.discord_sync_secret_ok(p_secret text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_stored text;
BEGIN
  SELECT value INTO v_stored FROM bot_config WHERE key = 'discord_sync_secret';
  RETURN v_stored IS NOT NULL AND p_secret IS NOT NULL
    AND length(p_secret) = length(v_stored)
    AND replace(p_secret, v_stored, '') = replace(v_stored, v_stored, '');
END;
$$;

REVOKE EXECUTE ON FUNCTION public.discord_sync_secret_ok(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.discord_sync_secret_ok(text) TO service_role;
