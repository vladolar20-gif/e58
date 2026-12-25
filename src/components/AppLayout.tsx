import { useState, type ReactNode } from 'react';
import {
  Activity,
  Bell,
  BookOpen,
  CalendarOff,
  ChevronDown,
  Clock,
  Gavel,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Megaphone,
  ScrollText,
  Search,
  Settings,
  Shield,
  Scale,
  TriangleAlert as AlertTriangle,
  User,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useAuth, hasRank, canViewLogs, canManageAccounts } from '@/lib/auth';
import { RANK_LABELS, RANK_COLORS, type StaffProfile, type StaffRank } from '@/lib/types';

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

type NavSection = 'operational' | 'management' | 'personal';

interface NavItem {
  key: Page;
  label: string;
  icon: typeof LayoutDashboard;
  section: NavSection;
  minRank?: StaffRank;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Panou general', icon: LayoutDashboard, section: 'operational' },
  { key: 'shifts', label: 'Ture & pontaj', icon: Clock, section: 'operational' },
  { key: 'sanctions', label: 'Sanctiuni', icon: Gavel, section: 'operational' },
  { key: 'warnings', label: 'Warn-uri', icon: AlertTriangle, section: 'operational' },
  { key: 'members', label: 'Membri staff', icon: Users, section: 'management' },
  { key: 'announcements', label: 'Anunturi', icon: Megaphone, section: 'management' },
  { key: 'invoiri', label: 'Cereri invoire', icon: CalendarOff, section: 'management' },
  { key: 'regulations', label: 'Regulament', icon: BookOpen, section: 'management' },
  { key: 'guidelines', label: 'Ghid sanctiuni', icon: Scale, section: 'management' },
  { key: 'logs', label: 'Jurnal activitate', icon: ScrollText, section: 'management', minRank: 'supervisor' },
  { key: 'staff_sanctions', label: 'Sanctiuni staff', icon: UserCog, section: 'management', minRank: 'supervisor' },
  { key: 'settings', label: 'Permisiuni', icon: Settings, section: 'management', minRank: 'manager_staff' },
  { key: 'accounts', label: 'Conturi', icon: KeyRound, section: 'management', minRank: 'admin_commission' },
  { key: 'account', label: 'Setari cont', icon: User, section: 'personal' },
];

const SECTION_LABELS: Record<NavSection, string> = {
  operational: 'Activitate',
  management: 'Administrare',
  personal: 'Personal',
};

const PAGE_META: Record<Page, { eyebrow: string; title: string }> = {
  dashboard: { eyebrow: 'E58 / Control room', title: 'Panou general' },
  shifts: { eyebrow: 'Activitate staff', title: 'Ture & pontaj' },
  sanctions: { eyebrow: 'Moderare comunitate', title: 'Sanctiuni' },
  warnings: { eyebrow: 'Moderare comunitate', title: 'Warn-uri' },
  regulations: { eyebrow: 'Resurse interne', title: 'Regulament' },
  logs: { eyebrow: 'Audit & transparenta', title: 'Jurnal activitate' },
  members: { eyebrow: 'Administrare staff', title: 'Membri staff' },
  announcements: { eyebrow: 'Comunicare interna', title: 'Anunturi' },
  invoiri: { eyebrow: 'Administrare staff', title: 'Cereri invoire' },
  staff_sanctions: { eyebrow: 'Administrare staff', title: 'Sanctiuni staff' },
  settings: { eyebrow: 'Configurare portal', title: 'Permisiuni' },
  account: { eyebrow: 'Profil personal', title: 'Setari cont' },
  guidelines: { eyebrow: 'Resurse interne', title: 'Ghid sanctiuni' },
  accounts: { eyebrow: 'Administrare staff', title: 'Gestionare conturi' },
};

function rankMatches(profile: StaffProfile | null, item: NavItem): boolean {
  if (!profile) return false;
  if (item.key === 'logs' || item.key === 'staff_sanctions') return canViewLogs(profile);
  if (item.key === 'accounts') return canManageAccounts(profile);
  return item.minRank ? hasRank(profile, item.minRank) : true;
}

function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400 text-zinc-950 shadow-[0_0_28px_rgba(251,191,36,0.2)]">
        <Shield className="h-5 w-5" strokeWidth={2.5} />
        <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-zinc-950 bg-emerald-400" />
      </div>
      <div>
        <p className="font-display text-sm font-bold tracking-[0.16em] text-white">E58 / RP</p>
        <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-amber-400/80">Staff command</p>
      </div>
    </div>
  );
}

function ProfileBadge({ profile, compact = false }: { profile: StaffProfile | null; compact?: boolean }) {
  const initial = (profile?.roblox_name || 'S')[0]?.toUpperCase();
  return (
    <div className={`flex items-center gap-3 ${compact ? '' : 'rounded-2xl border border-white/[0.06] bg-white/[0.035] p-3'}`}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 font-display text-sm font-bold text-zinc-950">
        {initial}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-white">{profile?.roblox_name || 'Fara nume'}</p>
        {profile?.rank && (
          <span className={`mt-1 inline-flex max-w-full truncate rounded-full border px-2 py-0.5 text-[10px] font-medium ${RANK_COLORS[profile.rank]}`}>
            {RANK_LABELS[profile.rank]}
          </span>
        )}
      </div>
      {!compact && <ChevronDown className="ml-auto h-4 w-4 shrink-0 text-zinc-600" />}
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
  const pageMeta = PAGE_META[currentPage];

  const navigate = (page: Page) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-[#0b0b0d]">
      <div className="border-b border-white/[0.06] p-5 lg:p-6">
        <BrandMark />
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 lg:px-4">
        {(['operational', 'management', 'personal'] as NavSection[]).map((section) => {
          const items = visibleItems.filter((item) => item.section === section);
          if (!items.length) return null;
          return (
            <div key={section} className="mb-6 last:mb-0">
              <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.22em] text-zinc-600">
                {SECTION_LABELS[section]}
              </p>
              <div className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = currentPage === item.key;
                  return (
                    <button
                      key={item.key}
                      onClick={() => navigate(item.key)}
                      aria-current={active ? 'page' : undefined}
                      className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all duration-200 ${
                        active
                          ? 'bg-amber-400 text-zinc-950 shadow-[0_8px_24px_rgba(251,191,36,0.12)]'
                          : 'text-zinc-500 hover:bg-white/[0.045] hover:text-zinc-100'
                      }`}
                    >
                      <span className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${active ? 'bg-zinc-950/10' : 'bg-white/[0.03] group-hover:bg-amber-400/10'}`}>
                        <Icon className={`h-4 w-4 ${active ? 'text-zinc-950' : 'text-zinc-600 group-hover:text-amber-400'}`} />
                      </span>
                      <span className="truncate">{item.label}</span>
                      {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-zinc-950" />}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-white/[0.06] p-4">
        <div className="rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.05] p-3">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
            <span className="text-xs font-semibold text-emerald-300">Sistem operational</span>
          </div>
          <p className="mt-1.5 pl-4 text-[10px] text-zinc-600">Sincronizare Discord activa</p>
        </div>
        <ProfileBadge profile={profile} />
        <button
          onClick={() => signOut()}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-600 transition hover:bg-rose-400/[0.08] hover:text-rose-300"
        >
          <LogOut className="h-4 w-4" />
          Deconectare
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#070708] text-zinc-100">
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-amber-400/[0.045] blur-3xl" />
        <div className="absolute -bottom-48 right-0 h-[32rem] w-[32rem] rounded-full bg-orange-500/[0.03] blur-3xl" />
      </div>

      <aside className="fixed bottom-0 left-0 top-0 z-40 hidden w-[272px] border-r border-white/[0.06] lg:block">
        {sidebar}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-label="Inchide meniul"
          />
          <aside className="absolute bottom-0 left-0 top-0 w-[min(86vw,320px)] border-r border-white/[0.08] shadow-2xl shadow-black/70">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute -right-12 top-4 rounded-xl border border-white/[0.08] bg-zinc-900 p-2 text-zinc-400 transition hover:text-white"
              aria-label="Inchide meniul"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="relative z-10 min-h-screen lg:pl-[272px]">
        <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#070708]/85 backdrop-blur-xl">
          <div className="flex h-[76px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
            <div className="flex min-w-0 items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5 text-zinc-400 transition hover:border-amber-400/30 hover:text-amber-300 lg:hidden"
                aria-label="Deschide meniul"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="hidden h-8 w-px bg-white/[0.08] sm:block" />
              <div className="min-w-0">
                <p className="truncate text-[10px] font-bold uppercase tracking-[0.22em] text-amber-400/70">{pageMeta.eyebrow}</p>
                <h1 className="truncate font-display text-lg font-bold text-white sm:text-xl">{pageMeta.title}</h1>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <button className="hidden rounded-xl border border-white/[0.08] bg-white/[0.025] p-2.5 text-zinc-500 transition hover:border-amber-400/25 hover:text-amber-300 sm:block" aria-label="Cauta">
                <Search className="h-4 w-4" />
              </button>
              <button className="relative rounded-xl border border-white/[0.08] bg-white/[0.025] p-2.5 text-zinc-500 transition hover:border-amber-400/25 hover:text-amber-300" aria-label="Notificari">
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-amber-400" />
              </button>
              <div className="hidden h-8 w-px bg-white/[0.08] sm:block" />
              <div className="hidden items-center gap-2.5 md:flex">
                <ProfileBadge profile={profile} compact />
              </div>
              <div className="md:hidden">
                <ProfileBadge profile={profile} compact />
              </div>
            </div>
          </div>
        </header>

        <main className="min-h-[calc(100vh-76px)] px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  );
}

export type { Page };
