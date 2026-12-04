"use client";

import { Badge } from "@/components/ui";
import {
  KpiGrid,
  KpiTile,
  ReportLayout,
  ReportTable,
  Section,
} from "@/components/patterns/Report";
import { useDuesReportQuery, type DuesSide } from "./api";
import { DocLink, ShareList, day, money, num, twoCol } from "./parts";

function Side({
  side,
  kind,
}: {
  side: DuesSide;
  kind: "receivable" | "payable";
}) {
  const isSale = kind === "receivable";
  return (
    <>
      <div className={twoCol}>
        <Section title="By age" description="Days past the due date">
          <ShareList
            rows={side.byBucket}
            label={(r) => r.bucket}
            value={(r) => r.amount}
            detail={(r) => `${num(r.count)} open`}
            limit={6}
          />
        </Section>
        <Section title={isSale ? "By customer" : "By supplier"}>
          <ShareList
            rows={side.byParty}
            label={(r) => r.name}
            value={(r) => r.amount}
            detail={(r) =>
              r.overdue ? `${money(r.overdue)} overdue` : `${num(r.count)} open`
            }
            empty="Nothing outstanding."
          />
        </Section>
      </div>
      <Section
        title={isSale ? "Unpaid invoices" : "Unpaid purchases"}
        description={`${num(side.rows.length)} open`}
      >
        <ReportTable<DuesSide["rows"][number]>
          rows={side.rows}
          rowKey={(r) => r.id}
          empty="Nothing outstanding."
          columns={[
            {
              key: "no",
              header: isSale ? "Invoice" : "Purchase",
              render: (r) => (
                <DocLink href={`/${isSale ? "sale" : "purchase"}/${r.id}`}>
                  {r.number}
                </DocLink>
              ),
            },
            {
              key: "party",
              header: isSale ? "Customer" : "Supplier",
              render: (r) => r.party.name,
            },
            {
              key: "phone",
              header: "Phone",
              render: (r) => r.party.phone ?? "—",
              hideOnMobile: true,
            },
            {
              key: "date",
              header: "Date",
              render: (r) => day(r.date),
              hideOnMobile: true,
            },
            { key: "dueDate", header: "Due", render: (r) => day(r.dueDate) },
            {
              key: "age",
              header: "Age",
              render: (r) =>
                r.daysOverdue > 0 ? (
                  <Badge tone={r.daysOverdue > 30 ? "danger" : "warning"}>
                    {r.daysOverdue} days late
                  </Badge>
                ) : (
                  <Badge>Not yet due</Badge>
                ),
            },
            {
              key: "amount",
              header: "Outstanding",
              align: "right",
              render: (r) => money(r.amount),
              total: money(side.total),
            },
          ]}
        />
      </Section>
    </>
  );
}

export function DuesReport() {
  const { data, isFetching, isError, refetch } = useDuesReportQuery();
  return (
    <ReportLayout
      title="Dues report"
      description="Money customers owe the shop and money the shop owes suppliers."
      asOf={data?.asOf}
      loading={isFetching && !data}
      error={isError}
      onRetry={refetch}
    >
      {data ? (
        <>
          <KpiGrid>
            <KpiTile
              label="Customers owe"
              value={money(data.receivable.total)}
              hint={`${num(data.receivable.count)} invoices`}
            />
            <KpiTile
              label="Overdue from customers"
              value={
                <span
                  className={
                    data.receivable.overdue > 0
                      ? "text-[var(--danger)]"
                      : undefined
                  }
                >
                  {money(data.receivable.overdue)}
                </span>
              }
            />
            <KpiTile
              label="We owe suppliers"
              value={money(data.payable.total)}
              hint={`${num(data.payable.count)} purchases`}
            />
            <KpiTile
              label="Overdue to suppliers"
              value={
                <span
                  className={
                    data.payable.overdue > 0
                      ? "text-[var(--danger)]"
                      : undefined
                  }
                >
                  {money(data.payable.overdue)}
                </span>
              }
            />
          </KpiGrid>
          <h2 className="text-base font-semibold text-[var(--text)]">
            Receivable: customers
          </h2>
          <Side side={data.receivable} kind="receivable" />
          <h2 className="text-base font-semibold text-[var(--text)] print:break-before-page">
            Payable: suppliers
          </h2>
          <Side side={data.payable} kind="payable" />
        </>
      ) : null}
    </ReportLayout>
  );
}
