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
import { usePurchaseSupplierOptionsQuery } from "@/features/purchases/api";
import { usePurchasesReportQuery, type PurchasesReport as Data } from "./api";
import { DocLink, ShareList, day, money, num, twoCol } from "./parts";

export function PurchasesReport() {
  const { period, setPeriod } = usePeriodParam();
  const [supplierId, setSupplierId] = useState("");
  const { data: suppliers } = usePurchaseSupplierOptionsQuery();
  const { data, isFetching, isError, refetch } = usePurchasesReportQuery({
    ...period,
    supplierId: supplierId ? Number(supplierId) : undefined,
  });
  const t = data?.totals;

  return (
    <ReportLayout
      title="Purchases report"
      description="What was bought, from whom, and what is still owed."
      period={period}
      onPeriodChange={setPeriod}
      loading={isFetching && !data}
      error={isError}
      onRetry={refetch}
      filters={
        <div className="w-52 print:hidden">
          <Select
            aria-label="Supplier"
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
          >
            <option value="">All suppliers</option>
            {(suppliers ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>
      }
    >
      {data && t ? (
        <>
          <KpiGrid>
            <KpiTile
              label="Purchased"
              value={money(t.amount)}
              hint={`${num(t.purchases)} purchases, ${num(t.units)} units`}
            />
            <KpiTile label="Paid to suppliers" value={money(t.paid)} />
            <KpiTile
              label="Still owed"
              value={
                <span
                  className={t.owed > 0 ? "text-[var(--warning)]" : undefined}
                >
                  {money(t.owed)}
                </span>
              }
              hint="On these purchases"
            />
            <KpiTile
              label="Refunded by returns"
              value={money(t.refundedByReturns)}
              hint="Purchase returns in the period"
            />
          </KpiGrid>
          <Section title="Purchases by day">
            <div className="p-4">
              <TrendChart
                data={data.byDay}
                bar={{ key: "value", label: "Purchased" }}
              />
            </div>
          </Section>
          <div className={twoCol}>
            <Section title="By supplier">
              <ShareList
                rows={data.bySupplier}
                label={(r) => r.name}
                value={(r) => r.amount}
                detail={(r) => `${num(r.purchases)} purchases`}
              />
            </Section>
            <Section title="By product">
              <ShareList
                rows={data.byProduct}
                label={(r) => r.name}
                value={(r) => r.amount}
                detail={(r) => `${num(r.units)} units`}
              />
            </Section>
          </div>
          <Section
            title="Purchases"
            description={`${num(data.rows.length)} in this period`}
          >
            <ReportTable<Data["rows"][number]>
              rows={data.rows}
              rowKey={(r) => r.id}
              columns={[
                {
                  key: "no",
                  header: "Purchase",
                  render: (r) => (
                    <DocLink href={`/purchase/${r.id}`}>{r.purchaseNo}</DocLink>
                  ),
                },
                { key: "date", header: "Date", render: (r) => day(r.date) },
                {
                  key: "supplier",
                  header: "Supplier",
                  render: (r) => r.supplier,
                },
                {
                  key: "units",
                  header: "Units",
                  align: "right",
                  render: (r) => num(r.units),
                  total: num(t.units),
                  hideOnMobile: true,
                },
                {
                  key: "total",
                  header: "Total",
                  align: "right",
                  render: (r) => money(r.total),
                  total: money(t.amount),
                },
                {
                  key: "paid",
                  header: "Paid",
                  align: "right",
                  render: (r) => money(r.paid),
                  total: money(t.paid),
                  hideOnMobile: true,
                },
                {
                  key: "owed",
                  header: "Owed",
                  align: "right",
                  render: (r) => money(r.owed),
                  total: money(t.owed),
                },
                {
                  key: "due",
                  header: "Due date",
                  render: (r) => (r.owed > 0 ? day(r.dueDate) : "—"),
                  hideOnMobile: true,
                },
              ]}
            />
          </Section>
        </>
      ) : null}
    </ReportLayout>
  );
}
