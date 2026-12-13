"use client";

import { useState } from "react";
import { Badge, Select } from "@/components/ui";
import { usePeriodParam } from "@/components/patterns/PeriodPicker";
import {
  KpiGrid,
  KpiTile,
  ReportLayout,
  ReportTable,
  Section,
  TrendChart,
} from "@/components/patterns/Report";
import { PAYMENT_METHODS, paymentMethodLabel } from "@/features/sales/api";
import { statusTone } from "@/lib/statusTone";
import { useSalesReportQuery, type SalesReport as Data } from "./api";
import { DocLink, ShareList, day, money, num, twoCol } from "./parts";

export function SalesReport() {
  const { period, setPeriod } = usePeriodParam();
  const [status, setStatus] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const { data, isFetching, isError, refetch } = useSalesReportQuery({
    ...period,
    status,
    paymentMethod,
  });
  const t = data?.totals;

  return (
    <ReportLayout
      title="Sales report"
      description="Invoices, takings and best sellers for the period."
      period={period}
      onPeriodChange={setPeriod}
      loading={isFetching && !data}
      error={isError}
      onRetry={refetch}
      filters={
        <>
          <div className="w-40 print:hidden">
            <Select
              aria-label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All statuses</option>
              <option value="Completed">Completed</option>
              <option value="Pending">Pending</option>
              <option value="Cancelled">Cancelled</option>
            </Select>
          </div>
          <div className="w-44 print:hidden">
            <Select
              aria-label="Payment method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="">All payment methods</option>
              {PAYMENT_METHODS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </Select>
          </div>
        </>
      }
      note="Net sales are invoice totals after discounts and later returns. Cancelled invoices are listed but not counted."
    >
      {data && t ? (
        <>
          <KpiGrid>
            <KpiTile
              label="Net sales"
              value={money(t.net)}
              hint={`${money(t.gross)} before discounts and returns`}
            />
            <KpiTile
              label="Invoices"
              value={num(t.invoices)}
              hint={`${num(t.units)} units${t.cancelled ? `, ${t.cancelled} cancelled` : ""}`}
            />
            <KpiTile
              label="Collected"
              value={money(t.collected)}
              hint={`${money(t.due)} still due`}
            />
            <KpiTile
              label="Average invoice"
              value={money(t.averageInvoice)}
              hint={`${money(t.discounts)} given in discounts`}
            />
          </KpiGrid>
          <Section title="Net sales by day">
            <div className="p-4">
              <TrendChart
                data={data.byDay}
                bar={{ key: "value", label: "Net sales" }}
              />
            </div>
          </Section>
          <div className={twoCol}>
            <Section title="Best sellers" description="By revenue">
              <ShareList
                rows={data.byProduct}
                label={(r) => r.name}
                value={(r) => r.revenue}
                detail={(r) => `${num(r.units)} units`}
              />
            </Section>
            <Section title="Top customers">
              <ShareList
                rows={data.byCustomer}
                label={(r) => r.name}
                value={(r) => r.amount}
                detail={(r) => `${num(r.invoices)} invoices`}
              />
            </Section>
            <Section title="Payment methods" description="Money collected">
              <ShareList
                rows={data.byPaymentMethod}
                label={(r) =>
                  r.method === "unknown" ? r.name : paymentMethodLabel(r.method)
                }
                value={(r) => r.collected}
                detail={(r) => `${num(r.invoices)} invoices`}
              />
            </Section>
            <Section title="By seller">
              <ShareList
                rows={data.bySeller}
                label={(r) => r.name}
                value={(r) => r.amount}
                detail={(r) => `${num(r.invoices)} invoices`}
              />
            </Section>
          </div>
          <Section
            title="Invoices"
            description={`${num(data.rows.length)} in this period`}
          >
            <ReportTable<Data["rows"][number]>
              rows={data.rows}
              rowKey={(r) => r.id}
              columns={[
                {
                  key: "no",
                  header: "Invoice",
                  render: (r) => (
                    <DocLink href={`/sale/${r.id}`}>{r.saleNo}</DocLink>
                  ),
                },
                { key: "date", header: "Date", render: (r) => day(r.date) },
                {
                  key: "customer",
                  header: "Customer",
                  render: (r) => r.customer,
                },
                {
                  key: "seller",
                  header: "Seller",
                  render: (r) => r.seller,
                  hideOnMobile: true,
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
                  total: money(t.net),
                },
                {
                  key: "paid",
                  header: "Paid",
                  align: "right",
                  render: (r) => money(r.paid),
                  total: money(t.collected),
                  hideOnMobile: true,
                },
                {
                  key: "due",
                  header: "Due",
                  align: "right",
                  render: (r) => money(r.due),
                  total: money(t.due),
                },
                {
                  key: "status",
                  header: "Status",
                  render: (r) => (
                    <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                  ),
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
