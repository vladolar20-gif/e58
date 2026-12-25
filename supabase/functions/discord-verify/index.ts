import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import { createPublicKey, verify as verifySignature } from "node:crypto";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, X-Api-Key, X-Signature-Ed25519, X-Signature-Timestamp",
};

// E58 ROMANIA ROLEPLAY Discord guild (actual server the bot is invited to)
const GUILD_ID = "1385597856022265896";

const STAFF_ROLE_NAMES = [
  "trial helper", "helper", "trial moderator", "moderator", "trial administrator",
  "administrator", "supervisor", "operator", "manager staff", "high staff",
  "high staff council", "community manager", "co-owner", "co_owner", "owner",
  "fondator", "founder", "discord developer", "staff",
];

interface BotConfig {
  discord_public_key: string;
  discord_bot_token: string;
  discord_client_id: string;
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

async function getStaffRoleIds(botToken: string): Promise<Set<string>> {
  const res = await fetch(`https://discord.com/api/v10/guilds/${GUILD_ID}/roles`, {
    headers: { Authorization: `Bot ${botToken}` },
  });
  if (!res.ok) return new Set();
  const roles = (await res.json()) as { id: string; name: string }[];
  return new Set(roles.filter((r) => STAFF_ROLE_NAMES.includes(r.name.toLowerCase())).map((r) => r.id));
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

  // Fetch all guild roles once and resolve the member's staff roles
  let staffRoleMap: { roleId: string; rank: string }[] = [];
  if (config?.discord_bot_token) {
    const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
      headers: { Authorization: `Bot ${config.discord_bot_token}` },
    });
    if (res.ok) {
      const roles = (await res.json()) as { id: string }[];
      const { data: mapRows } = await supabase.from("discord_role_map").select("discord_role_id, rank");
      if (mapRows) {
        const known = new Set(roles.map((r) => r.id));
        staffRoleMap = mapRows
          .filter((m) => known.has(m.discord_role_id))
          .map((m) => ({ roleId: m.discord_role_id, rank: m.rank }));
      }
    }
  }

  // Highest role the member holds, by portal rank level (RANK_LEVELS order reversed:
  // map rows ordered by seniority so the last matching wins)
  const RANK_SENIORITY = [
    'trial_helper', 'helper', 'trial_moderator', 'moderator', 'administrator',
    'supervisor', 'operator', 'coordinator', 'assistant_manager', 'manager_staff',
    'admin_commission', 'community_manager', 'co_owner', 'founder',
  ];
  let memberRank: string | null = null;
  for (const { roleId, rank } of staffRoleMap) {
    if (!memberRoles.includes(roleId)) continue;
    if (!memberRank || RANK_SENIORITY.indexOf(rank) > RANK_SENIORITY.indexOf(memberRank)) {
      memberRank = rank;
    }
  }
  if (!memberRank) {
    return "❌ Nu ai grad de staff pe serverul E58 ROMANIA ROLEPLAY. Contul nu poate fi creat.";
  }

  const cleanEmail = String(emailRaw).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return "❌ Adresa de email nu este valida. Exemplu: /verify email:nume@exemplu.com";
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const { error: insertError } = await supabase.from("discord_verifications").insert({
    discord_user_id: user.id,
    discord_username: user.username,
    email: cleanEmail,
    code,
    assigned_rank: memberRank,
  });
  if (insertError) {
    return "❌ Nu am putut genera codul. Incearca din nou.";
  }

  return (
    `✅ Verificare reusita, **${user.username}**!\n\n` +
    `Codul tau de inregistrare: \`${code}\`\n` +
    `Email: \`${cleanEmail}\`\n\n` +
    `Introdu acest cod in portal la inregistrare. Codul expira in 30 de minute.`
  );
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const action = body.action as string | undefined;

    // ---------- Portal route: consume a code at signup ----------
    if (action === "check_code") {
      const supabaseAnon = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_ANON_KEY")!,
      );
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
      const { data: rate } = await supabaseAnon.rpc("check_verification_rate", { p_ip: ip }).maybeSingle();
      if (rate && !(rate as { allowed: boolean }).allowed) {
        return json({ error: "Prea multe incercari. Incearca din nou intr-o ora." }, 429);
      }

      const { email, code } = body;
      if (!email || !code) {
        return json({ error: "Email si cod sunt obligatorii." }, 400);
      }

      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      );

      const { data: verification, error: verifyError } = await supabase
        .from("discord_verifications")
        .select("id, discord_username, used, expires_at")
        .eq("code", String(code).trim())
        .ilike("email", String(email).trim())
        .maybeSingle();

      if (verifyError || !verification) {
        return json({ error: "Cod invalid pentru acest email." }, 400);
      }
      if (verification.used) {
        return json({ error: "Acest cod a fost deja folosit." }, 400);
      }
      if (new Date(verification.expires_at).getTime() < Date.now()) {
        return json({ error: "Codul a expirat. Ruleaza /verify din nou pe Discord." }, 400);
      }

      const { error: updateError } = await supabase
        .from("discord_verifications")
        .update({ used: true })
        .eq("id", verification.id);
      if (updateError) {
        return json({ error: "Nu am putut valida codul. Incearca din nou." }, 500);
      }

      return json({ success: true, discord_username: verification.discord_username });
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
      const interactionToken = body.token as string;
      const appId = config.discord_client_id;

      // Discord requires a response within 3 seconds. Acknowledge immediately
      // with a deferred ephemeral reply, then deliver the result via followup.
      const task = (async () => {
        let msg: string;
        if (!member?.user) {
          msg = "❌ Nu am putut identifica membrul.";
        } else if (!emailOption?.value) {
          msg = "❌ Te rugam sa introduci emailul: /verify email:adresa@exemplu.com";
        } else {
          msg = await handleVerifyCommand(
            { id: member.user.id, username: member.user.username },
            member.roles || [],
            emailOption.value,
            body.guild_id || GUILD_ID,
          );
        }
        await fetch(
          `https://discord.com/api/v10/webhooks/${appId}/${interactionToken}/messages/@original`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bot ${config.discord_bot_token}`,
            },
            body: JSON.stringify({ content: msg, flags: 64 }),
          },
        );
      })();

      const runtime = (globalThis as { EdgeRuntime?: { waitUntil: (p: Promise<unknown>) => void } }).EdgeRuntime;
      if (runtime?.waitUntil) {
        runtime.waitUntil(task);
      } else {
        task.catch(() => {});
      }

      return new Response(
        JSON.stringify({ type: 5, data: { flags: 64 } }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    return json({ error: "Comanda necunoscuta" }, 400);
  } catch (err) {
    return json({ error: err?.message || "Eroare interna" }, 500);
  }
});
