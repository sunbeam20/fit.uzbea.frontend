"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRight, HandCoins, Package, PackagePlus, ReceiptText, Store, Truck, Wrench } from "lucide-react";
import { Badge, Card, EmptyState, ErrorBlock, Money, PageHeader, Skeleton, StatTile } from "@/components/ui";
import { useSession } from "@/components/shell/useSession";
import { dhakaDayKey, formatDate, formatMoney, formatNumber, formatShortDay } from "@/lib/format";
import { statusTone } from "@/lib/statusTone";
import { useGetDashboardMetricsQuery } from "@/state/api";

/** Spec §6.11: live totals, recent activity and quick links. */
export function Dashboard() {
  const { data, isLoading, isError, refetch } = useGetDashboardMetricsQuery();
  const { user, allowed } = useSession();

  const totals = data?.totals;
  const due = Math.max(0, (totals?.salesAmount ?? 0) - (totals?.salesPaid ?? 0));

  // Recent sales grouped by Dhaka day for the chart (oldest → newest).
  const salesByDay = useMemo(() => {
    const days = new Map<string, number>();
    for (const sale of data?.saleSummary ?? []) {
      const key = dhakaDayKey(sale.createdAt);
      days.set(key, (days.get(key) ?? 0) + Number(sale.totalAmount || 0));
    }
    return [...days.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([day, amount]) => ({ day, amount }));
  }, [data?.saleSummary]);

  const quickActions = [
    { href: "/pos", label: "Open POS", icon: Store, show: allowed("salesWrite") },
    { href: "/sale", label: "Sales", icon: ReceiptText, show: true },
    { href: "/product", label: "Products", icon: Package, show: true },
    { href: "/purchase", label: "Purchases", icon: PackagePlus, show: true },
  ].filter((a) => a.show);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={`Good to see you${user?.name ? `, ${user.name.split(" ")[0]}` : ""}`} description="Here's how the shop is doing." />

      {isError ? (
        <ErrorBlock title="Couldn't load the dashboard" description="Check your connection and try again." onRetry={refetch} />
      ) : (
        <>
          <section aria-label="Totals" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {isLoading || !totals ? (
              Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[6.5rem]" />)
            ) : (
              <>
                <StatTile label="Sales" value={formatMoney(totals.salesAmount)} hint={`${formatNumber(totals.salesCount)} invoices`} icon={<ReceiptText className="h-4 w-4" />} />
                <StatTile
                  label="Due from customers"
                  value={<span className={due > 0 ? "text-[var(--warning)]" : undefined}>{formatMoney(due)}</span>}
                  hint={`${formatMoney(totals.salesPaid)} collected`}
                  icon={<HandCoins className="h-4 w-4" />}
                />
                <StatTile label="Purchases" value={formatMoney(totals.purchasesAmount)} hint={`${formatNumber(totals.purchasesCount)} purchases`} icon={<Truck className="h-4 w-4" />} />
                <StatTile label="Service" value={formatMoney(totals.servicesAmount)} hint={`${formatNumber(totals.servicesCount)} tickets`} icon={<Wrench className="h-4 w-4" />} />
              </>
            )}
          </section>

          <section aria-label="Quick actions" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
            <Card title="Recent sales" description="Last 10 invoices, by day" className="xl:col-span-3">
              {isLoading ? (
                <Skeleton className="h-56" />
              ) : salesByDay.length === 0 ? (
                <EmptyState title="No sales yet" description="Sales from the POS show up here." />
              ) : (
                <div className="h-56" role="img" aria-label="Bar chart of recent sales by day">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={salesByDay} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                      <CartesianGrid vertical={false} stroke="var(--border)" />
                      <XAxis dataKey="day" tickFormatter={formatShortDay} tick={{ fill: "var(--text-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tickFormatter={(v) => formatNumber(v)} tick={{ fill: "var(--text-muted)", fontSize: 12 }} axisLine={false} tickLine={false} width={64} />
                      <Tooltip
                        cursor={{ fill: "var(--bg-muted)" }}
                        formatter={(v: number) => [formatMoney(v), "Sales"]}
                        labelFormatter={(d: string) => formatDate(d)}
                        contentStyle={{ background: "var(--surface-elevated)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text)" }}
                      />
                      <Bar dataKey="amount" fill="var(--accent)" radius={[4, 4, 0, 0]} maxBarSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card
              title="Stock levels"
              description="Products with the most units on hand"
              className="xl:col-span-2"
              actions={
                <Link href="/product" className="text-xs font-medium text-[var(--accent)] hover:underline">
                  All products
                </Link>
              }
              bodyClassName="p-0"
            >
              {isLoading ? (
                <div className="p-4"><Skeleton className="h-48" /></div>
              ) : (
                <ul className="divide-y divide-[var(--border)]">
                  {(data?.popularProducts ?? []).map((p) => (
                    <li key={p.id}>
                      <Link href={`/product/${p.id}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-[var(--bg-muted)]">
                        <span className="min-w-0 truncate text-[var(--text)]">{p.name}</span>
                        <span className="shrink-0 tabular-nums text-[var(--text-muted)]">{formatNumber(p.quantity)} in stock</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <RecentList
              title="Latest sales"
              href="/sale"
              loading={isLoading}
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
              loading={isLoading}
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

type Row = { key: number; href: string; code: string; date?: string; amount: React.ReactNode; status: string };

function RecentList({ title, href, rows, loading }: { title: string; href: string; rows: Row[]; loading: boolean }) {
  return (
    <Card
      title={title}
      bodyClassName="p-0"
      actions={
        <Link href={href} className="text-xs font-medium text-[var(--accent)] hover:underline">
          View all
        </Link>
      }
    >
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
