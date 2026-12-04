"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, Printer } from "lucide-react";
import { Badge, Button, Card, EmptyState, ErrorBlock, Skeleton } from "@/components/ui";
import { statusTone } from "@/lib/statusTone";

export type Metric = { label: string; value: ReactNode };
export type MetaRow = { label: string; value: ReactNode };

/**
 * Spec §9 detail pattern: back + title + status, actions (Edit / Print /
 * Delete…), a metric strip, line items first, and a meta side panel that
 * stacks under the items on mobile. Chrome is hidden when printing.
 */
export function DetailPage({
  backHref,
  backLabel,
  title,
  subtitle,
  status,
  actions,
  printable = true,
  metrics,
  children,
  aside,
  loading,
  error,
  notFound,
  onRetry,
}: {
  backHref: string;
  backLabel: string;
  title: ReactNode;
  subtitle?: ReactNode;
  status?: string | null;
  actions?: ReactNode;
  printable?: boolean;
  metrics?: Metric[];
  children?: ReactNode;
  aside?: ReactNode;
  loading?: boolean;
  error?: boolean;
  notFound?: boolean;
  onRetry?: () => void;
}) {
  const back = (
    <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text)] print:hidden">
      <ArrowLeft className="h-4 w-4" /> {backLabel}
    </Link>
  );

  if (loading) {
    return (
      <div className="flex flex-col gap-5" aria-busy="true">
        {back}
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-20" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-72 lg:col-span-2" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }
  if (notFound) {
    return (
      <div className="flex flex-col gap-5">
        {back}
        <EmptyState title="Not found" description="It may have been deleted, or the link is wrong." />
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex flex-col gap-5">
        {back}
        <ErrorBlock title="Couldn't load this record" description="Check your connection and try again." onRetry={onRetry} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {back}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-mono text-xl font-semibold tracking-tight text-[var(--text)]">{title}</h1>
            {status ? <Badge tone={statusTone(status)}>{status}</Badge> : null}
          </div>
          {subtitle ? <p className="mt-1 text-sm text-[var(--text-muted)]">{subtitle}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {actions}
          {printable ? (
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print
            </Button>
          ) : null}
        </div>
      </header>

      {metrics?.length ? (
        <section aria-label="Figures" className="ui-surface grid grid-cols-2 divide-[var(--border)] sm:grid-cols-4 sm:divide-x">
          {metrics.map((m) => (
            <div key={m.label} className="px-4 py-3">
              <p className="text-xs text-[var(--text-muted)]">{m.label}</p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--text)]">{m.value}</p>
            </div>
          ))}
        </section>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">{children}</div>
        {aside ? <aside className="flex min-w-0 flex-col gap-4">{aside}</aside> : null}
      </div>
    </div>
  );
}

/** Label / value rows for the side panel. */
export function MetaCard({ title, rows, actions }: { title: string; rows: MetaRow[]; actions?: ReactNode }) {
  return (
    <Card title={title} actions={actions} bodyClassName="p-0">
      <dl className="divide-y divide-[var(--border)]">
        {rows.map((row) => (
          <div key={row.label} className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3 px-4 py-2.5 text-sm">
            <dt className="text-[var(--text-muted)]">{row.label}</dt>
            <dd className="min-w-0 break-words text-[var(--text)]">{row.value ?? "—"}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
