"use client";

import { useGetDashboardMetricsQuery } from "@/state/api";
import {
  ShoppingBag,
  RefreshCw,
  ListChecks,
  Package,
} from "lucide-react";
import React from "react";
import numeral from "numeral";
import { StatTile } from "@/components/ui";

const CardStats = () => {
  const { data: dashboardMetrics, isLoading } = useGetDashboardMetricsQuery();

  const stats = React.useMemo(() => {
    if (!dashboardMetrics) return [];

    const totals = dashboardMetrics.totals;
    const saleSummary = dashboardMetrics.saleSummary || [];
    const purchaseSummary = dashboardMetrics.purchaseSummary || [];
    const exchangeSummary = dashboardMetrics.exchangeSummary || [];
    const serviceSummary = dashboardMetrics.serviceSummary || [];

    const totalSales =
      totals?.salesAmount ??
      saleSummary.reduce((sum, item) => sum + (item.totalAmount || 0), 0);
    const totalPurchases =
      totals?.purchasesAmount ??
      purchaseSummary.reduce((sum, item) => sum + (item.totalAmount || 0), 0);
    const totalExchanges =
      totals?.exchangesPaid ??
      exchangeSummary.reduce(
        (sum, item) => sum + Math.abs(item.totalPaid || 0),
        0,
      );
    const totalServices =
      totals?.servicesAmount ??
      serviceSummary.reduce((sum, item) => sum + (item.serviceCost || 0), 0);

    return [
      {
        title: "Total Sales",
        value: totalSales,
        icon: <ShoppingBag className="h-5 w-5" />,
        change: totals ? `${totals.salesCount} sales` : "All time",
      },
      {
        title: "Total Purchases",
        value: totalPurchases,
        icon: <Package className="h-5 w-5" />,
        change: totals ? `${totals.purchasesCount} purchases` : "All time",
      },
      {
        title: "Total Exchanges",
        value: totalExchanges,
        icon: <RefreshCw className="h-5 w-5" />,
        change: totals ? `${totals.exchangesCount} exchanges` : "All time",
      },
      {
        title: "Services Revenue",
        value: totalServices,
        icon: <ListChecks className="h-5 w-5" />,
        change: totals ? `${totals.servicesCount} services` : "All time",
      },
    ];
  }, [dashboardMetrics]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="ui-surface h-28 animate-pulse bg-[var(--bg-muted)]"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <StatTile
          key={stat.title}
          label={stat.title}
          value={`${numeral(stat.value).format("0,0.00")} ৳`}
          hint={stat.change}
          icon={stat.icon}
        />
      ))}
    </div>
  );
};

export default CardStats;
