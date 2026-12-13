"use client";

import { usePeriodParam } from "@/components/patterns/PeriodPicker";
import {
  KpiGrid,
  KpiTile,
  ReportLayout,
  ReportTable,
  Section,
  TrendChart,
} from "@/components/patterns/Report";
import { cn } from "@/components/ui";
import { useProfitReportQuery, type ProfitReport as Data } from "./api";
import { ShareList, day, money, twoCol } from "./parts";

/** Profit and loss statement: one line per step from sales to net profit. */
function Statement({ d }: { d: Data }) {
  const lines: {
    label: string;
    value: number;
    strong?: boolean;
    minus?: boolean;
    indent?: boolean;
  }[] = [
    { label: "Gross sales", value: d.grossSales, indent: true },
    { label: "Discounts", value: d.discounts, minus: true, indent: true },
    { label: "Net sales (after returns)", value: d.netSales },
    {
      label: "Exchange replacements",
      value: d.exchangeReplacements,
      indent: true,
    },
    { label: "Revenue", value: d.revenue, strong: true },
    { label: "Cost of goods sold", value: d.costOfGoods, minus: true },
    {
      label: `Gross profit${d.grossMargin == null ? "" : ` (${d.grossMargin}% margin)`}`,
      value: d.grossProfit,
      strong: true,
    },
    { label: "Service income", value: d.serviceIncome },
    { label: "Expenses", value: d.expenses, minus: true },
    { label: "Net profit", value: d.netProfit, strong: true },
  ];
  return (
    <dl className="divide-y divide-[var(--border)] text-sm">
      {lines.map((l) => (
        <div
          key={l.label}
          className={cn(
            "flex items-baseline justify-between gap-3 px-4 py-2.5",
            l.strong && "bg-[var(--bg-muted)] font-semibold",
          )}
        >
          <dt
            className={cn(
              "text-[var(--text)]",
              l.indent && "pl-4 text-[var(--text-muted)]",
            )}
          >
            {l.label}
          </dt>
          <dd
            className={cn(
              "tabular-nums",
              l.strong && l.value < 0 && "text-[var(--danger)]",
            )}
          >
            {l.minus && l.value ? `− ${money(l.value)}` : money(l.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ProfitReport() {
  const { period, setPeriod } = usePeriodParam();
  const { data, isFetching, isError, refetch } = useProfitReportQuery(period);

  return (
    <ReportLayout
      title="Profit and loss"
      description="Revenue, cost of goods, expenses and what is left."
      period={period}
      onPeriodChange={setPeriod}
      loading={isFetching && !data}
      error={isError}
      onRetry={refetch}
      note={
        data
          ? `${data.basis}${data.unknownCostUnits ? ` ${data.unknownCostUnits} units sold have no purchase record, so their cost is not counted and profit may be overstated.` : ""}`
          : undefined
      }
    >
      {data ? (
        <>
          <KpiGrid>
            <KpiTile
              label="Revenue"
              value={money(data.revenue)}
              hint={`${data.salesCount} sales`}
            />
            <KpiTile
              label="Gross profit"
              value={money(data.grossProfit)}
              hint={
                data.grossMargin == null
                  ? "No revenue"
                  : `${data.grossMargin}% margin`
              }
            />
            <KpiTile label="Expenses" value={money(data.expenses)} />
            <KpiTile
              label="Net profit"
              value={
                <span
                  className={
                    data.netProfit < 0
                      ? "text-[var(--danger)]"
                      : "text-[var(--success)]"
                  }
                >
                  {money(data.netProfit)}
                </span>
              }
              hint="After service income and expenses"
            />
          </KpiGrid>
          <Section title="Revenue and gross profit by day">
            <div className="p-4">
              <TrendChart
                data={data.byDay}
                bar={{ key: "revenue", label: "Revenue" }}
                line={{ key: "gross", label: "Gross profit" }}
              />
            </div>
          </Section>
          <div className={twoCol}>
            <Section title="Statement">
              <Statement d={data} />
            </Section>
            <Section title="Expenses by category">
              <ShareList
                rows={data.expensesByCategory}
                label={(r) => r.category}
                value={(r) => r.amount}
                empty="No expenses in this period."
              />
            </Section>
          </div>
          <Section title="By day">
            <ReportTable<Data["byDay"][number]>
              rows={data.byDay.filter((r) => r.revenue || r.cost)}
              rowKey={(r) => r.day}
              empty="No sales in this period."
              columns={[
                { key: "day", header: "Day", render: (r) => day(r.day) },
                {
                  key: "net",
                  header: "Net sales",
                  align: "right",
                  render: (r) => money(r.netSales),
                  total: money(data.netSales),
                  hideOnMobile: true,
                },
                {
                  key: "rev",
                  header: "Revenue",
                  align: "right",
                  render: (r) => money(r.revenue),
                  total: money(data.revenue),
                },
                {
                  key: "cost",
                  header: "Cost",
                  align: "right",
                  render: (r) => money(r.cost),
                  total: money(data.costOfGoods),
                },
                {
                  key: "gross",
                  header: "Gross profit",
                  align: "right",
                  render: (r) => money(r.gross),
                  total: money(data.grossProfit),
                },
              ]}
            />
          </Section>
        </>
      ) : null}
    </ReportLayout>
  );
}
