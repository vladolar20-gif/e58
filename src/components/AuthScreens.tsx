import { useState } from 'react';
import { Shield, Mail, Lock, Eye, EyeOff, Loader as Loader2, Gamepad2, MessageCircle, BadgeCheck } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { checkDiscordRole, syncDiscordRankOnLogin } from '@/lib/discordVerify';

const inputClass =
  'w-full bg-zinc-900/80 border border-zinc-800 rounded-xl px-4 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500/60 focus:ring-2 focus:ring-amber-500/20 transition';

function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-500 shadow-lg shadow-amber-500/25 mb-5">
            <Shield className="w-8 h-8 text-zinc-950" />
          </div>
          <h1 className="font-display text-3xl font-bold text-white tracking-wide">
            E58 ROMÂNIA ROLEPLAY
          </h1>
          <p className="text-zinc-500 mt-1 text-sm uppercase tracking-[0.25em]">Portal Staff</p>
        </div>
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 shadow-2xl shadow-black/40 backdrop-blur">
          {children}
        </div>
      </div>
    </div>
  );
}

export function LoginScreen({ onSwitchToRegister }: { onSwitchToRegister: () => void }) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { error } = await signIn(email, password);
    if (error) {
      setError(error);
    } else {
      // Sync the member's Discord rank after sign-in: promotions apply
      // automatically and lost staff roles deactivate the account.
      await syncDiscordRankOnLogin(email, '');
    }
    setLoading(false);
  };

  return (
    <AuthShell>
      <h2 className="font-display text-xl font-bold text-white mb-1">Autentificare</h2>
      <p className="text-zinc-500 text-sm mb-6">Intra in contul tau de staff</p>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/25 rounded-xl px-4 py-3 text-rose-400 text-sm mb-4">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">Email</label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className={`${inputClass} pl-11`}
              placeholder="email@exemplu.com"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">Parola</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600" />
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className={`${inputClass} pl-11 pr-11`}
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-zinc-300 transition"
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-amber-500/20"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Intra in cont'}
        </button>
      </form>

      <div className="mt-5 text-center">
        <p className="text-zinc-500 text-sm">
          Nu ai cont?{' '}
          <button
            onClick={onSwitchToRegister}
            className="text-amber-400 hover:text-amber-300 font-medium transition"
          >
            Inregistreaza-te
          </button>
        </p>
      </div>
    </AuthShell>
  );
}

export function RegisterScreen({ onSwitchToLogin }: { onSwitchToLogin: () => void }) {
  const { signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [robloxName, setRobloxName] = useState('');
  const [robloxId, setRobloxId] = useState('');
  const [discordName, setDiscordName] = useState('');
  const [discordId, setDiscordId] = useState('');
  const [discordQuery, setDiscordQuery] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [discordVerified, setDiscordVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyNote, setVerifyNote] = useState('');

  const handleVerify = async () => {
    setVerifying(true);
    setError('');
    const result = await checkDiscordRole(email, discordQuery);
    if (result.ok) {
      setDiscordVerified(true);
      setVerifyNote(`Grad detectat: ${result.rank}`);
    } else {
      setError(result.error || 'Verificarea a esuat.');
    }
    setVerifying(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Parolele nu coincid.');
      return;
    }
    if (password.length < 6) {
      setError('Parola trebuie sa aiba cel putin 6 caractere.');
      return;
    }
    if (!robloxName.trim() || !robloxId.trim() || !discordName.trim() || !discordId.trim()) {
      setError('Toate campurile Roblox si Discord sunt obligatorii. La Discord poti folosi aceleasi date ca la verificare.');
      return;
    }

    setLoading(true);
    const latestRoleCheck = await checkDiscordRole(email.trim(), discordQuery.trim());
    if (!latestRoleCheck.ok) {
      setError(latestRoleCheck.error || 'Gradul Discord nu a mai putut fi verificat.');
      setLoading(false);
      setDiscordVerified(false);
      return;
    }

    const { error } = await signUp(email.trim().toLowerCase(), password, {
      roblox_name: robloxName.trim(),
      roblox_id: robloxId.trim(),
      discord_name: discordName.trim(),
      discord_id: discordId.trim(),
    });
    if (error) {
      setError(error);
    } else {
      setSuccess(true);
    }
    setLoading(false);
  };

  if (!discordVerified) {
    return (
      <AuthShell>
        <div className="inline-flex items-center gap-2 mb-1">
          <BadgeCheck className="w-5 h-5 text-amber-400" />
          <h2 className="font-display text-xl font-bold text-white">Pas 1: Verificare Discord</h2>
        </div>
        <p className="text-zinc-500 text-sm mb-6">
          Contul se poate crea doar daca ai grad de staff pe serverul de Discord E58 ROMANIA
          ROLEPLAY. Introdu ID-ul sau username-ul tau de Discord si emailul dorit — botul
          citeste automat gradul tau de pe server si iti da acces la inregistrare.
        </p>

        {error && (
          <div className="bg-rose-500/10 border border-rose-500/25 rounded-xl px-4 py-3 text-rose-400 text-sm mb-4">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">ID sau username Discord</label>
            <input
              type="text"
              value={discordQuery}
              onChange={(e) => setDiscordQuery(e.target.value)}
              className={inputClass}
              placeholder="ex: 123456789012345678 sau username"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Email pentru cont</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              placeholder="email@exemplu.com"
            />
          </div>
          <button
            type="button"
            onClick={handleVerify}
            disabled={verifying || !email || !discordQuery.trim()}
            className="w-full bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-amber-500/20"
          >
            {verifying ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Verifica gradul pe Discord'}
          </button>
        </div>

        <div className="mt-5 text-center">
          <p className="text-zinc-500 text-sm">
            Ai deja cont?{' '}
            <button
              onClick={onSwitchToLogin}
              className="text-amber-400 hover:text-amber-300 font-medium transition"
            >
              Autentificare
            </button>
          </p>
        </div>
      </AuthShell>
    );
  }

  if (success) {
    return (
      <AuthShell>
        <div className="text-center py-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 mb-4">
            <Shield className="w-8 h-8 text-emerald-400" />
          </div>
          <h2 className="font-display text-2xl font-bold text-white mb-2">Cont creat!</h2>
          <p className="text-zinc-500 mb-6 text-sm leading-relaxed">
            Contul a fost creat cu succes cu gradul detectat de pe Discord. Informatiile tale
            Roblox si Discord au fost salvate. Poti sa te autentifici acum.
          </p>
          <button
            onClick={onSwitchToLogin}
            className="w-full bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold py-2.5 rounded-xl transition-colors shadow-lg shadow-amber-500/20"
          >
            Mergi la autentificare
          </button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <h2 className="font-display text-xl font-bold text-white mb-1">Pas 2: Detaliile contului</h2>
      <p className="text-zinc-500 text-sm mb-2">Creeaza contul tau de staff</p>
      {verifyNote && (
        <p className="text-emerald-400 text-xs mb-4 flex items-center gap-1.5">
          <BadgeCheck className="w-3.5 h-3.5" /> {verifyNote}
        </p>
      )}

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/25 rounded-xl px-4 py-3 text-rose-400 text-sm mb-4">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">Email</label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className={`${inputClass} pl-11`}
              placeholder="email@exemplu.com"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Parola</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className={`${inputClass} pr-11`}
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-zinc-300 transition"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Confirma parola</label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className={inputClass}
              placeholder="••••••••"
            />
          </div>
        </div>

        <div className="pt-2">
          <div className="flex items-center gap-2 mb-3">
            <Gamepad2 className="w-4 h-4 text-emerald-400" />
            <span className="text-sm font-semibold text-zinc-300">Informatii Roblox</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={robloxName}
              onChange={(e) => setRobloxName(e.target.value)}
              required
              className={inputClass}
              placeholder="Username Roblox"
            />
            <input
              type="text"
              value={robloxId}
              onChange={(e) => setRobloxId(e.target.value)}
              required
              className={inputClass}
              placeholder="ID Roblox"
            />
          </div>
        </div>

        <div className="pt-2">
          <div className="flex items-center gap-2 mb-3">
            <MessageCircle className="w-4 h-4 text-sky-400" />
            <span className="text-sm font-semibold text-zinc-300">Informatii Discord</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={discordName}
              onChange={(e) => setDiscordName(e.target.value)}
              required
              className={inputClass}
              placeholder="Username Discord"
            />
            <input
              type="text"
              value={discordId}
              onChange={(e) => setDiscordId(e.target.value)}
              required
              className={inputClass}
              placeholder="ID Discord"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-amber-500/20"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Creeaza cont'}
        </button>
      </form>

      <div className="mt-5 text-center">
        <p className="text-zinc-500 text-sm">
          Ai deja cont?{' '}
          <button
            onClick={onSwitchToLogin}
            className="text-amber-400 hover:text-amber-300 font-medium transition"
          >
            Autentificare
          </button>
        </p>
      </div>
    </AuthShell>
  );
}
