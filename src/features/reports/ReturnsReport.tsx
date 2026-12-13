"use client";

import { usePeriodParam } from "@/components/patterns/PeriodPicker";
import {
  KpiGrid,
  KpiTile,
  ReportLayout,
  ReportTable,
  Section,
} from "@/components/patterns/Report";
import { useReturnsReportQuery, type ReturnsReport as Data } from "./api";
import { DocLink, ShareList, day, money, num } from "./parts";

type ReturnRow = Data["salesReturns"][number];

const returnColumns = (
  base: string,
  partyLabel: string,
  totals: { goods: number; money: number; units: number },
) => [
  {
    key: "no",
    header: "Return",
    render: (r: ReturnRow) => (
      <DocLink href={`/${base}/${r.id}`}>{r.number}</DocLink>
    ),
  },
  { key: "date", header: "Date", render: (r: ReturnRow) => day(r.date) },
  {
    key: "against",
    header: "Against",
    render: (r: ReturnRow) => (
      <span className="font-mono text-xs">{r.against}</span>
    ),
    hideOnMobile: true,
  },
  { key: "party", header: partyLabel, render: (r: ReturnRow) => r.party },
  {
    key: "reason",
    header: "Reason",
    render: (r: ReturnRow) => (
      <span className="line-clamp-2">{r.reason ?? "—"}</span>
    ),
    hideOnMobile: true,
  },
  {
    key: "units",
    header: "Units",
    align: "right" as const,
    render: (r: ReturnRow) => num(r.units),
    total: num(totals.units),
    hideOnMobile: true,
  },
  {
    key: "goods",
    header: "Goods",
    align: "right" as const,
    render: (r: ReturnRow) => money(r.goods),
    total: money(totals.goods),
  },
  {
    key: "money",
    header: "Refunded",
    align: "right" as const,
    render: (r: ReturnRow) => money(r.money),
    total: money(totals.money),
  },
];

const sum = (rows: ReturnRow[], k: "units") =>
  rows.reduce((a, r) => a + r[k], 0);

export function ReturnsReport() {
  const { period, setPeriod } = usePeriodParam();
  const { data, isFetching, isError, refetch } = useReturnsReportQuery(period);
  const t = data?.totals;

  return (
    <ReportLayout
      title="Returns and exchanges"
      description="Goods coming back from customers, going back to suppliers, and swaps."
      period={period}
      onPeriodChange={setPeriod}
      loading={isFetching && !data}
      error={isError}
      onRetry={refetch}
    >
      {data && t ? (
        <>
          <KpiGrid>
            <KpiTile
              label="Customer returns"
              value={money(t.salesReturnGoods)}
              hint={`${num(t.salesReturns)} returns, ${money(t.refundedToCustomers)} refunded`}
            />
            <KpiTile
              label="Returns to suppliers"
              value={money(t.purchaseReturnGoods)}
              hint={`${num(t.purchaseReturns)} returns, ${money(t.refundedBySuppliers)} refunded`}
            />
            <KpiTile
              label="Exchanges"
              value={num(t.exchanges)}
              hint={`${money(t.exchangeMoneyIn)} in, ${money(t.exchangeMoneyOut)} out`}
            />
            <KpiTile
              label="Net exchange money"
              value={money(t.exchangeMoneyIn - t.exchangeMoneyOut)}
              hint="Collected minus paid back"
            />
          </KpiGrid>
          <Section title="Most returned by customers">
            <ShareList
              rows={data.mostReturned}
              label={(r) => r.name}
              value={(r) => r.value}
              detail={(r) => `${num(r.units)} units`}
              empty="No customer returns."
            />
          </Section>
          <Section
            title="Customer returns"
            description={`${num(data.salesReturns.length)} in this period`}
          >
            <ReportTable<ReturnRow>
              rows={data.salesReturns}
              rowKey={(r) => r.id}
              empty="No customer returns."
              columns={returnColumns("salesreturn", "Customer", {
                goods: t.salesReturnGoods,
                money: t.refundedToCustomers,
                units: sum(data.salesReturns, "units"),
              })}
            />
          </Section>
          <Section
            title="Returns to suppliers"
            description={`${num(data.purchaseReturns.length)} in this period`}
          >
            <ReportTable<ReturnRow>
              rows={data.purchaseReturns}
              rowKey={(r) => r.id}
              empty="No returns to suppliers."
              columns={returnColumns("purchasereturn", "Supplier", {
                goods: t.purchaseReturnGoods,
                money: t.refundedBySuppliers,
                units: sum(data.purchaseReturns, "units"),
              })}
            />
          </Section>
          <Section
            title="Exchanges"
            description={`${num(data.exchanges.length)} in this period`}
          >
            <ReportTable<Data["exchanges"][number]>
              rows={data.exchanges}
              rowKey={(r) => r.id}
              empty="No exchanges."
              columns={[
                {
                  key: "no",
                  header: "Exchange",
                  render: (r) => (
                    <DocLink href={`/exchange/${r.id}`}>{r.number}</DocLink>
                  ),
                },
                { key: "date", header: "Date", render: (r) => day(r.date) },
                {
                  key: "against",
                  header: "Sale",
                  render: (r) => (
                    <span className="font-mono text-xs">{r.against}</span>
                  ),
                  hideOnMobile: true,
                },
                { key: "party", header: "Customer", render: (r) => r.party },
                {
                  key: "swapped",
                  header: "Items swapped",
                  align: "right",
                  render: (r) => num(r.swapped),
                  hideOnMobile: true,
                },
                {
                  key: "in",
                  header: "Money in",
                  align: "right",
                  render: (r) => money(r.moneyIn),
                  total: money(t.exchangeMoneyIn),
                },
                {
                  key: "out",
                  header: "Money out",
                  align: "right",
                  render: (r) => money(r.moneyOut),
                  total: money(t.exchangeMoneyOut),
                },
              ]}
            />
          </Section>
        </>
      ) : null}
    </ReportLayout>
  );
}
