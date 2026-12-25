/*
# Automatic rank sync every 5 minutes (pg_cron + pg_net)

1. Purpose
- Until now, a member's portal rank synced from Discord roles only at login.
- Now a scheduled job runs every 5 minutes and syncs ALL staff members at
  once: if a member gains a grade role on Discord (e.g. Trial Helper ->
  Administrator), the portal rank updates automatically; if they lose all
  staff roles, the account is deactivated (banned from the panel); if they
  regain a role, it is reactivated automatically.

2. How it works
- pg_cron schedules `public.sync_all_ranks()` every 5 minutes.
- `sync_all_ranks` uses pg_net to POST to the `discord-verify` edge function
  with action `sync_all`. The edge function (which holds the bot token) reads
  every member's roles from Discord and updates staff_profiles + logs.
- Auth for the call uses the `discord_sync_secret` already stored in
  bot_config (sent via the X-Sync-Id header).

3. New objects
- Function `public.sync_all_ranks()` (SECURITY DEFINER): fires the HTTP
  request, returns the pg_net request id. REVOKE from PUBLIC/anon, EXECUTE to
  service_role only (it is what cron runs as).
- cron job `sync-discord-ranks` — standard cron schedule, every 5 minutes.

4. Security
- No table or policy changes. The secret never leaves the database.
- pg_net is async: the sync itself runs in the edge function.
*/

CREATE OR REPLACE FUNCTION public.sync_all_ranks()
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, net
AS $$
DECLARE
  v_req bigint;
  v_secret text;
BEGIN
  SELECT value INTO v_secret FROM bot_config WHERE key = 'discord_sync_secret';
  SELECT net.http_post(
    'https://brjvbstugaerajxwnhyr.supabase.co/functions/v1/discord-verify',
    jsonb_build_object('action', 'sync_all'),
    NULL,
    jsonb_build_object(
      'Content-Type', 'application/json',
      'X-Sync-Id', v_secret
    ),
    30000
  ) INTO v_req;
  RETURN v_req;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.sync_all_ranks() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sync_all_ranks() TO service_role;

SELECT cron.schedule(
  'sync-discord-ranks',
  '*/5 * * * *',
  $$SELECT public.sync_all_ranks();$$
);
