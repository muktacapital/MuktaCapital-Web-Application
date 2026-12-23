
import { LayoutDashboard, Building2, Users, ShieldCheck, Landmark, TrendingUp, BadgeCheck, Activity,
  CreditCard,  Wallet,ShieldAlert,Bell,Headset,Settings,KeyRound,ClipboardList,ListChecks,
  BriefcaseBusiness,ChartNoAxesCombined,Receipt,Database,ScrollText,UserCog,FlaskConical,History,
  CircleDollarSign,Network,Webhook,Lock,Banknote,Monitor, Gauge, FileCheck,Package, ChartLine, type LucideIcon,
  Bug,
  Newspaper,
  Rss,} from 'lucide-react';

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

// ---------- Platform (sirf Super Admin, business ke bahar) ----------
// Naya platform page: yahan ek line, aur AppRoutes.tsx mein ek <Route>.
export const PLATFORM_MENU: readonly MenuItem[] = [
  // Dashboard
  { to: '/superadmin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
 { to: '/superadmin/announcements', label: 'Announcements', icon: Rss },
  // Business / Tenant Management
  { to: '/superadmin/businesses', label: 'Business Management', icon: Building2 },
  { to: '/superadmin/tenants', label: 'Tenant Management', icon: Network },
// Strategy Management
  { to: '/superadmin/strategies', label: 'Strategy Management', icon: TrendingUp },
  { to: '/superadmin/strategiesapproval', label: 'Strategy Approval', icon: BadgeCheck },
  { to: '/superadmin/strategymarketplace', label: 'Strategy Marketplace', icon: Package },
  // Admin & User Management
  { to: '/superadmin/adminmanagement', label: 'Admin Management', icon: UserCog },
  { to: '/superadmin/usermanagement', label: 'User Management', icon: Users },
  { to: '/superadmin/rolepermissions', label: 'Role & Permissions', icon: ShieldCheck },
  { to: '/superadmin/kyc', label: 'KYC Management', icon: FileCheck },

  // Broker Management
  { to: '/superadmin/brokermanagement', label: 'Broker Management', icon: Landmark },
  { to: '/superadmin/brokeraccounts', label: 'Broker Accounts', icon: Wallet },
  { to: '/superadmin/brokerlogs', label: 'Broker API Logs', icon: ScrollText },

  

  // Trading Management
  { to: '/superadmin/trading', label: 'Trading Management', icon: Activity },
  { to: '/superadmin/orders', label: 'Order Management', icon: ListChecks },
  { to: '/superadmin/trades', label: 'Trade Management', icon: ClipboardList },
  { to: '/superadmin/positions', label: 'Positions', icon: BriefcaseBusiness },
  { to: '/superadmin/execution', label: 'Algo Execution Monitor', icon: Gauge },

  // Risk Management
  { to: '/superadmin/risk', label: 'Risk Management', icon: ShieldAlert },
  { to: '/superadmin/killswitch', label: 'Global Kill Switch', icon: Lock },

  // Subscription & Revenue
  { to: '/superadmin/subscriptions', label: 'Subscription Management', icon: CreditCard },
  { to: '/superadmin/plans', label: 'Subscription Plans', icon: Package },
  { to: '/superadmin/commission', label: 'Commission Management', icon: CircleDollarSign },
  { to: '/superadmin/revenue', label: 'Revenue Management', icon: ChartNoAxesCombined },

  // Finance
  { to: '/superadmin/payment', label: 'Payment Management', icon: CreditCard },
  { to: '/superadmin/refunds', label: 'Refund Management', icon: Receipt },
  { to: '/superadmin/fund', label: 'Fund Management', icon: Banknote },
  { to: '/superadmin/ledger', label: 'Financial Ledger', icon: Wallet },
  { to: '/superadmin/settlements', label: 'Settlements', icon: Landmark },

  // Reports
  { to: '/superadmin/reports', label: 'Reports & Analytics', icon: ChartLine },

  // Notifications & Support
  { to: '/superadmin/notifications', label: 'Notifications', icon: Bell },
  { to: '/superadmin/support', label: 'Support Management', icon: Headset },

  // System Management
  { to: '/superadmin/api-management', label: 'API Management', icon: KeyRound },
  { to: '/superadmin/webhooks', label: 'Webhook Management', icon: Webhook },
  { to: '/superadmin/auditlogs', label: 'Audit Logs', icon: ScrollText },
  { to: '/superadmin/security', label: 'Security Management', icon: ShieldCheck },
  { to: '/superadmin/systemsettings', label: 'System Settings', icon: Settings },
  { to: '/superadmin/monitoring', label: 'System Monitoring', icon: Monitor },
  { to: '/superadmin/backups', label: 'Database Backup', icon: Database },
];

// ---------- Business ke andar ke panels ----------
export const ADMIN_MENU: readonly MenuItem[] = [
  // Dashboard
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },

  // Users
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/kyc', label: 'KYC Management', icon: FileCheck },

  // Brokers
  { to: '/admin/brokers', label: 'Broker Management', icon: Landmark },
  { to: '/admin/brokeraccounts', label: 'Broker Accounts', icon: Wallet },
  { to: '/admin/brokerlogs', label: 'Broker Connection Logs', icon: ScrollText },

  // Strategies
  { to: '/admin/strategies', label: 'Strategy Management', icon: TrendingUp },
  { to: '/admin/strategyassignment', label: 'Strategy Assignment', icon: BadgeCheck },
  { to: '/admin/strategylogs', label: 'Strategy Logs', icon: History },

  // Trading
  { to: '/admin/trading', label: 'Trading Monitor', icon: Activity },
  { to: '/admin/orders', label: 'Order Book', icon: ListChecks },
  { to: '/admin/trades', label: 'Trade Book', icon: ClipboardList },
  { to: '/admin/positions', label: 'Positions', icon: BriefcaseBusiness },
  { to: '/admin/execution', label: 'Execution Logs', icon: Gauge },

  // Portfolio
  { to: '/admin/portfolio', label: 'Portfolio', icon: Wallet },

  // Risk
  { to: '/admin/risk', label: 'Risk Controls', icon: ShieldAlert },
  { to: '/admin/killswitch', label: 'Kill Switch', icon: Lock },

  // Subscription & Finance
  { to: '/admin/subscriptions', label: 'Subscriptions', icon: CreditCard },
  { to: '/admin/commission', label: 'Commission Reports', icon: CircleDollarSign },
  { to: '/admin/payment', label: 'Payments', icon: Receipt },
  { to: '/admin/fund', label: 'Fund Management', icon: Banknote },

  // Reports
  { to: '/admin/reports', label: 'Reports & Analytics', icon: ChartLine },

  // Communication
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/support', label: 'Support Tickets', icon: Headset },

  // Logs
  { to: '/admin/logs', label: 'Error Logs', icon: Bug },
  { to: '/admin/activitylogs', label: 'Activity Logs', icon: History },
];

export const TRADER_MENU: readonly MenuItem[] = [
  { to: '/trader/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/trader/news', label: 'News', icon: Newspaper },
  { to: '/trader/strategies', label: 'Strategies', icon: TrendingUp },
   { to: '/trader/my-strategies', label: 'My Strategies', icon: TrendingUp },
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

// ---------- Layouts ke sections ----------

// Super Admin apne login par: sirf Platform. Admin/Trader/Viewer UI wo business ke andar jaakar dekhta hai.
export const SUPER_ADMIN_SECTIONS: readonly MenuSection[] = [{ items: PLATFORM_MENU }];

// Admin (ya business mein enter kiya hua Super Admin): apna menu + Trader aur Viewer ke pages
export const ADMIN_SECTIONS: readonly MenuSection[] = [
  { items: ADMIN_MENU },
 // { title: 'Trader Panel', items: TRADER_MENU },
  //{ title: 'Viewer Panel', items: VIEWER_MENU },
];

export const TRADER_SECTIONS: readonly MenuSection[] = [{ items: TRADER_MENU }];

export const VIEWER_SECTIONS: readonly MenuSection[] = [{ items: VIEWER_MENU }];