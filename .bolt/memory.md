# Project memory

## Product intent & audience

- **Portal-Staff-E58**: Staff/admin portal built with Vite + React for the **E58 ROMÂNIA ROLEPLAY** gaming community.
- Integrates with **Discord** (username + ID) and **Roblox** (username + ID) platforms.
- Audience: staff members with role-based permission levels (e.g., "Discord Developer" = maximum permissions).

## Brand personality & voice

- Communication in **Romanian**.
- Problem-solving, direct, reassuring tone; explains root cause before proposing fix.

## Visual design & UX direction

- Portal has a **Jurnal** page in the menu for viewing all logged actions.
- Account detail view uses a modal (`selected` state) to show per-account info and actions.
- Permission-gated UI: sensitive buttons (e.g., password reset) are rendered only for the maximum-permission grade.

## Decisions, constraints & rationale

- **Auth flow**: Standard app registration flow is the canonical way to create accounts. Manual DB insertion causes hard-to-trace auth failures — avoid it.
- **Sessions table**: `user` column is typed as `text`, not numeric ID. Auth functions must apply proper type conversion when comparing/querying.
- **Login output**: Successful authentication returns an **access token**.
- **Account fields**: email, password, Discord grade/role, Roblox username + numeric ID, Discord username + numeric ID.
- **Password policy**: minimum 6 characters; reset requires entering and confirming a new password.
- **Password reset feature**: DB function + UI button on account detail page, visible only to Discord Developer grade; logged to DB + Discord like other actions. `showResetForm` state must be reset when the account modal closes (`setSelected(null)`).
- **Logging system — two destinations**:
  - DB: `logs` table stores all important staff actions (sanctions, warnings, promotions/demotions, staff shifts, announcements, account modifications, password resets).
  - Discord: all actions also sent as automated messages to a Discord log channel via webhook named "E58 ROMÂNIA ROLEPLAY · Staff Portal".
- **`log-sanction` endpoint**: Roblox game servers can push sanctions directly into the portal via an API key; those sanctions auto-flow into both the DB logs and Discord.
- **Credentials in use**: `maxgaming90123@gmail.com` / `Maxgaming272020`, grade Discord Developer, Roblox Anonymus20278 (4749584264), Discord karolexan.20 (1468248543557844992).

## Open questions & assumptions

- Backend stack and auth mechanism (JWT vs session) not yet confirmed.
- Discord webhook URL/value not yet surfaced in code review; user may want to change the target log channel.
- No `.bolt/prompt` exists yet; no global instructions to reference.