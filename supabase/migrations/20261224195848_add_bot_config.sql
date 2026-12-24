/*
# Bot configuration table for the Discord verification bot

1. New Tables
- `bot_config`: key/value store for Discord bot credentials
  - `key` (text, primary key) - e.g. `discord_public_key`, `discord_bot_token`
  - `value` (text)
  - `updated_at` (timestamptz)
2. Security
- RLS enabled; no anon/authenticated policies - server-side only (service_role).
- Grant SELECT/INSERT/UPDATE/DELETE to `service_role` only.
3. Notes
- The public portal and edge function read these values only through service_role.
- Tokens are never exposed to the browser.
*/

CREATE TABLE IF NOT EXISTS bot_config (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE bot_config ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON bot_config TO service_role;
