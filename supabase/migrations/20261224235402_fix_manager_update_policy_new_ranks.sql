/*
# Fix manager update policy for new rank hierarchy

1. Problem
- The RLS policy `update_staff_profiles_by_managers` on `staff_profiles` still
  referenced the OLD rank list (manager_staff, high_staff_council,
  community_manager, co_owner, owner, founder, discord_developer).
- After the rank restructure, managers hold ranks such as `full_access`,
  `founder`, `co_owner`, `community_manager`, `admin_commission` or
  `assistant_manager`-level roles, so the policy's EXISTS check failed and every
  rank change / removal performed from the Members page was rejected by the
  database with a permission error.

2. Changes
- Drop and recreate the `update_staff_profiles_by_managers` policy on
  `staff_profiles` with the NEW management rank list:
  manager_staff, admin_commission, community_manager, co_owner, founder,
  full_access.
- Both the USING and WITH CHECK clauses now match callers whose own profile has
  one of these management ranks, so managers can again update other members'
  profiles (rank changes, removals, readmissions).
- Full Access remains protected by the existing `enforce_full_access_owner`
  trigger, which still prevents anyone from being assigned the `full_access`
  rank.

3. Security
- No new grants needed: `authenticated` already holds UPDATE on `staff_profiles`;
  only the policy predicate changed.
- RLS stays enabled; non-management members still cannot update other rows.
*/

DROP POLICY IF EXISTS "update_staff_profiles_by_managers" ON staff_profiles;

CREATE POLICY "update_staff_profiles_by_managers"
ON staff_profiles FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM staff_profiles sp
    WHERE sp.user_id = auth.uid()
      AND sp.rank IN (
        'manager_staff',
        'admin_commission',
        'community_manager',
        'co_owner',
        'founder',
        'full_access'
      )
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM staff_profiles sp
    WHERE sp.user_id = auth.uid()
      AND sp.rank IN (
        'manager_staff',
        'admin_commission',
        'community_manager',
        'co_owner',
        'founder',
        'full_access'
      )
  )
);
