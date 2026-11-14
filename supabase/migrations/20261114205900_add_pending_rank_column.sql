/*
# Add pending_rank column for deferred promotions

1. Changes
- Add `pending_rank` (text, nullable) to `staff_profiles`. When set, the user's rank will be updated to this value on their next login.
- Add `pending_rank_reason` (text, nullable) to store the reason for the pending change.

2. Security
- No new tables. Existing RLS policies on staff_profiles already cover UPDATE.
*/

ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS pending_rank text;
ALTER TABLE public.staff_profiles ADD COLUMN IF NOT EXISTS pending_rank_reason text;