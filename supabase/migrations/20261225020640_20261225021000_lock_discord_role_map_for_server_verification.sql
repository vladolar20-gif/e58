/*
# Lock Discord role map to server-side verification

1. Summary
- The portal accepts account registration for every Discord role present in
  `public.discord_role_map`: Trial Helper, Helper, Trial Moderator, Moderator,
  Administrator, Supervizor, Operator, Cordonator STAFF, Asistent Manager STAFF,
  Manager STAFF, Comisia Administrativa, Community Manager, Co-Fondator, and
  Fondator. Full Access remains reserved separately for the designated owner.
- The Discord verification edge function reads this map with the service role
  after checking the member's live roles on the configured Discord server.

2. Changed tables
- `public.discord_role_map`
  - No columns or rows are changed.
  - The browser roles `anon` and `authenticated` can no longer read or modify
    the trusted Discord role-to-rank mapping.

3. Security
- Revoke all Data API privileges on `discord_role_map` from `anon` and
  `authenticated` so a browser cannot add a fake Discord role or change a rank.
- Grant only SELECT to `service_role`, which is the role used by the Discord
  verification edge function.
- Existing RLS remains enabled and no user data is deleted.
*/

REVOKE ALL PRIVILEGES ON TABLE public.discord_role_map FROM anon, authenticated;
GRANT SELECT ON TABLE public.discord_role_map TO service_role;