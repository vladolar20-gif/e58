/*
# New staff rank hierarchy with Discord role IDs and Full Access for karolexan.20

1. Modified Tables
- `staff_profiles`: the `rank` CHECK constraint is widened to the new rank set.
2. Rank mapping (rank key -> Discord role ID on guild 1572857223879860309)
- full_access (Full Access - ONLY karolexan.20)  -> 1572852668551012372
- founder (Fondator)                             -> 1572852760213327952
- co_owner (Co-Fondator)                         -> reuse existing key
- community_manager (Community Manager)          -> 1572860368936763495
- admin_commission (Comisia Administrativa)      -> 1565700189145006192
- manager_staff (Manager STAFF)                  -> 1558840346581012603
- assistant_manager (Asistent Manager STAFF)     -> 1572855559844012142
- coordinator (Cordonator STAFF)                 -> 1582048479088484594
- operator (Operator)                            -> 1582048824992595968
- supervisor (Supervizor)                        -> 1558840366231453736
- administrator (Administrator)                  -> 1572855773565030410
- moderator (Moderator)                          -> 1558840371331731526
- trial_moderator (Trial Moderator)              -> 1582049578742587454
- helper (Helper)                                -> 1572856459509760030
- trial_helper (Trial Helper)                    -> 1582049840978723088
3. Migration behavior (ORDER MATTERS)
- FIRST widen the CHECK constraint to include the new ranks (full_access, admin_commission,
  assistant_manager, coordinator) while still allowing legacy values.
- THEN remap legacy ranks: discord_developer -> full_access (karolexan.20's account),
  high_staff_council -> admin_commission, trial_administrator -> administrator.
- FINALLY tighten the CHECK to drop legacy-only ranks (discord_developer,
  high_staff_council, trial_administrator, owner).
4. New Tables
- `discord_role_map`: Discord role ID -> portal rank, used by the bot for automatic rank assignment.
5. New Functions
- `enforce_full_access_owner` (SECURITY DEFINER, trigger): only the account named
  Anonymus20278 (karolexan.20) may hold the `full_access` rank.
*/

-- 1. Widen constraint to include new ranks AND legacy ranks (so remap updates pass)
ALTER TABLE staff_profiles DROP CONSTRAINT staff_profiles_rank_check;
ALTER TABLE staff_profiles ADD CONSTRAINT staff_profiles_rank_check
CHECK (rank = ANY (ARRAY[
  'trial_helper','helper','trial_moderator','moderator','trial_administrator','administrator',
  'supervisor','operator','coordinator','assistant_manager','manager_staff',
  'high_staff_council','admin_commission','community_manager','co_owner','owner','founder',
  'discord_developer','full_access'
]));

-- 2. Remap legacy ranks to the new set
UPDATE staff_profiles SET rank = 'full_access' WHERE rank = 'discord_developer';
UPDATE staff_profiles SET rank = 'admin_commission' WHERE rank = 'high_staff_council';
UPDATE staff_profiles SET rank = 'administrator' WHERE rank = 'trial_administrator';

-- 3. Tighten constraint to the final rank list
ALTER TABLE staff_profiles DROP CONSTRAINT staff_profiles_rank_check;
ALTER TABLE staff_profiles ADD CONSTRAINT staff_profiles_rank_check
CHECK (rank = ANY (ARRAY[
  'trial_helper','helper','trial_moderator','moderator','administrator',
  'supervisor','operator','coordinator','assistant_manager','manager_staff',
  'admin_commission','community_manager','co_owner','founder','full_access'
]));

-- 4. Discord role ID mapping for automatic rank assignment by the bot
CREATE TABLE IF NOT EXISTS discord_role_map (
  discord_role_id text PRIMARY KEY,
  rank text NOT NULL,
  UNIQUE (rank)
);

INSERT INTO discord_role_map (discord_role_id, rank) VALUES
  ('1572852668551012372', 'full_access'),
  ('1572852760213327952', 'founder'),
  ('1572860368936763495', 'community_manager'),
  ('1565700189145006192', 'admin_commission'),
  ('1558840346581012603', 'manager_staff'),
  ('1572855559844012142', 'assistant_manager'),
  ('1582048479088484594', 'coordinator'),
  ('1582048824992595968', 'operator'),
  ('1558840366231453736', 'supervisor'),
  ('1572855773565030410', 'administrator'),
  ('1558840371331731526', 'moderator'),
  ('1582049578742587454', 'trial_moderator'),
  ('1572856459509760030', 'helper'),
  ('1582049840978723088', 'trial_helper')
ON CONFLICT (discord_role_id) DO UPDATE SET rank = EXCLUDED.rank;

ALTER TABLE discord_role_map ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON discord_role_map TO service_role;

-- 5. Only karolexan.20 may hold Full Access
CREATE OR REPLACE FUNCTION enforce_full_access_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.rank = 'full_access' AND NEW.roblox_name IS DISTINCT FROM 'Anonymus20278' THEN
    RAISE EXCEPTION 'Doar karolexan.20 poate avea gradul Full Access.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_full_access_owner_trigger ON staff_profiles;
CREATE TRIGGER enforce_full_access_owner_trigger
BEFORE INSERT OR UPDATE ON staff_profiles
FOR EACH ROW EXECUTE FUNCTION enforce_full_access_owner();
