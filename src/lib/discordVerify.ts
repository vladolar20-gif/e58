const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/discord-verify`;

export interface VerifyResult {
  ok: boolean;
  error?: string;
  discordUsername?: string;
}

export async function verifyDiscordCode(email: string, code: string): Promise<VerifyResult> {
  try {
    const response = await fetch(FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({ action: 'check_code', email, code }),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      return { ok: false, error: data?.error || `Cererea a esuat (${response.status}).` };
    }

    const data = await response.json();
    if (!data?.success) {
      return { ok: false, error: 'Raspuns neasteptat de la server. Incearca din nou.' };
    }

    return { ok: true, discordUsername: data.discord_username || 'staff' };
  } catch {
    return { ok: false, error: 'Nu am putut contacta serverul de verificare. Incearca din nou.' };
  }
}
