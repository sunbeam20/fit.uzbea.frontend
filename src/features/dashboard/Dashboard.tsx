"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle, ArrowRight, BarChart3, HandCoins, Package, PackagePlus, ReceiptText, Store, Wallet } from "lucide-react";
import { Badge, Card, EmptyState, ErrorBlock, Money, PageHeader, Skeleton } from "@/components/ui";
import { PeriodPicker, usePeriodParam } from "@/components/patterns/PeriodPicker";
import { KpiTile, TrendChart } from "@/components/patterns/Report";
import { useSession } from "@/components/shell/useSession";
import { paymentMethodLabel } from "@/features/sales/api";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";
import { statusTone } from "@/lib/statusTone";
import { useDashboardMetricsQuery } from "./api";

/** Spec §6.11, extended: period KPIs vs the period before, trend, top sellers, low stock, dues and payment mix. */
export function Dashboard() {
  const { period, setPeriod } = usePeriodParam();
  const { data, isLoading, isFetching, isError, refetch } = useDashboardMetricsQuery(period);
  const { user, allowed } = useSession();
  const canReports = allowed("reportsView");
  const profit = data?.canSeeProfit ?? false;
  const k = data?.kpis;
  const loading = isLoading || !data;
  const reportLink = (slug: string) => (canReports ? `/reports/${slug}?from=${period.from}&to=${period.to}` : undefined);

  const quickActions = [
    { href: "/pos", label: "Open POS", icon: Store, show: allowed("salesWrite") },
    { href: "/sale", label: "Sales", icon: ReceiptText, show: true },
    { href: "/product", label: "Products", icon: Package, show: true },
    { href: "/purchase/new", label: "New purchase", icon: PackagePlus, show: allowed("purchaseWrite") },
    { href: "/reports", label: "Reports", icon: BarChart3, show: canReports },
  ].filter((a) => a.show);

  const mixTotal = (data?.paymentMix ?? []).reduce((a, m) => a + m.amount, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`Good to see you${user?.name ? `, ${user.name.split(" ")[0]}` : ""}`}
        description="Here's how the shop is doing."
        actions={<PeriodPicker value={period} onChange={setPeriod} />}
      />

      {isError ? (
        <ErrorBlock title="Couldn't load the dashboard" description="Check your connection and try again." onRetry={refetch} />
      ) : (
        <>
          <section aria-label="Key figures" aria-busy={isFetching} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {loading || !k ? (
              Array.from({ length: profit || canReports ? 8 : 4 }, (_, i) => <Skeleton key={i} className="h-[6.5rem]" />)
            ) : (
              <>
                <KpiTile label="Sales" kpi={k.sales} icon={<ReceiptText className="h-4 w-4" />} />
                <KpiTile label="Invoices" kpi={k.invoices} format="number" />
                <KpiTile label="Average invoice" kpi={k.averageInvoice} />
                <KpiTile label="Collected" kpi={k.collected} icon={<HandCoins className="h-4 w-4" />} />
                {profit && k.grossProfit ? (
                  <>
                    <KpiTile label="Gross profit" kpi={k.grossProfit} />
                    <KpiTile label="Gross margin" kpi={k.grossMargin} format="percent" />
                    <KpiTile label="Expenses" kpi={k.expenses} goodWhen="down" icon={<Wallet className="h-4 w-4" />} />
                    <KpiTile label="Net profit" kpi={k.netProfit} />
                  </>
                ) : null}
              </>
            )}
          </section>
          {data && profit && data.unknownCostUnits > 0 ? (
            <p className="-mt-3 flex items-center gap-2 text-xs text-[var(--warning)]">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden /> {data.unknownCostUnits} units sold have no purchase record, so profit may be overstated.
            </p>
          ) : null}

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <Card
              title={profit ? "Sales and gross profit" : "Sales"}
              description="By day"
              className="xl:col-span-2"
              actions={<CardLink href={reportLink(profit ? "profit" : "sales")}>Full report</CardLink>}
            >
              {loading ? (
                <Skeleton className="h-60" />
              ) : data.trend.every((d) => !d.sales) ? (
                <EmptyState title="No sales in this period" description="Pick a longer period, or sell something from the POS." />
              ) : (
                <TrendChart data={data.trend} bar={{ key: "sales", label: "Sales" }} line={profit ? { key: "profit", label: "Gross profit" } : undefined} />
              )}
            </Card>

            <Card title="Dues" description="Open now, whatever the period" bodyClassName="p-0" actions={<CardLink href={canReports ? "/reports/dues" : undefined}>Details</CardLink>}>
              {loading ? (
                <div className="p-4"><Skeleton className="h-40" /></div>
              ) : (
                <dl className="divide-y divide-[var(--border)] text-sm">
                  <DueRow label="Customers owe us" total={data.dues.receivable.total} overdue={data.dues.receivable.overdue} count={data.dues.receivable.count} noun="invoice" />
                  <DueRow label="We owe suppliers" total={data.dues.payable.total} overdue={data.dues.payable.overdue} count={data.dues.payable.count} noun="purchase" />
                </dl>
              )}
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card title="Top sellers" description="By revenue in this period" bodyClassName="p-0" actions={<CardLink href={reportLink("sales")}>All</CardLink>}>
              {loading ? (
                <div className="p-4"><Skeleton className="h-48" /></div>
              ) : data.topProducts.length === 0 ? (
                <EmptyState title="No sales in this period" />
              ) : (
                <ul className="divide-y divide-[var(--border)]">
                  {data.topProducts.map((p, i) => (
                    <li key={p.productId}>
                      <Link href={`/product/${p.productId}`} className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-[var(--bg-muted)]">
                        <span className="w-4 shrink-0 text-xs tabular-nums text-[var(--text-subtle)]">{i + 1}</span>
                        <span className="min-w-0 flex-1 truncate text-[var(--text)]">{p.name}</span>
                        <span className="shrink-0 text-right">
                          <span className="block tabular-nums font-medium text-[var(--text)]">{formatMoney(p.revenue)}</span>
                          <span className="block text-xs text-[var(--text-muted)]">{formatNumber(p.units)} sold</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card
              title="Low stock"
              description={data ? `${data.lowStock.threshold} or fewer on hand` : undefined}
              bodyClassName="p-0"
              actions={<CardLink href={canReports ? "/reports/stock" : "/product"}>All</CardLink>}
            >
              {loading ? (
                <div className="p-4"><Skeleton className="h-48" /></div>
              ) : data.lowStock.products.length === 0 ? (
                <EmptyState title="Everything is well stocked" />
              ) : (
                <ul className="divide-y divide-[var(--border)]">
                  {data.lowStock.products.map((p) => (
                    <li key={p.id}>
                      <Link href={`/product/${p.id}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-[var(--bg-muted)]">
                        <span className="min-w-0">
                          <span className="block truncate text-[var(--text)]">{p.name}</span>
                          <span className="block font-mono text-xs text-[var(--text-muted)]">{p.productCode}</span>
                        </span>
                        <Badge tone={p.quantity <= 0 ? "danger" : "warning"}>{p.quantity <= 0 ? "Out" : `${formatNumber(p.quantity)} left`}</Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title="How customers paid" description="Money collected in this period">
              {loading ? (
                <Skeleton className="h-48" />
              ) : data.paymentMix.length === 0 ? (
                <EmptyState title="No payments in this period" />
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="flex h-3 overflow-hidden rounded-full bg-[var(--bg-muted)]" role="img" aria-label="Share of money collected by payment method">
                    {data.paymentMix.map((m, i) => (
                      <span key={m.method} style={{ width: `${(m.amount / (mixTotal || 1)) * 100}%`, background: MIX_COLORS[i % MIX_COLORS.length] }} />
                    ))}
                  </div>
                  <ul className="flex flex-col gap-2 text-sm">
                    {data.paymentMix.map((m, i) => (
                      <li key={m.method} className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: MIX_COLORS[i % MIX_COLORS.length] }} aria-hidden />
                        <span className="flex-1 text-[var(--text)]">{m.method === "unknown" ? "Not recorded" : paymentMethodLabel(m.method)}</span>
                        <span className="tabular-nums text-[var(--text-muted)]">{Math.round((m.amount / (mixTotal || 1)) * 100)}%</span>
                        <span className="w-24 text-right tabular-nums font-medium text-[var(--text)]">{formatMoney(m.amount)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          </div>

          <section aria-label="Quick actions" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            {quickActions.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="ui-surface group flex items-center gap-3 px-4 py-3 text-sm font-medium text-[var(--text)] transition-colors hover:border-[var(--accent)]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius)] bg-[var(--accent-muted)] text-[var(--accent)]">
                  <Icon className="h-4 w-4" />
                </span>
                {label}
                <ArrowRight className="ml-auto h-4 w-4 text-[var(--text-subtle)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
              </Link>
            ))}
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <RecentList
              title="Latest sales"
              href="/sale"
              loading={loading}
              rows={(data?.saleSummary ?? []).slice(0, 6).map((s) => ({
                key: s.id,
                href: `/sale/${s.id}`,
                code: s.saleNo,
                date: s.createdAt,
                amount: <Money value={s.totalAmount} />,
                status: s.status,
              }))}
            />
            <RecentList
              title="Latest purchases"
              href="/purchase"
              loading={loading}
              rows={(data?.purchaseSummary ?? []).slice(0, 6).map((p) => {
                const owed = Number(p.totalAmount) - Number(p.totalPaid);
                return {
                  key: p.id,
                  href: `/purchase/${p.id}`,
                  code: p.purchaseNo,
                  date: p.createdAt,
                  amount: <Money value={p.totalAmount} />,
                  status: owed > 0 ? "pending" : "paid",
                };
              })}
            />
          </div>
        </>
      )}
    </div>
  );
}

const MIX_COLORS = ["var(--accent)", "var(--success)", "var(--warning)", "var(--info)", "var(--text-subtle)"];

function CardLink({ href, children }: { href?: string; children: ReactNode }) {
  if (!href) return null;
  return (
    <Link href={href} className="text-xs font-medium text-[var(--accent)] hover:underline">
      {children}
    </Link>
  );
}

function DueRow({ label, total, overdue, count, noun }: { label: string; total: number; overdue: number; count: number; noun: string }) {
  return (
    <div className="flex flex-col gap-1 px-4 py-4">
      <dt className="text-xs font-medium text-[var(--text-muted)]">{label}</dt>
      <dd className="text-xl font-semibold tabular-nums text-[var(--text)]">{formatMoney(total)}</dd>
      <dd className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
        <span>{formatNumber(count)} open {noun}{count === 1 ? "" : "s"}</span>
        {overdue > 0 ? <Badge tone="danger">{formatMoney(overdue)} overdue</Badge> : count > 0 ? <Badge tone="success">None overdue</Badge> : null}
      </dd>
    </div>
  );
}

type Row = { key: number; href: string; code: string; date?: string; amount: ReactNode; status: string };

function RecentList({ title, href, rows, loading }: { title: string; href: string; rows: Row[]; loading: boolean }) {
  return (
    <Card title={title} description="Most recent, any date" bodyClassName="p-0" actions={<CardLink href={href}>View all</CardLink>}>
      {loading ? (
        <div className="p-4"><Skeleton className="h-40" /></div>
      ) : rows.length === 0 ? (
        <EmptyState title="Nothing here yet" />
      ) : (
        <ul className="divide-y divide-[var(--border)]">
          {rows.map((row) => (
            <li key={row.key}>
              <Link href={row.href} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-4 py-2.5 text-sm hover:bg-[var(--bg-muted)]">
                <span className="min-w-0">
                  <span className="block truncate font-mono text-xs text-[var(--accent)]">{row.code}</span>
                  <span className="block text-xs text-[var(--text-muted)]">{formatDate(row.date)}</span>
                </span>
                {row.amount}
                <Badge tone={statusTone(row.status)}>{row.status}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
