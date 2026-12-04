"use client";

import CardPurchaseSummary from "./CardPurchaseSummary";
import CardSalesSummary from "./CardSalesSummary";
import CardServiceSummary from "./CardServiceSummary";
import CardStats from "./CardStats";
import Link from "next/link";
import {
  Package,
  PackagePlus,
  Store,
  TrendingUp,
} from "lucide-react";
import { ModulePage, PageHeader } from "@/components/ui";

const quickActions = [
  { href: "/pos", label: "Open POS", icon: Store },
  { href: "/sale", label: "Sales", icon: TrendingUp },
  { href: "/product", label: "Products", icon: Package },
  { href: "/purchase", label: "Purchases", icon: PackagePlus },
];

const Dashboard = () => {
  return (
    <ModulePage className="gap-4">
      <PageHeader title="Dashboard" description="Today's ops snapshot" />
      <CardStats />
      <div className="flex flex-col gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
          Quick actions
        </h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {quickActions.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="ui-surface flex items-center gap-2 p-3 text-sm font-medium text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <CardSalesSummary />
        <CardPurchaseSummary />
      </div>
      <CardServiceSummary />
    </ModulePage>
  );
};

export default Dashboard;
