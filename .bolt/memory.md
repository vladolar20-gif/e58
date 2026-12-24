# Project memory

## Product intent & audience

- **Portal-Staff-E58**: Staff/admin portal built with Vite + React for the **E58 ROMÂNIA ROLEPLAY** gaming community.
- Integrates with **Discord** (username + ID) and **Roblox** (username + ID) platforms.
- Audience: staff members with role-based permission levels (e.g., "Discord Developer" = maximum permissions).
- Account creation restricted to Discord staff: users must hold a staff role on the Discord server **ID `1572857223879860309`** to register.

## Brand personality & voice

- Communication in **Romanian**.
- Problem-solving, direct, reassuring tone; explains root cause before proposing fix.

## Visual design & UX direction

- **Visual identity**: very dark background with **gold accent**; **Space Grotesk** headings, **Inter** body; blur effects, subtle shadows, hover animations on menu and cards.
- **Navigation shell**: sidebar with gold logo, active-page vertical bar indicator, round avatar with user initial; mobile drawer menu with hamburger.
- **Auth screens**: card on blurred background; Roblox/Discord fields in two columns. Registration includes a Discord verification step (email + 6-digit code).
- **Dashboard**: clock-in card with gold gradient, restyled stats and lists, user grade next to title.
- Staff grade colors recalibrated for dark/gold theme (purple tones removed).
- **Jurnal** page for all logged actions; account detail view uses a modal (`selected` state).
- Permission-gated UI: sensitive buttons (e.g., password reset) render only for maximum-permission grade.
- **Setari Cont** page now includes a "Bot Discord" section at the top showing the Interactions Endpoint URL for easy copying.
- **Pending**: secondary pages (Ture, Sanctiuni, Warn-uri, Membri etc.) still use old card styling — awaiting user confirmation to restyle.

## Decisions, constraints & rationale

- **Auth flow**: standard registration is canonical; manual DB insertion causes untraceable auth failures — avoid.
- **Registration gated by Discord staff verification**:
  - Bot lives inside the portal — no separate hosting. Discord Interactions hit a secured portal endpoint (`discord-verify` server function), cryptographically signed so only Discord can call it.
  - Flow: staff run `/verify <email>` on Discord → if they hold a staff role (Trial Helper, Helper, Moderator, Administrator, etc.), bot DMs a **6-digit code valid 30 minutes** → user completes registration in portal with email + code.
  - Enforcement at **database level**: DB rejects account creation without a valid Discord verification for that email.
  - Rate limiting: max **5 code attempts per hour**.
  - Config table stores bot keys; token and Public Key are kept in secure storage — never in memory or code. Both are already saved.
- **Bot status**: portal-side bot setup is complete (token + Public Key saved, `/verify` command registered, codes functional). Bot appears **offline** by design — it's endpoint-based (Interactions), not a persistent gateway connection; slash commands work regardless. Making it appear online would require a keep-alive worker and is more fragile; current approach preferred unless user asks otherwise.
- **Remaining manual steps for bot to go live**: (1) invite bot via OAuth URL with client ID `1585750727354097830`, scope `bot applications.commands`, permissions 0; (2) paste the `discord-verify` endpoint URL into **Interactions Endpoint URL** in Discord Developer Portal.
- **Sessions table**: `user` column is `text`, not numeric ID — auth functions must convert types when comparing/querying.
- Successful auth returns an **access token**.
- **Account fields**: email, password, Discord grade/role, Roblox username + numeric ID, Discord username + numeric ID.
- **Password policy**: min 6 characters; reset requires confirm; reset button visible only to Discord Developer grade; `showResetForm` must reset when account modal closes (`setSelected(null)`).
- **Logging — two destinations**: DB `logs` table (sanctions, warnings, promotions/demotions, shifts, announcements, account changes, password resets) + Discord log channel via webhook "E58 ROMÂNIA ROLEPLAY · Staff Portal".
- **`log-sanction` endpoint**: Roblox game servers push sanctions via API key; they auto-flow into DB logs and Discord.

## Open questions & assumptions

- Bot not yet live: awaiting the two manual steps above (server invite + Interactions Endpoint URL in Discord Developer Portal).
- Backend stack and auth mechanism (JWT vs session) not yet confirmed.
- Whether to restyle remaining secondary pages to the new design — awaiting confirmation.
- Whether dark/gold identity should extend by default to all future pages/components.
- Whether the user wants the bot to appear permanently online (would require a keep-alive worker).