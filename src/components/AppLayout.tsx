import { useState, type ReactNode } from 'react';
import {
  LayoutDashboard, Clock, Gavel, TriangleAlert as AlertTriangle, BookOpen, ScrollText, Users,
  Megaphone, CalendarOff, UserCog, Settings, User, Shield, LogOut, Scale, KeyRound, Menu, X,
} from 'lucide-react';
import { useAuth, hasRank, canViewLogs, canManageAccounts } from '@/lib/auth';
import {
  RANK_LABELS,
  RANK_COLORS,
  type StaffProfile,
  type StaffRank,
} from '@/lib/types';

type Page =
  | 'dashboard'
  | 'shifts'
  | 'sanctions'
  | 'warnings'
  | 'regulations'
  | 'logs'
  | 'members'
  | 'announcements'
  | 'invoiri'
  | 'staff_sanctions'
  | 'settings'
  | 'account'
  | 'guidelines'
  | 'accounts';

interface NavItem {
  key: Page;
  label: string;
  icon: typeof LayoutDashboard;
  minRank?: StaffRank;
  managerOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'shifts', label: 'Ture', icon: Clock },
  { key: 'sanctions', label: 'Sanctiuni', icon: Gavel },
  { key: 'warnings', label: 'Warn-uri', icon: AlertTriangle },
  { key: 'regulations', label: 'Regulament', icon: BookOpen },
  { key: 'guidelines', label: 'Ghid Sanctiuni', icon: Scale },
  { key: 'logs', label: 'Jurnal', icon: ScrollText, minRank: 'supervisor' },
  { key: 'members', label: 'Membri Staff', icon: Users },
  { key: 'announcements', label: 'Anunturi', icon: Megaphone },
  { key: 'invoiri', label: 'Cereri Invoire', icon: CalendarOff },
  { key: 'staff_sanctions', label: 'Sanctiuni Staff', icon: UserCog, minRank: 'supervisor' },
  { key: 'settings', label: 'Setari Permisiuni', icon: Settings, minRank: 'manager_staff' },
  { key: 'accounts', label: 'Gestionare Conturi', icon: KeyRound, minRank: 'high_staff_council' },
  { key: 'account', label: 'Setari Cont', icon: User },
];

function rankMatches(profile: StaffProfile | null, item: NavItem): boolean {
  if (!profile) return false;
  if (item.key === 'logs') return canViewLogs(profile);
  if (item.key === 'accounts') return canManageAccounts(profile);
  if (item.managerOnly) return hasRank(profile, 'manager_staff');
  if (item.minRank) {
    return hasRank(profile, item.minRank);
  }
  return true;
}

function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center shadow-lg shadow-amber-500/25">
        <Shield className="w-5 h-5 text-zinc-950" />
      </div>
      <div>
        <h1 className="font-display text-sm font-bold text-white leading-tight tracking-wide">
          E58 ROMÂNIA
        </h1>
        <p className="text-[11px] uppercase tracking-[0.2em] text-amber-500/90">Portal Staff</p>
      </div>
    </div>
  );
}

export function AppLayout({
  currentPage,
  onNavigate,
  children,
}: {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  children: ReactNode;
}) {
  const { profile, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const visibleItems = NAV_ITEMS.filter((item) => rankMatches(profile, item));

  const navigate = (page: Page) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  const sidebar = (
    <div className="flex flex-col h-full bg-zinc-950 border-r border-zinc-800/80">
      <div className="p-5 border-b border-zinc-800/80">
        <BrandMark />
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active = currentPage === item.key;
          return (
            <button
              key={item.key}
              onClick={() => navigate(item.key)}
              className={`group relative w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-amber-500/10 text-amber-400'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900'
              }`}
            >
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-0.5 rounded-full bg-amber-500" />
              )}
              <Icon className={`w-[18px] h-[18px] flex-shrink-0 transition-transform group-hover:scale-110 ${active ? 'text-amber-400' : 'text-zinc-500'}`} />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-zinc-800/80">
        <div className="flex items-center gap-3 px-2 py-2 mb-1.5">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-zinc-950 font-display font-bold text-sm">
            {(profile?.roblox_name || '?')[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-white font-medium truncate">
              {profile?.roblox_name || 'Fara nume'}
            </p>
            {profile?.rank && (
              <span className={`inline-block mt-0.5 text-[11px] px-2 py-0.5 rounded-full border ${RANK_COLORS[profile.rank]}`}>
                {RANK_LABELS[profile.rank]}
              </span>
            )}
          </div>
        </div>
        <button
          onClick={() => signOut()}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
        >
          <LogOut className="w-[18px] h-[18px]" />
          Deconectare
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex">
      {/* Desktop sidebar */}
      <aside className="w-64 hidden lg:flex fixed top-0 bottom-0 left-0 z-40">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute left-0 top-0 bottom-0 w-72 shadow-2xl shadow-black/50">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute -right-11 top-4 p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition"
              aria-label="Inchide meniul"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Mobile top bar */}
        <header className="lg:hidden sticky top-0 z-40 bg-zinc-950/95 backdrop-blur border-b border-zinc-800/80 px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 -ml-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition"
            aria-label="Deschide meniul"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-display text-sm font-bold tracking-wide text-white">E58 ROMÂNIA</span>
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-zinc-950 font-display font-bold text-sm">
            {(profile?.roblox_name || '?')[0]?.toUpperCase()}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
}

export type { Page };
