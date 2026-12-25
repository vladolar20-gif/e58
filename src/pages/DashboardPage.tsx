import { useState, useEffect } from 'react';
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  Check,
  Clock,
  Gavel,
  Loader as Loader2,
  Megaphone,
  Play,
  ShieldCheck,
  Square,
  TriangleAlert as AlertTriangle,
  UserRound,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import {
  RANK_COLORS,
  RANK_LABELS,
  SANCTION_LABELS,
  SANCTION_COLORS,
  type Announcement,
  type Invoire,
  type Sanction,
  type Shift,
  type Warning,
} from '@/lib/types';
import { formatDateTime, getShiftDuration, timeAgo } from '@/lib/utils';

function Panel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <section className={`surface-panel ${className}`}>{children}</section>;
}

function PanelHeading({ eyebrow, title, icon: Icon }: { eyebrow: string; title: string; icon: typeof Activity }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/[0.06] px-5 py-5 sm:px-6">
      <div>
        <p className="section-kicker">{eyebrow}</p>
        <h2 className="mt-1 font-display text-base font-bold text-white">{title}</h2>
      </div>
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.04] text-zinc-500">
        <Icon className="h-4 w-4" />
      </div>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <p className="py-10 text-center text-sm text-zinc-600">{text}</p>;
}

export function DashboardPage() {
  const { profile, session } = useAuth();
  const [loading, setLoading] = useState(true);
  const [activeShift, setActiveShift] = useState<Shift | null>(null);
  const [recentSanctions, setRecentSanctions] = useState<Sanction[]>([]);
  const [recentWarnings, setRecentWarnings] = useState<Warning[]>([]);
  const [recentAnnouncements, setRecentAnnouncements] = useState<Announcement[]>([]);
  const [pendingInvoiri, setPendingInvoiri] = useState<Invoire[]>([]);
  const [totalShifts, setTotalShifts] = useState(0);
  const [clocking, setClocking] = useState(false);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    const [shiftsRes, sanctionsRes, warningsRes, annRes, invRes] = await Promise.all([
      supabase.from('shifts').select('*').eq('user_id', session?.user.id).order('clock_in', { ascending: false }),
      supabase.from('sanctions').select('*').order('created_at', { ascending: false }).limit(5),
      supabase.from('warnings').select('*').order('created_at', { ascending: false }).limit(5),
      supabase.from('announcements').select('*').order('created_at', { ascending: false }).limit(3),
      supabase.from('invoiri').select('*').eq('status', 'pending').order('created_at', { ascending: false }),
    ]);

    if (shiftsRes.data) {
      setTotalShifts(shiftsRes.data.length);
      setActiveShift(shiftsRes.data.find((shift) => !shift.clock_out) || null);
    }
    setRecentSanctions((sanctionsRes.data as Sanction[]) || []);
    setRecentWarnings((warningsRes.data as Warning[]) || []);
    setRecentAnnouncements((annRes.data as Announcement[]) || []);
    setPendingInvoiri((invRes.data as Invoire[]) || []);
    setLoading(false);
  };

  const handleClockIn = async () => {
    setClocking(true);
    await supabase.from('shifts').insert({ user_id: session?.user.id, clock_in: new Date().toISOString() });
    await loadAll();
    setClocking(false);
  };

  const handleClockOut = async () => {
    if (!activeShift) return;
    setClocking(true);
    await supabase.from('shifts').update({ clock_out: new Date().toISOString() }).eq('id', activeShift.id);
    await loadAll();
    setClocking(false);
  };

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
          <span className="text-xs uppercase tracking-[0.2em] text-zinc-600">Se incarca centrul de control</span>
        </div>
      </div>
    );
  }

  const stats = [
    { label: 'Ture inregistrate', value: totalShifts, detail: 'istoric personal', icon: Clock, tone: 'amber' },
    { label: 'Sanctiuni recente', value: recentSanctions.length, detail: 'ultimele actiuni', icon: Gavel, tone: 'orange' },
    { label: 'Warn-uri active', value: recentWarnings.length, detail: 'monitorizare', icon: AlertTriangle, tone: 'rose' },
    { label: 'Cereri in asteptare', value: pendingInvoiri.length, detail: 'necesita atentie', icon: CalendarDays, tone: 'emerald' },
  ];

  return (
    <div className="space-y-7">
      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
        <section className="hero-panel relative overflow-hidden rounded-[28px] p-6 sm:p-8">
          <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border border-amber-200/10 bg-amber-300/[0.08] blur-2xl" />
          <div className="absolute bottom-0 right-20 h-24 w-24 rounded-full bg-orange-500/10 blur-2xl" />
          <div className="relative">
            <div className="mb-8 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-amber-200/70">
              <span className="h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_12px_rgba(253,224,71,0.9)]" />
              Staff operations / live
            </div>
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-amber-100/70">Bine ai revenit, {profile?.roblox_name || 'membru staff'}.</p>
              <h2 className="mt-2 max-w-xl font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
                Tine comunitatea E58 in miscare.
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-6 text-zinc-300/75">
                Toate actiunile importante, statusul turei si ultimele evenimente sunt centralizate aici.
              </p>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {profile?.rank && (
                <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${RANK_COLORS[profile.rank]}`}>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {RANK_LABELS[profile.rank]}
                </span>
              )}
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/10 px-3 py-1.5 text-xs text-zinc-300">
                <Activity className="h-3.5 w-3.5 text-emerald-300" />
                Portal sincronizat
              </span>
            </div>
          </div>
        </section>

        <Panel className="flex flex-col justify-between overflow-hidden">
          <div className="border-b border-white/[0.06] px-5 py-5 sm:px-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="section-kicker">Pontajul tau</p>
                <h2 className="mt-1 font-display text-base font-bold text-white">Status tura</h2>
              </div>
              <div className={`flex h-10 w-10 items-center justify-center rounded-2xl ${activeShift ? 'bg-emerald-400/10 text-emerald-300' : 'bg-white/[0.05] text-zinc-500'}`}>
                <Clock className="h-5 w-5" />
              </div>
            </div>
          </div>
          <div className="flex flex-1 flex-col justify-center px-5 py-6 sm:px-6">
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${activeShift ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]' : 'bg-zinc-600'}`} />
              <span className={`text-sm font-semibold ${activeShift ? 'text-emerald-300' : 'text-zinc-400'}`}>
                {activeShift ? 'Tura este activa' : 'Nu esti in tura'}
              </span>
            </div>
            <p className="mt-3 text-sm leading-6 text-zinc-500">
              {activeShift
                ? `Inceputa la ${formatDateTime(activeShift.clock_in)}. Durata: ${getShiftDuration(activeShift.clock_in, activeShift.clock_out)}`
                : 'Porneste pontajul cand incepi activitatea pe server.'}
            </p>
          </div>
          <div className="border-t border-white/[0.06] p-5 sm:px-6">
            {activeShift ? (
              <button onClick={handleClockOut} disabled={clocking} className="action-button action-button-danger">
                {clocking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Square className="h-4 w-4" />}
                Opreste tura
              </button>
            ) : (
              <button onClick={handleClockIn} disabled={clocking} className="action-button action-button-primary">
                {clocking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                Porneste tura
              </button>
            )}
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className={`metric-card metric-${stat.tone}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="metric-icon"><Icon className="h-4 w-4" /></div>
                <ArrowUpRight className="h-4 w-4 text-zinc-700" />
              </div>
              <p className="mt-5 font-display text-3xl font-bold tracking-tight text-white">{stat.value}</p>
              <p className="mt-1 text-xs font-semibold text-zinc-400">{stat.label}</p>
              <p className="mt-2 text-[10px] uppercase tracking-[0.14em] text-zinc-600">{stat.detail}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-5">
          <Panel>
            <PanelHeading eyebrow="Moderare" title="Sanctiuni recente" icon={Gavel} />
            <div className="p-5 sm:p-6">
              {recentSanctions.length === 0 ? (
                <EmptyState text="Nu exista sanctiuni inregistrate." />
              ) : (
                <div className="space-y-2">
                  {recentSanctions.map((sanction) => (
                    <div key={sanction.id} className="activity-row">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="activity-avatar bg-orange-400/10 text-orange-300"><Gavel className="h-4 w-4" /></div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-zinc-200">{sanction.roblox_name}</p>
                          <p className="truncate text-xs text-zinc-600">{sanction.reason}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className={`rounded-full border px-2 py-1 text-[10px] font-semibold ${SANCTION_COLORS[sanction.sanction_type]}`}>
                          {SANCTION_LABELS[sanction.sanction_type]}
                        </span>
                        <span className="text-[10px] text-zinc-700">{timeAgo(sanction.created_at)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Panel>

          <Panel>
            <PanelHeading eyebrow="Monitorizare" title="Warn-uri recente" icon={AlertTriangle} />
            <div className="p-5 sm:p-6">
              {recentWarnings.length === 0 ? (
                <EmptyState text="Nu exista warn-uri inregistrate." />
              ) : (
                <div className="space-y-2">
                  {recentWarnings.map((warning) => (
                    <div key={warning.id} className="activity-row">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="activity-avatar bg-rose-400/10 text-rose-300"><AlertTriangle className="h-4 w-4" /></div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-zinc-200">{warning.roblox_name}</p>
                          <p className="truncate text-xs text-zinc-600">{warning.reason}</p>
                        </div>
                      </div>
                      <span className="shrink-0 text-[10px] text-zinc-700">{timeAgo(warning.created_at)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Panel>
        </div>

        <Panel className="h-fit">
          <PanelHeading eyebrow="Comunicare" title="Ultimele anunturi" icon={Megaphone} />
          <div className="p-5 sm:p-6">
            {recentAnnouncements.length === 0 ? (
              <EmptyState text="Nu exista anunturi noi." />
            ) : (
              <div className="space-y-1">
                {recentAnnouncements.map((announcement, index) => (
                  <article key={announcement.id} className={`py-5 ${index > 0 ? 'border-t border-white/[0.06]' : ''}`}>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-sm font-semibold leading-5 text-zinc-200">{announcement.title}</h3>
                      <span className="shrink-0 text-[10px] text-zinc-700">{timeAgo(announcement.created_at)}</span>
                    </div>
                    <p className="mt-2 line-clamp-3 text-sm leading-6 text-zinc-500">{announcement.content}</p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </Panel>
      </div>

      <Panel className="overflow-hidden">
        <div className="grid gap-0 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-400/10 text-amber-300"><UserRound className="h-5 w-5" /></div>
              <div>
                <p className="section-kicker">Profil activ</p>
                <h2 className="mt-1 font-display text-base font-bold text-white">Datele tale in portal</h2>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div><p className="field-label">Grad</p><span className={`mt-2 inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${profile ? RANK_COLORS[profile.rank] : ''}`}>{profile ? RANK_LABELS[profile.rank] : '-'}</span></div>
              <div><p className="field-label">Status</p><span className={`mt-2 inline-flex items-center gap-1.5 text-xs font-semibold ${profile?.is_active ? 'text-emerald-300' : 'text-rose-300'}`}><span className={`h-1.5 w-1.5 rounded-full ${profile?.is_active ? 'bg-emerald-400' : 'bg-rose-400'}`} />{profile?.is_active ? 'Activ' : 'Inactiv'}</span></div>
              <div className="col-span-2 sm:col-span-1"><p className="field-label">Discord sync</p><span className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400"><Check className="h-3.5 w-3.5 text-emerald-400" />Automat</span></div>
            </div>
          </div>
          <div className="flex items-center border-t border-white/[0.06] bg-white/[0.02] p-5 sm:p-6 lg:border-l lg:border-t-0">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300"><Activity className="h-4 w-4" /></div>
              <div>
                <p className="text-sm font-semibold text-zinc-200">Sincronizare activa</p>
                <p className="mt-1 text-xs leading-5 text-zinc-600">Gradul si statusul tau sunt reverificate automat cu serverul Discord.</p>
              </div>
            </div>
          </div>
        </div>
      </Panel>
    </div>
  );
}
