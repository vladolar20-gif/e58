import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import { createPublicKey, verify as verifySignature } from "node:crypto";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, X-Api-Key, X-Signature-Ed25519, X-Signature-Timestamp",
};

// E58 ROMANIA ROLEPLAY Discord guild (actual server the bot is invited to)
const GUILD_ID = "1385597856022265896";

// Base staff role: holding it without a grade role still grants trial_helper
const BASE_STAFF_ROLE_ID = "1572857223879860309";

interface BotConfig {
  discord_public_key: string;
  discord_bot_token: string;
  discord_client_id: string;
  discord_sync_secret: string;
}

async function getBotConfig(): Promise<BotConfig | null> {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const { data } = await supabase.from("bot_config").select("key, value");
  if (!data) return null;
  const map = Object.fromEntries(data.map((r) => [r.key, r.value]));
  return {
    discord_public_key: map.discord_public_key || "",
    discord_bot_token: map.discord_bot_token || "",
    discord_client_id: map.discord_client_id || "1585750727354097830",
    discord_sync_secret: map.discord_sync_secret || "",
  };
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function interactionResponse(content: string): Response {
  return new Response(
    JSON.stringify({ type: 4, data: { flags: 64, content } }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}

// Ed25519 signature check required by Discord for interactions endpoints
function verifyDiscordSignature(publicKeyHex: string, req: Request, body: string): boolean {
  try {
    const signature = req.headers.get("X-Signature-Ed25519");
    const timestamp = req.headers.get("X-Signature-Timestamp");
    if (!signature || !timestamp || !publicKeyHex) return false;

    const key = createPublicKey({
      key: Buffer.concat([
        Buffer.from("302a300506032b6570032100", "hex"),
        Buffer.from(publicKeyHex, "hex"),
      ]),
      format: "der",
      type: "spki",
    });

    return verifySignature(
      "ed25519",
      Buffer.concat([Buffer.from(timestamp), Buffer.from(body)]),
      key,
      Buffer.from(signature, "hex"),
    );
  } catch {
    return false;
  }
}

// Resolve the member's highest portal rank from the guild's role map
async function resolveMemberRank(
  botToken: string,
  guildId: string,
  memberRoles: string[],
): Promise<{ rank: string | null; error?: string }> {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
    headers: { Authorization: `Bot ${botToken}` },
  });
  if (!res.ok) {
    return { rank: null, error: "Nu am putut citi rolurile de pe server. Botul are acces?" };
  }
  const roles = (await res.json()) as { id: string }[];
  const { data: mapRows } = await supabase.from("discord_role_map").select("discord_role_id, rank");
  if (!mapRows) return { rank: null };

  const known = new Set(roles.map((r) => r.id));
  const RANK_SENIORITY = [
    'trial_helper', 'helper', 'trial_moderator', 'moderator', 'administrator',
    'supervisor', 'operator', 'coordinator', 'assistant_manager', 'manager_staff',
    'admin_commission', 'community_manager', 'co_owner', 'founder',
  ];

  let memberRank: string | null = null;
  for (const m of mapRows) {
    if (!known.has(m.discord_role_id) || !memberRoles.includes(m.discord_role_id)) continue;
    if (!memberRank || RANK_SENIORITY.indexOf(m.rank) > RANK_SENIORITY.indexOf(memberRank)) {
      memberRank = m.rank;
    }
  }
  // Base staff role without a grade role -> entry-level staff
  if (!memberRank && memberRoles.includes(BASE_STAFF_ROLE_ID)) {
    memberRank = "trial_helper";
  }
  return { rank: memberRank };
}

async function handleVerifyCommand(
  user: { id: string; username: string },
  memberRoles: string[],
  emailRaw: string,
  guildId: string,
): Promise<string> {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const config = await getBotConfig();
  if (!config?.discord_bot_token) {
    return "❌ Bot necomfigurat. Contacteaza un Fondator.";
  }

  const { rank: memberRank, error: rankError } = await resolveMemberRank(
    config.discord_bot_token,
    guildId,
    memberRoles,
  );
  if (rankError) return `❌ ${rankError}`;
  if (!memberRank) {
    return "❌ Nu ai grad de staff pe serverul E58 ROMANIA ROLEPLAY. Contul nu poate fi creat.";
  }

  const cleanEmail = String(emailRaw).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return "❌ Adresa de email nu este valida. Exemplu: /verify email:nume@exemplu.com";
  }

  const { error: insertError } = await supabase.from("discord_verifications").insert({
    discord_user_id: user.id,
    discord_username: user.username,
    email: cleanEmail,
    code: null,
    kind: "role_check",
    used: true,
    assigned_rank: memberRank,
  });
  if (insertError) {
    return "❌ Nu am putut inregistra verificarea. Incearca din nou.";
  }

  return (
    `✅ Verificat, **${user.username}**! Grad detectat: **${memberRank}**.\n\n` +
    `Poti crea contul in portal cu emailul \`${cleanEmail}\` in urmatorul brand.`
  );
}

// -------- Portal sync actions (called by the frontend, protected by secret) --------

async function fetchMember(
  botToken: string,
  discordQuery: string,
): Promise<{ id: string; user?: { username?: string }; roles?: string[] } | null> {
  const q = discordQuery.trim();
  if (/^\d{15,21}$/.test(q)) {
    // cache-bust: Discord CDN caches member GETs briefly, so a role gained
    // moments ago may be missing otherwise. Always re-verify live roles.
    const res = await fetch(
      `https://discord.com/api/v10/guilds/${GUILD_ID}/members/${q}?cache_bust=${Date.now()}`,
      { headers: { Authorization: `Bot ${botToken}`, "Cache-Control": "no-cache" } },
    );
    if (res.ok) return await res.json();
    return null;
  }
  const res = await fetch(
    `https://discord.com/api/v10/guilds/${GUILD_ID}/members/search?query=${encodeURIComponent(q)}&limit=10`,
    { headers: { Authorization: `Bot ${botToken}` } },
  );
  if (!res.ok) return null;
  const members = (await res.json()) as { user: { id: string; username: string; global_name?: string | null }; nick?: string | null }[];
  const lower = q.toLowerCase();
  const exact = members.find(
    (m) =>
      m.user.username.toLowerCase() === lower ||
      (m.user.global_name || "").toLowerCase() === lower ||
      (m.nick || "").toLowerCase() === lower,
  );
  return exact || null;
}

async function syncByEmail(
  emailRaw: string,
  discordId: string,
  mode: "login" | "register",
  discordQuery?: string,
): Promise<Response> {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const config = await getBotConfig();
  if (!config?.discord_bot_token) return json({ error: "Bot necomfigurat." }, 500);

  const cleanEmail = String(emailRaw).trim().toLowerCase();

  // Find the Discord member: registration resolves by ID or username;
  // login uses the profile's stored discord_id or the last role check by email.
  let discordUserId = discordId ? String(discordId).trim() : "";
  let discordUsername = "";
  let memberRoles: string[] | null = null;

  if (mode === "register" && discordQuery) {
    const member = await fetchMember(config.discord_bot_token, discordQuery);
    if (!member) {
      return json({ error: "Nu am gasit membrul pe server. Verifica ID-ul sau username-ul." }, 404);
    }
    discordUserId = member.id;
    discordUsername = member.user?.username || "";
    memberRoles = member.roles || [];
  } else if (discordUserId) {
    const res = await fetch(
      `https://discord.com/api/v10/guilds/${GUILD_ID}/members/${discordUserId}?cache_bust=${Date.now()}`,
      { headers: { Authorization: `Bot ${config.discord_bot_token}`, "Cache-Control": "no-cache" } },
    );
    if (res.ok) {
      const member = await res.json() as { roles?: string[] };
      memberRoles = member.roles || [];
    }
  }

  if (!memberRoles) {
    // Fallback: search recent role_checks by email to find the discord id
    const { data: verif } = await supabase
      .from("discord_verifications")
      .select("discord_user_id")
      .ilike("email", cleanEmail)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (verif?.discord_user_id) {
      const res = await fetch(
        `https://discord.com/api/v10/guilds/${GUILD_ID}/members/${verif.discord_user_id}?cache_bust=${Date.now()}`,
        { headers: { Authorization: `Bot ${config.discord_bot_token}`, "Cache-Control": "no-cache" } },
      );
      if (res.ok) {
        const member = await res.json() as { roles?: string[] };
        discordUserId = verif.discord_user_id;
        memberRoles = member.roles || [];
      }
    }
  }

  if (!memberRoles) {
    return json({ error: "Nu am gasit membrul pe serverul de Discord." }, 404);
  }

  const { rank: memberRank } = await resolveMemberRank(
    config.discord_bot_token,
    GUILD_ID,
    memberRoles,
  );

  // Record the role check so the signup trigger accepts this email for an hour
  await supabase.from("discord_verifications").insert({
    discord_user_id: discordUserId,
    discord_username: discordUsername || null,
    email: cleanEmail,
    code: null,
    kind: "role_check",
    used: true,
    assigned_rank: memberRank,
  });

  if (mode === "register") {
    if (!memberRank) {
      return json({ error: "Nu ai grad de staff pe serverul E58. Contul nu poate fi creat." }, 403);
    }
    return json({ success: true, rank: memberRank });
  }

  // mode === "login": update profile rank + active state
  const { data: profile } = await supabase
    .from("staff_profiles")
    .select("id, rank, is_active")
    .eq("discord_id", discordId)
    .maybeSingle();

  if (!profile) return json({ success: true, rank: memberRank, profile_updated: false });

  const updates: Record<string, unknown> = {};
  if (memberRank && memberRank !== profile.rank) updates.rank = memberRank;
  if (memberRank && !profile.is_active) updates.is_active = true;
  if (!memberRank && profile.is_active) updates.is_active = false;

  if (Object.keys(updates).length > 0) {
    await supabase.from("staff_profiles").update(updates).eq("id", profile.id);
    await supabase.from("logs").insert({
      log_type: updates.is_active === true ? "staff_unbanned" : updates.is_active === false ? "staff_removed" : "rank_change",
      roblox_name: String(discordUserId),
      details: `Sync Discord: rank=${memberRank || "niciunul"}, ${JSON.stringify(updates)}`,
    });
  }

  return json({
    success: true,
    rank: memberRank,
    profile_updated: Object.keys(updates).length > 0,
    is_active: memberRank ? true : false,
  });
}

// Sync every staff member's rank from Discord roles. Called by the pg_cron
// job every 5 minutes (X-Sync-Id header holds the sync secret).
async function syncAllMembers(): Promise<Response> {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const config = await getBotConfig();
  if (!config?.discord_bot_token) return json({ error: "Bot necomfigurat." }, 500);

  const { data: profiles } = await supabase
    .from("staff_profiles")
    .select("id, discord_id, rank, is_active")
    .neq("discord_id", "");
  if (!profiles || profiles.length === 0) return json({ success: true, synced: 0 });

  let synced = 0;
  for (const p of profiles as { id: string; discord_id: string; rank: string; is_active: boolean }[]) {
    try {
      const res = await fetch(
        `https://discord.com/api/v10/guilds/${GUILD_ID}/members/${p.discord_id}`,
        { headers: { Authorization: `Bot ${config.discord_bot_token}` } },
      );
      if (!res.ok) continue;
      const member = await res.json() as { roles?: string[] };
      const { rank: memberRank } = await resolveMemberRank(
        config.discord_bot_token,
        GUILD_ID,
        member.roles || [],
      );

      const updates: Record<string, unknown> = {};
      if (memberRank && memberRank !== p.rank) updates.rank = memberRank;
      if (memberRank && !p.is_active) updates.is_active = true;
      if (!memberRank && p.is_active) updates.is_active = false;

      if (Object.keys(updates).length > 0) {
        await supabase.from("staff_profiles").update(updates).eq("id", p.id);
        await supabase.from("logs").insert({
          log_type: updates.is_active === true ? "staff_unbanned" : updates.is_active === false ? "staff_removed" : "rank_change",
          details: `Sync automat Discord: rank=${memberRank || "niciunul"}, ${JSON.stringify(updates)}`,
        });
        synced++;
      }
    } catch {
      // Skip members that fail; the next run will retry
    }
  }

  return json({ success: true, synced });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const action = body.action as string | undefined;

    // ---------- Portal route: role-based signup / login sync ----------
    if (action === "check_role" || action === "sync_login" || action === "sync_all") {
      if (action === "sync_all") {
        const cfg = await getBotConfig();
        const provided = req.headers.get("X-Sync-Id") || "";
        if (!cfg?.discord_sync_secret || provided !== cfg.discord_sync_secret) {
          return json({ error: "Secret de sincronizare invalid." }, 401);
        }
        return await syncAllMembers();
      }
      const supabaseAnon = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_ANON_KEY")!,
      );
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
      const { data: rate } = await supabaseAnon.rpc("check_verification_rate", { p_ip: ip }).maybeSingle();
      if (rate && !(rate as { allowed: boolean }).allowed) {
        return json({ error: "Prea multe incercari. Incearca din nou intr-o ora." }, 429);
      }
      const config = await getBotConfig();
      return await syncByEmail(body.email, body.discord_id || "", action === "check_role" ? "register" : "login", body.discord_query);
    }

    // ---------- Discord interactions endpoint (the bot itself) ----------
    const config = await getBotConfig();
    const rawBody = JSON.stringify(body);

    // Discord sends a PING when you first save the interactions endpoint URL
    if (body.type === 1) {
      return json({ type: 1 });
    }

    if (!config || !config.discord_public_key) {
      return json({ error: "Bot necofigurat: lipseste cheia publica Discord." }, 500);
    }

    const req2 = new Request(req.url, {
      method: req.method,
      headers: req.headers,
      body: rawBody,
    });
    if (!verifyDiscordSignature(config.discord_public_key, req2, rawBody)) {
      return json({ error: "Semnatura invalida" }, 401);
    }

    if (body.type === 2 && body.data?.name === "verify") {
      const member = body.member;
      const emailOption = (body.data.options || []).find((o: { name: string }) => o.name === "email");
      if (!member?.user) return interactionResponse("❌ Nu am putut identifica membrul.");
      if (!emailOption?.value) {
        return interactionResponse("❌ Te rugam sa introduci emailul: /verify email:adresa@exemplu.com");
      }
      return await handleVerifyCommand(
        { id: member.user.id, username: member.user.username },
        member.roles || [],
        emailOption.value,
        body.guild_id || GUILD_ID,
      );
    }

    return json({ error: "Comanda necunoscuta" }, 400);
  } catch (err) {
    return json({ error: err?.message || "Eroare interna" }, 500);
  }
});
