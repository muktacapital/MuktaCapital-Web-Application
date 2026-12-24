import { ChevronDown, LogOut, Menu, Power, PowerOff, Search, SearchX, TrendingUp, User, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../store/useAuth';
import toast from 'react-hot-toast';
import { getPaperTradingStatus, setPaperTradingEnabled } from '../../features/Trader/api/PaperTrading';
import type { MenuSection } from './menuConfig';
import SupportSessionBanner from './SupportSessionBanner';
import ThemeToggle from './ThemeToggle';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
  }`;

interface MenuGroupProps {
  section: MenuSection;
  onNavigate?: () => void;
  /** Search chal rahi ho to group hamesha khula dikhe (match chhupe nahi) */
  forceOpen?: boolean;
}

function MenuGroup({ section, onNavigate, forceOpen = false }: MenuGroupProps) {
  const { pathname } = useLocation();
  const containsActivePage = section.items.some((item) => pathname.startsWith(item.to));
  const isCollapsible = Boolean(section.title);
  const [open, setOpen] = useState(section.defaultOpen ?? containsActivePage);

  const isOpen = open || forceOpen;
  const showItems = !isCollapsible || isOpen;

  return (
    <div>
      {section.title && (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={isOpen}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          {section.title}
          <ChevronDown
            className={`size-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
      )}

      {showItems && (
        <div className={`space-y-1 ${section.title ? 'mt-1' : ''}`}>
          {section.items.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={onNavigate} className={linkClass}>
              <Icon className="size-5 shrink-0" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}

interface SidebarContentProps {
  panelName: string;
  sections: readonly MenuSection[];
  onNavigate?: () => void;
  onClose?: () => void;
}

function SidebarContent({ panelName, sections, onNavigate, onClose }: SidebarContentProps) {
  const { user, logout, supportSession } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const term = query.trim().toLowerCase();

  // Search: module ke naam se match. Section ka title match ho to us section ke saare modules dikhte hain.
  const visibleSections = useMemo(() => {
    if (!term) return sections;

    return sections
      .map((section) => {
        const titleMatches = section.title?.toLowerCase().includes(term) ?? false;
        const items = titleMatches
          ? section.items
          : section.items.filter((item) => item.label.toLowerCase().includes(term));
        return { ...section, items };
      })
      .filter((section) => section.items.length > 0);
  }, [sections, term]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const clearSearch = () => setQuery('');

  // Enter: pehle match par chale jao. Esc: search saaf.
  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      clearSearch();
      return;
    }

    if (event.key === 'Enter') {
      const first = visibleSections[0]?.items[0];
      if (first) {
        navigate(first.to);
        clearSearch();
        onNavigate?.();
      }
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <TrendingUp className="size-5" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">MuktaCapital</p>
            {/* Support session mein business ka naam, warna panel ka naam */}
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {supportSession ? supportSession.business.name : panelName}
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="size-5" />
          </button>
        )}
      </div>

      {/* Module search */}
      <div className="shrink-0 px-3 pt-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search modules"
            aria-label="Search modules"
            autoComplete="off"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/30"
          />
          {query && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>

      <nav aria-label={`${panelName} navigation`} className="flex-1 space-y-3 overflow-y-auto p-3">
        {visibleSections.map((section, index) => (
          <MenuGroup
            key={section.title ?? `main-${index}`}
            section={section}
            onNavigate={onNavigate}
            forceOpen={Boolean(term)}
          />
        ))}

        {term && visibleSections.length === 0 && (
          <div className="flex flex-col items-center gap-2 px-3 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            <SearchX className="size-6" aria-hidden="true" />
            <p>No modules match “{query.trim()}”.</p>
          </div>
        )}
      </nav>

      <div className="shrink-0 border-t border-slate-200 p-3 dark:border-slate-800">
        <div className="mb-2 flex items-center gap-2 px-1 text-sm text-slate-700 dark:text-slate-300">
          <User className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{user?.fullName}</span>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <LogOut className="size-5 shrink-0" aria-hidden="true" />
          Logout
        </button>
      </div>
    </div>
  );
}

function PaperTradingHeaderToggle({ enabled, loading, busy, onToggle }: {
  enabled: boolean;
  loading: boolean;
  busy: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center gap-2" title="Virtual orders only; no live broker orders are sent">
      <span className="hidden text-xs font-semibold text-slate-500 sm:inline dark:text-slate-400">Paper</span>
      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${enabled ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{enabled ? 'ON' : 'OFF'}</span>
      <button type="button" role="switch" aria-label="Paper trading" aria-checked={enabled} disabled={loading || busy} onClick={onToggle}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 dark:focus-visible:ring-offset-slate-900 ${enabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'}`}>
        <span className={`inline-block size-4 rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'}`} />
      </button>
      {enabled ? <Power className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" /> : <PowerOff className="size-4 text-slate-400" aria-hidden="true" />}
    </div>
  );
}
interface AppShellProps {
  panelName: string;
  sections: readonly MenuSection[];
}

/** Left sidebar + top bar + content area. Admin/Trader/Viewer/SuperAdmin layouts isi ko alag menu ke saath use karte hain. */
export default function AppShell({ panelName, sections }: AppShellProps) {
  const { user, supportSession } = useAuth();
  const isTrader = user?.role?.toLowerCase() === 'trader';
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paperEnabled, setPaperEnabled] = useState(false);
  const [paperLoading, setPaperLoading] = useState(isTrader);
  const [paperBusy, setPaperBusy] = useState(false);

  useEffect(() => {
    if (!isTrader) return;
    let active = true;
    getPaperTradingStatus()
      .then((status) => { if (active) setPaperEnabled(status.isEnabled); })
      .catch(() => { if (active) toast.error('Paper trading status load nahi hua.'); })
      .finally(() => { if (active) setPaperLoading(false); });
    return () => { active = false; };
  }, [isTrader]);

  const togglePaper = async () => {
    if (paperLoading || paperBusy) return;
    setPaperBusy(true);
    try {
      const status = await setPaperTradingEnabled(!paperEnabled);
      setPaperEnabled(status.isEnabled);
      window.dispatchEvent(new Event('paper-trading-mode-changed'));
      toast.success(status.isEnabled ? 'Paper trading enabled.' : 'Paper trading stopped. Open positions remain open.');
    } catch {
      // The shared Axios client already displays the API error.
    } finally {
      setPaperBusy(false);
    }
  };

  // Mobile menu Esc dabane par band ho
  useEffect(() => {
    if (!mobileOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
        <SidebarContent panelName={panelName} sections={sections} />
      </aside>

      {/* Mobile sidebar (hamburger se khulta hai) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="absolute inset-y-0 left-0 w-64 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <SidebarContent
              panelName={panelName}
              sections={sections}
              onNavigate={() => setMobileOpen(false)}
              onClose={() => setMobileOpen(false)}
            />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Banner (support session mein) aur top bar, dono saath sticky */}
        <div className="sticky top-0 z-30">
          {supportSession && <SupportSessionBanner />}

          <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="size-5" />
            </button>

            <p className="hidden text-sm font-medium text-slate-500 lg:block dark:text-slate-400">
              {panelName}
            </p>

            <div className="ml-auto flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              {isTrader && <PaperTradingHeaderToggle enabled={paperEnabled} loading={paperLoading} busy={paperBusy} onToggle={() => void togglePaper()} />}
              <ThemeToggle />
              <span className="hidden sm:inline">{user?.fullName}</span>
              <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                {user?.role}
              </span>
            </div>
          </header>
        </div>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}