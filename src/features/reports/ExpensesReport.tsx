"use client";

import { useState } from "react";
import { Select } from "@/components/ui";
import { usePeriodParam } from "@/components/patterns/PeriodPicker";
import {
  KpiGrid,
  KpiTile,
  ReportLayout,
  ReportTable,
  Section,
  TrendChart,
} from "@/components/patterns/Report";
import { useExpenseCategoriesQuery } from "@/features/expenses/api";
import { useExpensesReportQuery, type ExpensesReport as Data } from "./api";
import { DocLink, ShareList, day, money, num } from "./parts";

export function ExpensesReport() {
  const { period, setPeriod } = usePeriodParam();
  const [categoryId, setCategoryId] = useState("");
  const { data: categories } = useExpenseCategoriesQuery();
  const { data, isFetching, isError, refetch } = useExpensesReportQuery({
    ...period,
    categoryId: categoryId ? Number(categoryId) : undefined,
  });
  const t = data?.totals;
  const biggest = data?.byCategory[0];

  return (
    <ReportLayout
      title="Expenses report"
      description="Where the money went, by category and by day."
      period={period}
      onPeriodChange={setPeriod}
      loading={isFetching && !data}
      error={isError}
      onRetry={refetch}
      filters={
        <div className="w-52 print:hidden">
          <Select
            aria-label="Category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            <option value="">All categories</option>
            {(categories ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
      }
    >
      {data && t ? (
        <>
          <KpiGrid>
            <KpiTile label="Total spent" value={money(t.amount)} />
            <KpiTile label="Entries" value={num(t.entries)} />
            <KpiTile
              label="Average entry"
              value={money(t.entries ? Math.round(t.amount / t.entries) : 0)}
            />
            <KpiTile
              label="Biggest category"
              value={biggest ? money(biggest.amount) : "—"}
              hint={biggest?.category}
            />
          </KpiGrid>
          <Section title="Spending by day">
            <div className="p-4">
              <TrendChart
                data={data.byDay}
                bar={{ key: "value", label: "Spent" }}
              />
            </div>
          </Section>
          <Section title="By category">
            <ShareList
              rows={data.byCategory}
              label={(r) => r.category}
              value={(r) => r.amount}
              detail={(r) => `${num(r.entries)} entries`}
              limit={12}
              empty="No expenses in this period."
            />
          </Section>
          <Section
            title="Entries"
            description={`${num(data.rows.length)} in this period`}
          >
            <ReportTable<Data["rows"][number]>
              rows={data.rows}
              rowKey={(r) => r.id}
              empty="No expenses in this period."
              columns={[
                {
                  key: "no",
                  header: "Entry",
                  render: (r) => (
                    <DocLink href={`/expenses/${r.id}`}>{r.number}</DocLink>
                  ),
                },
                { key: "date", header: "Date", render: (r) => day(r.date) },
                {
                  key: "category",
                  header: "Category",
                  render: (r) => r.category,
                  hideOnMobile: true,
                },
                { key: "title", header: "Title", render: (r) => r.title },
                {
                  key: "by",
                  header: "Recorded by",
                  render: (r) => r.by,
                  hideOnMobile: true,
                },
                {
                  key: "amount",
                  header: "Amount",
                  align: "right",
                  render: (r) => money(r.amount),
                  total: money(t.amount),
                },
              ]}
            />
          </Section>
        </>
      ) : null}
    </ReportLayout>
  );
}
