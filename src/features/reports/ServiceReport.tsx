"use client";

import { Badge } from "@/components/ui";
import { usePeriodParam } from "@/components/patterns/PeriodPicker";
import {
  KpiGrid,
  KpiTile,
  ReportLayout,
  ReportTable,
  Section,
  TrendChart,
} from "@/components/patterns/Report";
import { statusTone } from "@/lib/statusTone";
import { useServiceReportQuery, type ServiceReport as Data } from "./api";
import { DocLink, ShareList, day, money, num, twoCol } from "./parts";

export function ServiceReport() {
  const { period, setPeriod } = usePeriodParam();
  const { data, isFetching, isError, refetch } = useServiceReportQuery(period);
  const t = data?.totals;

  return (
    <ReportLayout
      title="Service report"
      description="Repair tickets opened, finished and charged."
      period={period}
      onPeriodChange={setPeriod}
      loading={isFetching && !data}
      error={isError}
      onRetry={refetch}
    >
      {data && t ? (
        <>
          <KpiGrid>
            <KpiTile label="Tickets opened" value={num(t.tickets)} />
            <KpiTile
              label="Completed"
              value={num(t.completed)}
              hint={
                t.tickets
                  ? `${Math.round((t.completed / t.tickets) * 100)}% of tickets`
                  : undefined
              }
            />
            <KpiTile label="Still open" value={num(t.open)} />
            <KpiTile
              label="Charged"
              value={money(t.charged)}
              hint={`${money(t.chargedCompleted)} on completed tickets`}
            />
          </KpiGrid>
          <Section title="Tickets opened by day">
            <div className="p-4">
              <TrendChart
                data={data.byDay}
                bar={{ key: "value", label: "Tickets" }}
                money={false}
              />
            </div>
          </Section>
          <div className={twoCol}>
            <Section title="By status">
              <ShareList
                rows={data.byStatus}
                label={(r) => r.status}
                value={(r) => r.tickets}
                format={num}
                detail={(r) => money(r.amount)}
                empty="No tickets."
              />
            </Section>
            <Section title="By technician">
              <ShareList
                rows={data.byTechnician}
                label={(r) => r.name}
                value={(r) => r.tickets}
                format={num}
                detail={(r) => money(r.amount)}
                empty="No tickets."
              />
            </Section>
          </div>
          <Section
            title="Tickets"
            description={`${num(data.rows.length)} in this period`}
          >
            <ReportTable<Data["rows"][number]>
              rows={data.rows}
              rowKey={(r) => r.id}
              empty="No tickets in this period."
              columns={[
                {
                  key: "no",
                  header: "Ticket",
                  render: (r) => (
                    <DocLink href={`/service/${r.id}`}>{r.number}</DocLink>
                  ),
                },
                { key: "date", header: "Date", render: (r) => day(r.date) },
                { key: "item", header: "Item", render: (r) => r.item },
                {
                  key: "customer",
                  header: "Customer",
                  render: (r) => r.customer,
                  hideOnMobile: true,
                },
                {
                  key: "tech",
                  header: "Technician",
                  render: (r) => r.technician,
                  hideOnMobile: true,
                },
                {
                  key: "status",
                  header: "Status",
                  render: (r) => (
                    <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                  ),
                },
                {
                  key: "cost",
                  header: "Charge",
                  align: "right",
                  render: (r) => money(r.cost),
                  total: money(t.charged),
                },
              ]}
            />
          </Section>
        </>
      ) : null}
    </ReportLayout>
  );
}
