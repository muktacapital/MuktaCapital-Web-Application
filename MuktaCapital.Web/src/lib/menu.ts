// ... existing imports and menus (ADMIN_MENU, TRADER_MENU, VIEWER_MENU, SUPER_ADMIN_SECTIONS, etc.) ...

import { Landmark, LayoutDashboard, ListChecks, TrendingUp, Wallet } from "lucide-react";
import type { MenuItem, MenuSection } from "../components/layout/menuConfig";

// ⭐ Naya: Support Session ke liye Read-Only Menu
export const BUSINESS_READ_ONLY_MENU: readonly MenuItem[] = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/strategies', label: 'Strategies (View)', icon: TrendingUp },
  { to: '/admin/orders', label: 'Orders (View)', icon: ListChecks },
  { to: '/admin/portfolio', label: 'Portfolio (View)', icon: Wallet },
  { to: '/admin/brokers', label: 'Brokers (View)', icon: Landmark },
];

export const BUSINESS_READ_ONLY_SECTIONS: readonly MenuSection[] = [
  { title: 'Business (Read-Only)', defaultOpen: true, items: BUSINESS_READ_ONLY_MENU },
];

// ... existing exports (SUPER_ADMIN_SECTIONS, ADMIN_SECTIONS, etc.) ...
