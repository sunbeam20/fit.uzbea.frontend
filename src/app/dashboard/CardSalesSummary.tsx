"use client";

import { useGetDashboardMetricsQuery } from "@/state/api";
import { TrendingUp, TrendingDown } from "lucide-react";
import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import numeral from "numeral";
import { LoadingBlock } from "@/components/ui";

const CHART_ACCENT = "#0d9488";
const CHART_GRID = "#e2e8f0";

const formatDate = (dateString: string) => {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch {
    return dateString;
  }
};

const CardSalesSummary = () => {
  const { data, isLoading, isError } = useGetDashboardMetricsQuery();

  const chartData = React.useMemo(() => {
    if (!data?.saleSummary) return [];

    return data.saleSummary.map((item, index) => ({
      ...item,
      formattedDate: formatDate(
        item.dueDate || item.created_at || new Date().toISOString(),
      ),
      name: `Day ${index + 1}`,
    }));
  }, [data?.saleSummary]);

  const totalValueSum = chartData.reduce(
    (acc, curr) => acc + (curr.totalAmount || 0),
    0,
  );

  if (isError) {
    return (
      <div className="ui-surface p-4">
        <div className="text-center text-sm text-[var(--danger)]">
          Failed to fetch sales data
        </div>
      </div>
    );
  }

  return (
    <div className="ui-surface p-4">
      {isLoading ? (
        <LoadingBlock label="Loading sales…" className="min-h-[12rem]" />
      ) : (
        <>
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[var(--text)]">
              Sales Summary
            </h2>
            <p className="text-xs text-[var(--text-muted)]">Revenue overview</p>
          </div>

          <div className="mb-4">
            <p className="text-xs text-[var(--text-subtle)]">Total revenue</p>
            <span className="text-xl font-bold tabular-nums text-[var(--text)]">
              {numeral(totalValueSum).format("0,0.00")} ৳
            </span>
          </div>

          <div className="mb-4 flex items-center">
            <span
              className={`inline-flex items-center text-sm ${
                totalValueSum > 0
                  ? "text-[var(--success)]"
                  : "text-[var(--danger)]"
              }`}
            >
              {totalValueSum > 0 ? (
                <TrendingUp className="mr-1 h-4 w-4" />
              ) : (
                <TrendingDown className="mr-1 h-4 w-4" />
              )}
              {totalValueSum > 0 ? "+" : ""}
              {Math.abs(totalValueSum / 1000).toFixed(1)}%
            </span>
            <span className="ml-2 text-xs text-[var(--text-muted)]">
              from last period
            </span>
          </div>

          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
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
                    "Sales",
                  ]}
                  labelFormatter={(label) => `Date: ${label}`}
                />
                <Line
                  type="monotone"
                  dataKey="totalAmount"
                  stroke={CHART_ACCENT}
                  strokeWidth={2}
                  dot={{ strokeWidth: 2, r: 3, fill: CHART_ACCENT }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
};

export default CardSalesSummary;
