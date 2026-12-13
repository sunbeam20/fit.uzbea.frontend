"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Info, Printer } from "lucide-react";
import { Area, Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BrandMark } from "@/components/brand/BrandMark";
import { Button, Card, ErrorBlock, Skeleton, cn } from "@/components/ui";
import { formatDate, formatDateTime, formatMoney, formatNumber, formatShortDay } from "@/lib/format";
import { PeriodPicker, type PeriodValue } from "./PeriodPicker";

// ------------------------------------------------------------ KPI tile

export type Kpi = { value: number; previous?: number; change?: number | null };

/** Figure with an optional "vs previous period" change. `goodWhen` says which direction is good. */
export function KpiTile({
  label,
  value,
  kpi,
  format = "money",
  goodWhen = "up",
  hint,
  icon,
}: {
  label: string;
  value?: ReactNode;
  kpi?: Kpi | null;
  format?: "money" | "number" | "percent";
  goodWhen?: "up" | "down";
  hint?: ReactNode;
  icon?: ReactNode;
}) {
  const show = (n: number) => (format === "money" ? formatMoney(n) : format === "percent" ? `${n}%` : formatNumber(n));
  const change = kpi?.change;
  const good = change == null || change === 0 ? null : (change > 0) === (goodWhen === "up");
  return (
    <div className="ui-surface flex min-w-0 flex-col gap-1 p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-[var(--text-muted)]">{label}</p>
        {icon ? <span className="rounded-[var(--radius)] bg-[var(--accent-muted)] p-1.5 text-[var(--accent)] print:hidden">{icon}</span> : null}
      </div>
      <p className="truncate text-xl font-semibold tabular-nums text-[var(--text)] sm:text-2xl">{value ?? (kpi ? show(kpi.value) : "—")}</p>
      {kpi && kpi.previous !== undefined ? (
        <p className="flex flex-wrap items-center gap-1 text-xs text-[var(--text-muted)]">
          {change == null ? (
            <span>{kpi.value ? "Nothing in the period before" : "None in either period"}</span>
          ) : change === 0 ? (
            <span>No change</span>
          ) : (
            <span className={cn("inline-flex items-center gap-0.5 font-medium", good ? "text-[var(--success)]" : "text-[var(--danger)]")}>
              {change > 0 ? <ArrowUpRight className="h-3.5 w-3.5" aria-hidden /> : <ArrowDownRight className="h-3.5 w-3.5" aria-hidden />}
              {Math.abs(change)}%
              <span className="sr-only">{change > 0 ? "up" : "down"}</span>
            </span>
          )}
          {change != null ? <span>vs {show(kpi.previous)} before</span> : null}
        </p>
      ) : hint ? (
        <p className="text-xs text-[var(--text-muted)]">{hint}</p>
      ) : null}
    </div>
  );
}

// ------------------------------------------------------------ table

export type ReportColumn<T> = {
  key: string;
  header: string;
  align?: "right";
  render: (row: T) => ReactNode;
  /** Shown in the totals row. */
  total?: ReactNode;
  hideOnMobile?: boolean;
};

/** Full table (no paging, so printing shows every row) with an optional totals row. */
export function ReportTable<T>({ columns, rows, rowKey, empty = "Nothing in this period.", maxRows }: { columns: ReportColumn<T>[]; rows: T[]; rowKey: (row: T, i: number) => string | number; empty?: string; maxRows?: number }) {
  const hasTotals = columns.some((c) => c.total !== undefined);
  const shown = maxRows ? rows.slice(0, maxRows) : rows;
  if (rows.length === 0) return <p className="px-4 py-8 text-center text-sm text-[var(--text-muted)]">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="ui-table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={cn(c.align === "right" && "text-right", c.hideOnMobile && "hidden md:table-cell print:table-cell")}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shown.map((row, i) => (
            <tr key={rowKey(row, i)} className="break-inside-avoid">
              {columns.map((c) => (
                <td key={c.key} className={cn(c.align === "right" && "text-right tabular-nums", c.hideOnMobile && "hidden md:table-cell print:table-cell")}>
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {hasTotals ? (
          <tfoot>
            <tr className="font-semibold">
              {columns.map((c, i) => (
                <td key={c.key} className={cn("border-t-2 border-[var(--border-strong)]", c.align === "right" && "text-right tabular-nums", c.hideOnMobile && "hidden md:table-cell print:table-cell")}>
                  {c.total ?? (i === 0 ? "Total" : "")}
                </td>
              ))}
            </tr>
          </tfoot>
        ) : null}
      </table>
      {maxRows && rows.length > maxRows ? (
        <p className="px-4 py-2 text-xs text-[var(--text-muted)]">Showing the top {maxRows} of {rows.length}.</p>
      ) : null}
    </div>
  );
}

// ------------------------------------------------------------ chart

/** Daily bars (and an optional line) over the period. */
export function TrendChart({
  data,
  bar,
  line,
  money = true,
  height = 240,
}: {
  data: { day: string; [k: string]: number | string }[];
  bar: { key: string; label: string };
  line?: { key: string; label: string };
  money?: boolean;
  height?: number;
}) {
  const fmt = (v: number) => (money ? formatMoney(v) : formatNumber(v));
  const sparse = data.length > 45;
  return (
    <div style={{ height }} role="img" aria-label={`${bar.label}${line ? ` and ${line.label}` : ""} by day`}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="day" tickFormatter={formatShortDay} tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={16} />
          <YAxis tickFormatter={(v) => formatNumber(v)} tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} width={60} />
          <Tooltip
            cursor={{ fill: "var(--bg-muted)" }}
            formatter={(v: number, name: string) => [fmt(v), name]}
            labelFormatter={(d: string) => formatDate(d)}
            contentStyle={{ background: "var(--surface-elevated)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text)" }}
          />
          {sparse ? (
            <Area type="monotone" dataKey={bar.key} name={bar.label} stroke="var(--accent)" fill="var(--accent-muted)" strokeWidth={2} isAnimationActive={false} />
          ) : (
            <Bar dataKey={bar.key} name={bar.label} fill="var(--accent)" radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={false} />
          )}
          {line ? <Line type="monotone" dataKey={line.key} name={line.label} stroke="var(--success)" strokeWidth={2} dot={false} isAnimationActive={false} /> : null}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

// ------------------------------------------------------------ layout

/**
 * Report page: title, period picker and filters, Print; on paper a header
 * with the shop, report name, period and when it was printed.
 */
export function ReportLayout({
  title,
  description,
  period,
  onPeriodChange,
  asOf,
  filters,
  note,
  loading,
  error,
  onRetry,
  children,
}: {
  title: string;
  description: string;
  period?: PeriodValue;
  onPeriodChange?: (p: PeriodValue) => void;
  /** Point-in-time reports (stock, dues) show "as of" instead of a period. */
  asOf?: string;
  filters?: ReactNode;
  note?: ReactNode;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  children: ReactNode;
}) {
  const asOfText = asOf ? (asOf.length === 10 ? formatDate(asOf) : formatDateTime(asOf)) : null;
  const periodText = period ? (period.from === period.to ? formatDate(period.from) : `${formatDate(period.from)} – ${formatDate(period.to)}`) : null;
  return (
    <div className="flex flex-col gap-5">
      <Link href="/reports" className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text)] print:hidden">
        <ArrowLeft className="h-4 w-4" /> Reports
      </Link>

      {/* Paper header */}
      <div className="hidden items-start justify-between border-b border-[var(--border)] pb-3 print:flex">
        <div>
          <BrandMark size="sm" showWordmark />
          <p className="mt-2 text-lg font-semibold">{title}</p>
          <p className="text-sm">{periodText ?? (asOfText ? `As of ${asOfText}` : "")}</p>
        </div>
        <p className="text-xs text-[var(--text-muted)]">Printed {formatDateTime(new Date())}</p>
      </div>

      <header className="flex flex-col gap-3 print:hidden">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-[var(--text)]">{title}</h1>
            <p className="mt-0.5 text-sm text-[var(--text-muted)]">{description}</p>
          </div>
          <Button variant="secondary" onClick={() => window.print()} disabled={loading || error}>
            <Printer className="h-4 w-4" /> Print / PDF
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {period && onPeriodChange ? <PeriodPicker value={period} onChange={onPeriodChange} /> : null}
          {asOfText ? <span className="text-sm text-[var(--text-muted)]">As of {asOfText}</span> : null}
          {filters}
        </div>
      </header>

      {note ? (
        <p className="flex items-start gap-2 rounded-[var(--radius)] bg-[var(--info-muted)] px-3 py-2 text-xs text-[var(--info)]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> <span>{note}</span>
        </p>
      ) : null}

      {error ? (
        <ErrorBlock title={`Couldn't load the ${title.toLowerCase()}`} description="Check your connection and try again." onRetry={onRetry} />
      ) : loading ? (
        <div className="flex flex-col gap-4" aria-busy="true">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>
          <Skeleton className="h-64" />
          <Skeleton className="h-80" />
        </div>
      ) : (
        children
      )}
    </div>
  );
}

export function KpiGrid({ children }: { children: ReactNode }) {
  return <section aria-label="Summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4 print:grid-cols-4">{children}</section>;
}

export function Section({ title, description, children, className, actions }: { title: string; description?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <Card title={title} description={description} actions={actions} bodyClassName="p-0" className={cn("break-inside-avoid-page", className)}>
      {children}
    </Card>
  );
}

/** Report index card. */
export function ReportCard({ href, title, description, icon }: { href: string; title: string; description: string; icon: ReactNode }) {
  return (
    <Link href={href} className="ui-surface group flex items-start gap-3 p-4 transition-colors hover:border-[var(--accent)]">
      <span className="rounded-[var(--radius)] bg-[var(--accent-muted)] p-2 text-[var(--accent)]">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2 font-medium text-[var(--text)]">
          {title} <ArrowRight className="h-4 w-4 text-[var(--text-subtle)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
        </span>
        <span className="mt-1 block text-sm text-[var(--text-muted)]">{description}</span>
      </span>
    </Link>
  );
}
