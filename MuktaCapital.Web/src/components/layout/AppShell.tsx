import { ChevronDown, LogOut, Menu, TrendingUp, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../store/useAuth';
import type { MenuSection } from './menuConfig';
import SupportSessionBanner from './SupportSessionBanner';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
  }`;

interface MenuGroupProps {
  section: MenuSection;
  onNavigate?: () => void;
}

function MenuGroup({ section, onNavigate }: MenuGroupProps) {
  const { pathname } = useLocation();
  const containsActivePage = section.items.some((item) => pathname.startsWith(item.to));
  const isCollapsible = Boolean(section.title);
  const [open, setOpen] = useState(section.defaultOpen ?? containsActivePage);
  const showItems = !isCollapsible || open;

  return (
    <div>
      {section.title && (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          {section.title}
          <ChevronDown
            className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`}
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
  // ⭐ UPDATED: Context se naye fields bhi lo
  const { user, logout, isSupportSession, originalRole } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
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
            <p className="text-xs text-slate-500 dark:text-slate-400">{panelName}</p>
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

      <nav aria-label={`${panelName} navigation`} className="flex-1 space-y-3 overflow-y-auto p-3">
        {sections.map((section, index) => (
          <MenuGroup
            key={section.title ?? `main-${index}`}
            section={section}
            onNavigate={onNavigate}
          />
        ))}
      </nav>

      <div className="shrink-0 border-t border-slate-200 p-3 dark:border-slate-800">
        <div className="mb-2 flex items-center gap-2 px-1 text-sm text-slate-700 dark:text-slate-300">
          <User className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{user?.fullName}</span>
        </div>

        {/* ⭐ ADDED: Support Mode Indicator in Footer */}
        {isSupportSession && originalRole && (
          <div className="mb-2 text-xs text-slate-500 dark:text-slate-400">
            Logged in as: <strong className="text-slate-700 dark:text-slate-200">{originalRole}</strong>
          </div>
        )}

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

interface AppShellProps {
  panelName: string;
  sections: readonly MenuSection[];
}

/** Left sidebar + top bar + content area. Admin/Trader/Viewer layouts isi ko alag menu ke saath use karte hain. */
export default function AppShell({ panelName, sections }: AppShellProps) {
  // ⭐ UPDATED: Context se user, isSupportSession lo
  const { user, isSupportSession } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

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
        <div className="sticky top-0 z-30">
          {/* ⭐ UPDATED: Banner context se check karo (supportSession object bhi context mein hai) */}
          {isSupportSession && <SupportSessionBanner />}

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
