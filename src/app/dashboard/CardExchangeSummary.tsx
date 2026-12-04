"use client";

import { useGetDashboardMetricsQuery } from "@/state/api";
import { TrendingUp, TrendingDown, RefreshCw } from "lucide-react";
import numeral from "numeral";
import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { LoadingBlock } from "@/components/ui";

const CHART_ACCENT = "#0d9488";
const CHART_STEEL = "#64748b";
const CHART_GRID = "#e2e8f0";

const CardExchangeSummary = () => {
  const { data, isLoading } = useGetDashboardMetricsQuery();

  const chartData = React.useMemo(() => {
    if (!data?.exchangeSummary) return [];

    return data.exchangeSummary.map((item, index) => ({
      ...item,
      formattedDate: new Date(
        item.created_at || new Date().toISOString(),
      ).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      name: `Exchange ${index + 1}`,
    }));
  }, [data?.exchangeSummary]);

  const lastDataPoint = chartData[chartData.length - 1] || null;
  const totalExchanges = chartData.reduce(
    (acc, curr) => acc + Math.abs(curr.totalPaid || 0),
    0,
  );

  return (
    <div className="ui-surface p-4">
      {isLoading ? (
        <LoadingBlock label="Loading exchanges…" className="min-h-[12rem]" />
      ) : (
        <>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--text)]">
              Exchange Summary
            </h3>
            <RefreshCw className="h-4 w-4 text-[var(--text-subtle)]" />
          </div>

          <div className="mb-4">
            <p className="text-xs text-[var(--text-muted)]">
              Total exchange value
            </p>
            <div className="flex items-center gap-3">
              <p className="text-xl font-bold tabular-nums text-[var(--text)]">
                {numeral(totalExchanges).format("0,0.00")} ৳
              </p>
              {lastDataPoint && (
                <p
                  className={`flex items-center text-sm ${
                    lastDataPoint.totalPaid! >= 0
                      ? "text-[var(--success)]"
                      : "text-[var(--danger)]"
                  }`}
                >
                  {lastDataPoint.totalPaid! >= 0 ? (
                    <TrendingUp className="mr-1 h-4 w-4" />
                  ) : (
                    <TrendingDown className="mr-1 h-4 w-4" />
                  )}
                  {lastDataPoint.totalPaid! > 0 ? "+" : ""}
                  {Math.abs(lastDataPoint.totalPaid || 0) > 0 ? "12%" : "0%"}
                </p>
              )}
            </div>
          </div>

          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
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
                  formatter={(value: number, name: string) => [
                    `${numeral(value).format("0,0.00")} ৳`,
                    name === "totalPaid" ? "Amount Paid" : "Amount Payback",
                  ]}
                  labelFormatter={(label) => `Date: ${label}`}
                />
                <Bar
                  dataKey="totalPaid"
                  fill={CHART_ACCENT}
                  radius={[4, 4, 0, 0]}
                  name="Amount Paid"
                />
                <Bar
                  dataKey="totalPayback"
                  fill={CHART_STEEL}
                  radius={[4, 4, 0, 0]}
                  name="Amount Payback"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
};

export default CardExchangeSummary;
