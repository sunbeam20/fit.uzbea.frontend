import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  Package,
  ReceiptText,
  Settings,
  ShoppingCart,
  Store,
  Truck,
  Undo2,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { Policy } from "./access";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Hide the item from users who can't use it. Omit for "any logged-in user". */
  policy?: Policy;
};

export type NavGroup = { label?: string; items: NavItem[] };

/** Spec §3 navigation: primary first, then secondary. */
export const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { href: "/pos", label: "POS", icon: Store, policy: "salesWrite" },
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/sale", label: "Sales", icon: ReceiptText },
      { href: "/product", label: "Products", icon: Package },
      { href: "/purchase", label: "Purchases", icon: Truck },
      { href: "/reports", label: "Reports", icon: BarChart3, policy: "reportsView" },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/salesreturn", label: "Sales returns", icon: Undo2 },
      { href: "/purchasereturn", label: "Purchase returns", icon: ShoppingCart },
      { href: "/exchange", label: "Exchanges", icon: ArrowLeftRight },
      { href: "/service", label: "Service", icon: Wrench },
      { href: "/expenses", label: "Expenses", icon: Wallet },
    ],
  },
  {
    items: [{ href: "/settings", label: "Settings", icon: Settings }],
  },
];

/** Page title for the top bar, from the first matching nav item. */
export function titleForPath(pathname: string): string {
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      if (pathname === item.href || pathname.startsWith(`${item.href}/`)) return item.label;
    }
  }
  return "";
}

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
