# Project memory

## Product intent & audience

- **Portal-Staff-E58**: Staff/admin portal built with Vite + React for the **E58 ROMÂNIA ROLEPLAY** gaming community.
- Integrates with **Discord** (username + ID) and **Roblox** (username + ID) platforms.
- Audience: staff members with role-based permission levels (e.g., "Discord Developer" = maximum permissions).

## Brand personality & voice

- Communication in **Romanian**.
- Problem-solving, direct, reassuring tone; explains root cause before proposing fix.

## Visual design & UX direction

- **New visual identity (full UI redesign)**: very dark background with **gold accent** (replaced old blue scheme); **Space Grotesk** for headings, **Inter** for body; blur effects, subtle shadows, hover animations on menu and cards.
- **Navigation shell**: sidebar with gold logo, active-page indicator via vertical bar, round avatar with user initial; mobile uses a drawer menu with hamburger button (replaced old horizontal bar).
- **Auth screens**: card on blurred background; Roblox/Discord fields laid out in two columns for compactness.
- **Dashboard**: clock-in card with gold gradient, restyled stats and lists, user grade shown next to title.
- **Staff grade colors** recalibrated for the dark/gold theme (purple tones removed).
- Portal has a **Jurnal** page in the menu for viewing all logged actions.
- Account detail view uses a modal (`selected` state) to show per-account info and actions.
- Permission-gated UI: sensitive buttons (e.g., password reset) are rendered only for the maximum-permission grade.
- **Pending**: secondary pages (Ture, Sanctiuni, Warn-uri, Membri etc.) still use old card styling; user hasn't yet confirmed restyling them.

## Decisions, constraints & rationale

- **Auth flow**: Standard app registration flow is the canonical way to create accounts. Manual DB insertion causes hard-to-trace auth failures — avoid it.
- **Sessions table**: `user` column is typed as `text`, not numeric ID. Auth functions must apply proper type conversion when comparing/querying.
- **Login output**: Successful authentication returns an **access token**. Authentication credentials for staff accounts exist and are referenced via secure storage — never store or display them in memory.
- **Account fields**: email, password, Discord grade/role, Roblox username + numeric ID, Discord username + numeric ID.
- **Password policy**: minimum 6 characters; reset requires entering and confirming a new password.
- **Password reset feature**: DB function + UI button on account detail page, visible only to Discord Developer grade; logged to DB + Discord like other actions. `showResetForm` state must be reset when the account modal closes (`setSelected(null)`).
- **Logging system — two destinations**:
  - DB: `logs` table stores all important staff actions (sanctions, warnings, promotions/demotions, staff shifts, announcements, account modifications, password resets).
  - Discord: all actions also sent as automated messages to a Discord log channel via webhook named "E58 ROMÂNIA ROLEPLAY · Staff Portal".
- **`log-sanction` endpoint**: Roblox game servers can push sanctions directly into the portal via an API key; those sanctions auto-flow into both the DB logs and Discord.

## Open questions & assumptions

- Backend stack and auth mechanism (JWT vs session) not yet confirmed.
- Discord webhook URL/value not yet surfaced in code review; user may want to change the target log channel.
- Whether to restyle remaining secondary pages to the new design — awaiting user confirmation.
- Whether the new dark/gold identity should extend to any future pages/components by default.