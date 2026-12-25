/*
# Enable pg_cron for automatic rank sync

1. Purpose
- Enables the pg_cron extension so a scheduled job can trigger the Discord
  rank sync every 5 minutes (companion to sync_all_ranks()).
*/

CREATE EXTENSION IF NOT EXISTS pg_cron;
