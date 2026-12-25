const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/discord-verify`;
const SYNC_SECRET = import.meta.env.VITE_DISCORD_SYNC_SECRET as string | undefined;

function headers(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
    ...(SYNC_SECRET ? { 'X-Sync-Secret': SYNC_SECRET } : {}),
  };
}

export interface RoleCheckResult {
  ok: boolean;
  error?: string;
  rank?: string;
}

// Called from the register screen: asks the bot whether this Discord ID or
// username holds a staff rank. Creates the DB proof the signup trigger needs.
export async function checkDiscordRole(
  email: string,
  discordQuery: string,
): Promise<RoleCheckResult> {
  try {
    const response = await fetch(FUNCTION_URL, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ action: 'check_role', email, discord_query: discordQuery }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      return { ok: false, error: data?.error || `Cererea a esuat (${response.status}).` };
    }
    if (!data?.success) {
      return { ok: false, error: 'Raspuns neasteptat de la server. Incearca din nou.' };
    }
    return { ok: true, rank: data.rank };
  } catch {
    return { ok: false, error: 'Nu am putut contacta serverul de verificare. Incearca din nou.' };
  }
}

export interface LoginSyncResult {
  ok: boolean;
  error?: string;
  rank?: string;
  isActive?: boolean;
}

// Called right after a successful login: syncs the member's Discord rank to
// their profile — promotion applies automatically, losing the staff role
// deactivates the account, regaining it reactivates the account.
export async function syncDiscordRankOnLogin(
  email: string,
  discordId: string,
): Promise<LoginSyncResult> {
  try {
    const response = await fetch(FUNCTION_URL, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ action: 'sync_login', email, discord_id: discordId }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      return { ok: false, error: data?.error || `Cererea a esuat (${response.status}).` };
    }
    return { ok: true, rank: data.rank, isActive: data.is_active !== false };
  } catch {
    return { ok: false, error: 'Sincronizarea cu Discord a esuat.' };
  }
}
