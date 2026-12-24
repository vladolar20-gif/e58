# Project memory

## Product intent & audience

- **Portal-Staff-E58**: Staff/admin portal built with Vite + React for the **E58 ROMÂNIA ROLEPLAY** gaming community.
- Integrates with **Discord** (username + ID) and **Roblox** (username + ID) platforms.
- Audience: staff members with role-based permission levels (e.g., "Discord Developer" = maximum permissions).
- Account creation is restricted to Discord staff: users must have a staff role on the Discord server **ID `1572857223879860309`** to register.

## Brand personality & voice

- Communication in **Romanian**.
- Problem-solving, direct, reassuring tone; explains root cause before proposing fix.

## Visual design & UX direction

- **Visual identity**: very dark background with **gold accent**; **Space Grotesk** headings, **Inter** body; blur effects, subtle shadows, hover animations on menu and cards.
- **Navigation shell**: sidebar with gold logo, active-page vertical bar indicator, round avatar with user initial; mobile drawer menu with hamburger.
- **Auth screens**: card on blurred background; Roblox/Discord fields in two columns. Registration now includes a Discord verification step (email + 6-digit code).
- **Dashboard**: clock-in card with gold gradient, restyled stats and lists, user grade next to title.
- Staff grade colors recalibrated for dark/gold theme (purple tones removed).
- **Jurnal** page for viewing all logged actions; account detail view uses a modal (`selected` state).
- Permission-gated UI: sensitive buttons (e.g., password reset) render only for maximum-permission grade.
- **Pending**: secondary pages (Ture, Sanctiuni, Warn-uri, Membri etc.) still use old card styling — awaiting user confirmation to restyle.

## Decisions, constraints & rationale

- **Auth flow**: standard registration is canonical; manual DB insertion causes untraceable auth failures — avoid.
- **Registration gated by Discord staff verification** (new):
  - Bot lives inside the portal — no separate hosting. Discord Interactions hit a secured portal endpoint (`discord-verify` server function), cryptographically signed so only Discord can call it.
  - Flow: staff run `/verify <email>` on Discord → if they hold a staff role (Trial Helper, Helper, Moderator, Administrator, etc.), bot DMs a **6-digit code valid 30 minutes** → user completes registration in portal with email + code.
  - Enforcement is at **database level**: DB rejects account creation without a valid Discord verification for that email.
  - Rate limiting: max **5 code attempts per hour**.
  - A config table stores bot keys; secrets (Public Key, bot token) are kept in secure storage — never in memory or code.
- **Sessions table**: `user` column is `text`, not numeric ID — auth functions must convert types when comparing/querying.
- Successful auth returns an **access token**. Staff credentials exist only via secure storage — never store/display them in memory.
- **Account fields**: email, password, Discord grade/role, Roblox username + numeric ID, Discord username + numeric ID.
- **Password policy**: min 6 characters; reset requires confirm; reset button visible only to Discord Developer grade; `showResetForm` must reset when account modal closes (`setSelected(null)`).
- **Logging — two destinations**: DB `logs` table (sanctions, warnings, promotions/demotions, shifts, announcements, account changes, password resets) + Discord log channel via webhook "E58 ROMÂNIA ROLEPLAY · Staff Portal".
- **`log-sanction` endpoint**: Roblox game servers push sanctions via API key; they auto-flow into DB logs and Discord.

## Open questions & assumptions

- **Pending from user**: Discord application **Public Key** and **bot token** (to be stored securely), plus setting the Interactions Endpoint URL to the `discord-verify` function in the Discord Developer Portal — bot is not yet live.
- Backend stack and auth mechanism (JWT vs session) not yet confirmed.
- Whether to restyle remaining secondary pages to the new design — awaiting confirmation.
- Whether dark/gold identity should extend by default to all future pages/components.