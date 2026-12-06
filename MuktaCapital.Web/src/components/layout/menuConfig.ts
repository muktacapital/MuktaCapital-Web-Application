import { Bug, Building2, FlaskConical, Landmark, LayoutDashboard, ListChecks, ShieldAlert, TrendingUp, Users, Wallet, type LucideIcon,} from 'lucide-react';

export interface MenuItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export interface MenuSection {
  /** Title ho to section collapsible banta hai. Na ho to hamesha khula. */
  title?: string;
  /** Kholna hai ya nahi. Na do to wahi section khula rahega jisme abhi ka page hai. */
  defaultOpen?: boolean;
  items: readonly MenuItem[];
}

// Naya page: yahan ek line, aur AppRoutes.tsx mein ek <Route>.
export const ADMIN_MENU: readonly MenuItem[] = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/brokers', label: 'Brokers', icon: Landmark },
  { to: '/admin/strategies', label: 'Strategies', icon: TrendingUp },
  { to: '/admin/orders', label: 'Orders', icon: ListChecks },
  { to: '/admin/portfolio', label: 'Portfolio', icon: Wallet },
  { to: '/admin/risk', label: 'Risk Controls', icon: ShieldAlert },
  { to: '/admin/logs', label: 'Error Logs', icon: Bug },
];

export const TRADER_MENU: readonly MenuItem[] = [
  { to: '/trader/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/trader/strategies', label: 'Strategies', icon: TrendingUp },
  { to: '/trader/backtest', label: 'Backtest', icon: FlaskConical },
  { to: '/trader/orders', label: 'Orders', icon: ListChecks },
  { to: '/trader/portfolio', label: 'Portfolio', icon: Wallet },
  { to: '/trader/brokers', label: 'Brokers', icon: Landmark },
];

export const VIEWER_MENU: readonly MenuItem[] = [
  { to: '/viewer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/viewer/strategies', label: 'Strategies', icon: TrendingUp },
  { to: '/viewer/orders', label: 'Orders', icon: ListChecks },
  { to: '/viewer/portfolio', label: 'Portfolio', icon: Wallet },
];

// Admin ke sidebar mein apne menu ke saath Trader aur Viewer ke pages bhi
export const ADMIN_SECTIONS: readonly MenuSection[] = [
  { items: ADMIN_MENU },
//  { title: 'Trader Panel', items: TRADER_MENU },
 // { title: 'Viewer Panel', items: VIEWER_MENU },
];
export const SUPER_ADMIN_SECTIONS: readonly MenuSection[] = [
  {
    title: 'Platform',
    defaultOpen: true,
    items: [{ to: '/superadmin/businesses', label: 'Businesses', icon: Building2 }],
  },
  { title: 'Admin Panel', items: ADMIN_MENU },
  { title: 'Trader Panel', items: TRADER_MENU },
  { title: 'Viewer Panel', items: VIEWER_MENU },
];
export const TRADER_SECTIONS: readonly MenuSection[] = [{ items: TRADER_MENU }];

export const VIEWER_SECTIONS: readonly MenuSection[] = [{ items: VIEWER_MENU }];