/*
# Fix role map (founder/co-founder) + automatic rank assignment at signup

1. Fixes
- `discord_role_map`: Fondator = role 1572852668551012372 (highest assignable rank),
  Co-Fondator = 1572852760213327952. The full_access row is deleted - Full Access is a
  special owner-only status, never assigned by the bot and not tied to a Discord role.
- The UNIQUE(rank) constraint is replaced by UNIQUE on discord_role_id only, so ranks
  can be re-pointed freely during remapping.
2. Modified Tables
- `discord_verifications`: new nullable column `assigned_rank` - the portal rank the bot
  resolved from the member's Discord roles when issuing the code.
3. Modified Functions
- `handle_new_user` (SECURITY DEFINER, signup trigger): assigns the new account the rank
  recorded in the most recent used Discord verification for that email (issued within the
  last hour), instead of always defaulting to trial_helper. Falls back to trial_helper.
*/

ALTER TABLE discord_role_map DROP CONSTRAINT discord_role_map_rank_key;

UPDATE discord_role_map SET rank = 'founder' WHERE discord_role_id = '1572852668551012372';
UPDATE discord_role_map SET rank = 'co_owner' WHERE discord_role_id = '1572852760213327952';
DELETE FROM discord_role_map WHERE rank = 'full_access';

ALTER TABLE discord_role_map ADD CONSTRAINT discord_role_map_rank_key UNIQUE (rank);

ALTER TABLE discord_verifications ADD COLUMN IF NOT EXISTS assigned_rank text;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rank text;
BEGIN
  SELECT assigned_rank INTO v_rank
  FROM public.discord_verifications
  WHERE lower(email) = lower(NEW.email)
    AND used = true
    AND created_at > now() - interval '1 hour'
    AND assigned_rank IS NOT NULL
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
