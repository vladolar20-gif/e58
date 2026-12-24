import { useState, useEffect } from 'react';
import {
  Clock, Gavel, TriangleAlert as AlertTriangle, Megaphone, CalendarOff,
  Loader as Loader2, Play, Square, TrendingUp,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import {
  RANK_COLORS,
  RANK_LABELS,
  SANCTION_LABELS,
  SANCTION_COLORS,
  type Sanction,
  type Warning,
  type Announcement,
  type Invoire,
  type Shift,
} from '@/lib/types';
import { formatDateTime, timeAgo, getShiftDuration } from '@/lib/utils';

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-zinc-900/60 border border-zinc-800 rounded-2xl ${className}`}>
      {children}
    </div>
  );
}

function CardHeader({ icon: Icon, iconColor, title }: { icon: typeof Gavel; iconColor: string; title: string }) {
  return (
    <div className="px-5 py-4 border-b border-zinc-800/80 flex items-center gap-2.5">
      <Icon className={`w-5 h-5 ${iconColor}`} />
      <h3 className="font-display text-white font-semibold text-sm uppercase tracking-wider">{title}</h3>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <p className="text-zinc-600 text-sm py-8 text-center">{text}</p>;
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
      const active = shiftsRes.data.find((s) => !s.clock_out);
      setActiveShift(active || null);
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
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  const stats = [
    { label: 'Ture Totale', value: totalShifts, icon: Clock, iconBg: 'bg-amber-500/10 text-amber-400' },
    { label: 'Sanctiuni Recente', value: recentSanctions.length, icon: Gavel, iconBg: 'bg-orange-500/10 text-orange-400' },
    { label: 'Warn-uri Recente', value: recentWarnings.length, icon: AlertTriangle, iconBg: 'bg-yellow-500/10 text-yellow-400' },
    { label: 'Cereri Invoire', value: pendingInvoiri.length, icon: CalendarOff, iconBg: 'bg-emerald-500/10 text-emerald-400' },
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-amber-500 mb-1">Portal Staff</p>
          <h2 className="font-display text-2xl font-bold text-white">
            Bun venit, {profile?.roblox_name || 'membru staff'}!
          </h2>
        </div>
        {profile?.rank && (
          <span className={`self-start sm:self-auto text-xs px-3 py-1 rounded-full border ${RANK_COLORS[profile.rank]}`}>
            {RANK_LABELS[profile.rank]}
          </span>
        )}
      </div>

      {/* Clock-in */}
      <Card className="overflow-hidden">
        <div className="relative p-6 bg-gradient-to-r from-amber-500/[0.06] to-transparent">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center border ${
                  activeShift
                    ? 'bg-emerald-500/10 border-emerald-500/30'
                    : 'bg-zinc-800/50 border-zinc-700/50'
                }`}
              >
                <Clock className={`w-7 h-7 ${activeShift ? 'text-emerald-400' : 'text-zinc-500'}`} />
              </div>
              <div>
                <h3 className="font-display text-white font-semibold text-lg">
                  {activeShift ? 'Esti in tura' : 'Nu esti in tura'}
                </h3>
                <p className="text-zinc-500 text-sm mt-0.5">
                  {activeShift
                    ? `Inceput la ${formatDateTime(activeShift.clock_in)} · ${getShiftDuration(activeShift.clock_in, activeShift.clock_out)}`
                    : 'Apasa clock-in pentru a incepe o tura'}
                </p>
              </div>
            </div>
            {activeShift ? (
              <button
                onClick={handleClockOut}
                disabled={clocking}
                className="bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 px-6 py-3 rounded-xl font-semibold transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {clocking ? <Loader2 className="w-5 h-5 animate-spin" /> : <Square className="w-5 h-5" />}
                Clock-out
              </button>
            ) : (
              <button
                onClick={handleClockIn}
                disabled={clocking}
                className="bg-amber-500 hover:bg-amber-400 text-zinc-950 px-6 py-3 rounded-xl font-semibold transition-colors flex items-center gap-2 disabled:opacity-50 shadow-lg shadow-amber-500/20"
              >
                {clocking ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
                Clock-in
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="p-5 hover:border-zinc-700 transition-colors">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${stat.iconBg}`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="font-display text-3xl font-bold text-white">{stat.value}</p>
              <p className="text-zinc-500 text-sm mt-1">{stat.label}</p>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sanctions */}
        <Card>
          <CardHeader icon={Gavel} iconColor="text-orange-400" title="Sanctiuni Recente" />
          <div className="p-5">
            {recentSanctions.length === 0 ? (
              <EmptyState text="Nu exista sanctiuni inregistrate" />
            ) : (
              <div className="space-y-2">
                {recentSanctions.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 py-2.5 border-b border-zinc-800/60 last:border-0"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-white text-sm font-medium truncate">{s.roblox_name}</p>
                      <p className="text-zinc-500 text-xs truncate">{s.reason}</p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full border whitespace-nowrap ${SANCTION_COLORS[s.sanction_type]}`}>
                      {SANCTION_LABELS[s.sanction_type]}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Warnings */}
        <Card>
          <CardHeader icon={AlertTriangle} iconColor="text-yellow-400" title="Warn-uri Recente" />
          <div className="p-5">
            {recentWarnings.length === 0 ? (
              <EmptyState text="Nu exista warn-uri inregistrate" />
            ) : (
              <div className="space-y-2">
                {recentWarnings.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between gap-3 py-2.5 border-b border-zinc-800/60 last:border-0"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-white text-sm font-medium truncate">{w.roblox_name}</p>
                      <p className="text-zinc-500 text-xs truncate">{w.reason}</p>
                    </div>
                    <span className="text-xs text-zinc-600 whitespace-nowrap">{timeAgo(w.created_at)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Announcements */}
      <Card>
        <CardHeader icon={Megaphone} iconColor="text-amber-400" title="Anunturi Recente" />
        <div className="p-5">
          {recentAnnouncements.length === 0 ? (
            <EmptyState text="Nu exista anunturi" />
          ) : (
            <div className="space-y-3">
              {recentAnnouncements.map((a) => (
                <div key={a.id} className="py-2 border-b border-zinc-800/60 last:border-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className="text-white text-sm font-medium">{a.title}</p>
                    <span className="text-xs text-zinc-600 whitespace-nowrap">{timeAgo(a.created_at)}</span>
                  </div>
                  <p className="text-zinc-400 text-sm line-clamp-2">{a.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Profile */}
      {profile && (
        <Card className="p-5">
          <div className="flex items-center gap-2.5 mb-4">
            <TrendingUp className="w-5 h-5 text-amber-400" />
            <h3 className="font-display text-white font-semibold text-sm uppercase tracking-wider">Contul tau</h3>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-zinc-600 text-xs mb-1.5">Grad</p>
              <span className={`inline-block text-sm px-3 py-1 rounded-full border ${RANK_COLORS[profile.rank]}`}>
                {RANK_LABELS[profile.rank]}
              </span>
            </div>
            <div>
              <p className="text-zinc-600 text-xs mb-1.5">Status</p>
              <span
                className={`inline-block text-sm px-3 py-1 rounded-full border ${
                  profile.is_active
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                }`}
              >
                {profile.is_active ? 'Activ' : 'Inactiv'}
              </span>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
