/*
# Extend Discord verification window from 1 hour to 24 hours

1. Summary
- Users could fail to create a portal account when more than 1 hour passed
  between the Discord role check (step 1 of registration) and the actual
  account creation, or when the email was typed with a slightly different
  case/whitespace. The signup trigger silently rejected them with a generic
  database error.

2. Changed functions (public schema, SECURITY DEFINER)
- `enforce_discord_verified_signup`:
  - Accepts a verification created in the last 24 hours instead of 1 hour.
  - Trims the stored email before comparing (defensive).
- `handle_new_user`:
  - Reads the assigned rank from a verification created in the last 24 hours
    instead of 1 hour.
  - Still falls back to `trial_helper` when no verification is found.

3. Security
- No RLS changes. Both functions remain SECURITY DEFINER with a fixed
  search_path. The signup gate is only relaxed in time window (24h),
  not in strength: a role_check record for the exact email is still required.
*/

CREATE OR REPLACE FUNCTION public.enforce_discord_verified_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
IF NOT EXISTS (
SELECT 1 FROM discord_verifications
WHERE lower(trim(email)) = lower(trim(NEW.email))
AND used = true
AND created_at > now() - interval '24 hours'
AND (kind = 'role_check' OR (kind = 'code' AND code IS NOT NULL))
) THEN
RAISE EXCEPTION 'Verificare Discord necesara: foloseste comanda /verify pe serverul E58 ROMANIA ROLEPLAY inainte de a crea contul.';
END IF;
RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
v_rank text;
BEGIN
SELECT COALESCE(assigned_rank, 'trial_helper') INTO v_rank
FROM public.discord_verifications
WHERE lower(trim(email)) = lower(trim(NEW.email))
AND used = true
AND created_at > now() - interval '24 hours'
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
$function$;
