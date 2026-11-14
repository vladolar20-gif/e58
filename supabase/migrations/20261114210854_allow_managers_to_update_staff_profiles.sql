/*
# Allow staff managers to update other staff profiles

1. Changes
- Add UPDATE policy on staff_profiles allowing authenticated users whose own rank level >= manager_staff (9) to update ANY staff profile row.
- This is needed so managers can promote/demote other members.
- The existing update_own_staff_profile policy (auth.uid() = user_id) remains for self-edits.

2. Security
- The new policy uses a subquery to check the requesting user's own rank from their staff_profile row.
- Only users with rank level >= manager_staff can update others' profiles.
*/

CREATE POLICY "update_staff_profiles_by_managers"
  ON public.staff_profiles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.staff_profiles sp
      WHERE sp.user_id = auth.uid()
        AND sp.rank IN ('manager_staff','high_staff_council','community_manager','co_owner','owner','founder','discord_developer')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.staff_profiles sp
      WHERE sp.user_id = auth.uid()
        AND sp.rank IN ('manager_staff','high_staff_council','community_manager','co_owner','owner','founder','discord_developer')
    )
  );