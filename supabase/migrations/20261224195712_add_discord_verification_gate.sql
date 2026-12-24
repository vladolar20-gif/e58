/*
# Discord verification gate for staff signups

1. New Tables
- `discord_verifications`: stores one-time codes issued by the Discord bot's /verify command
  - `id` (uuid, primary key)
  - `discord_user_id` (text) - Discord snowflake of the member who ran /verify
  - `discord_username` (text, nullable) - display name at the time of verification
  - `email` (text) - portal email the code was issued for
  - `code` (text) - 6-digit one-time code
  - `used` (boolean) - set true when the portal consumed the code
  - `expires_at` (timestamptz) - codes expire 30 minutes after issue
  - `created_at` (timestamptz)
2. Security
- RLS enabled on `discord_verifications`. No anon/authenticated policies: only the server
  (service_role, used by the edge function) reads and writes this table.
- Grant SELECT/INSERT/UPDATE/DELETE to `service_role` only.
3. New Functions
- `enforce_discord_verified_signup` (SECURITY DEFINER): BEFORE INSERT trigger on `auth.users`
  that blocks account creation unless a Discord-issued code for the same email was verified
  through the portal in the last hour. This makes the Discord staff check a real
  server-side requirement, not just a frontend gate.
4. Notes
- The bot itself never touches Supabase credentials; it talks only to the edge function.
- Codes are single-use: the portal marks them `used = true` when checked, and the signup
  trigger requires a `used = true` code created within the past hour.
*/

CREATE TABLE IF NOT EXISTS discord_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  discord_user_id text NOT NULL,
  discord_username text,
  email text NOT NULL,
  code text NOT NULL,
  used boolean NOT NULL DEFAULT false,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '30 minutes',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE discord_verifications ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON discord_verifications TO service_role;

CREATE INDEX IF NOT EXISTS idx_discord_verifications_email ON discord_verifications (lower(email));
CREATE INDEX IF NOT EXISTS idx_discord_verifications_code ON discord_verifications (code);

CREATE OR REPLACE FUNCTION enforce_discord_verified_signup()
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
  ) THEN
    RAISE EXCEPTION 'Verificare Discord necesara: foloseste comanda /verify pe serverul E58 ROMANIA ROLEPLAY inainte de a crea contul.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_discord_verified_signup_trigger ON auth.users;
CREATE TRIGGER enforce_discord_verified_signup_trigger
BEFORE INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION enforce_discord_verified_signup();
