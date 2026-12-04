"use client";

import { useGetDashboardMetricsQuery } from "@/state/api";
import { TrendingUp } from "lucide-react";
import numeral from "numeral";
import React from "react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { LoadingBlock } from "@/components/ui";

const CHART_STEEL = "#475569";
const CHART_GRID = "#e2e8f0";

const CardPurchaseSummary = () => {
  const { data, isLoading } = useGetDashboardMetricsQuery();

  const chartData = React.useMemo(() => {
    if (!data?.purchaseSummary) return [];

    return data.purchaseSummary.map((item, index) => ({
      ...item,
      formattedDate: new Date(
        item.dueDate || item.created_at || new Date().toISOString(),
      ).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      name: `Purchase ${index + 1}`,
    }));
  }, [data?.purchaseSummary]);

  const lastDataPoint = chartData[chartData.length - 1] || null;
  const totalPurchases = chartData.reduce(
    (acc, curr) => acc + (curr.totalAmount || 0),
    0,
  );

  return (
    <div className="ui-surface p-4">
      {isLoading ? (
        <LoadingBlock label="Loading purchases…" className="min-h-[12rem]" />
      ) : (
        <>
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[var(--text)]">
              Purchase Summary
            </h3>
            <p className="text-xs text-[var(--text-muted)]">Purchase overview</p>
          </div>

          <div className="mb-4">
            <p className="text-xs text-[var(--text-muted)]">Total purchased</p>
            <p className="text-xl font-bold tabular-nums text-[var(--text)]">
              {numeral(totalPurchases).format("0,0.00")} ৳
            </p>
          </div>

          {lastDataPoint && lastDataPoint.totalAmount > 0 && (
            <p className="mb-4 flex items-center text-sm text-[var(--success)]">
              <TrendingUp className="mr-1 h-4 w-4" />
              {(
                (lastDataPoint.totalAmount /
                  (totalPurchases / chartData.length)) *
                100
              ).toFixed(1)}
              %
            </p>
          )}

          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                <XAxis
                  dataKey="formattedDate"
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) => numeral(value).format("0a")}
                />
                <Tooltip
                  formatter={(value: number) => [
                    `${numeral(value).format("0,0.00")} ৳`,
                    "Amount",
                  ]}
                  labelFormatter={(label) => `Date: ${label}`}
                />
                <Area
                  type="monotone"
                  dataKey="totalAmount"
                  stroke={CHART_STEEL}
                  fill={CHART_STEEL}
                  fillOpacity={0.25}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
};

export default CardPurchaseSummary;
