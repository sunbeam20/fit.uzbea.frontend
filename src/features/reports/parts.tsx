"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { formatDate, formatMoney, formatNumber } from "@/lib/format";

export const money = (v: number) => formatMoney(v);
export const num = (v: number) => formatNumber(v);
export const day = (v: string | null | undefined) => formatDate(v);

/** Ranked list with a proportion bar: share of the total at a glance (prints as plain rows). */
export function ShareList<T>({
  rows,
  label,
  value,
  detail,
  format = money,
  empty = "Nothing in this period.",
  limit = 8,
}: {
  rows: T[];
  label: (r: T) => ReactNode;
  value: (r: T) => number;
  detail?: (r: T) => ReactNode;
  format?: (v: number) => string;
  empty?: string;
  limit?: number;
}) {
  if (rows.length === 0)
    return (
      <p className="px-4 py-8 text-center text-sm text-[var(--text-muted)]">
        {empty}
      </p>
    );
  const max = Math.max(...rows.map(value), 1);
  const shown = rows.slice(0, limit);
  return (
    <ul className="divide-y divide-[var(--border)]">
      {shown.map((r, i) => (
        <li
          key={i}
          className="flex flex-col gap-1.5 px-4 py-2.5 text-sm break-inside-avoid"
        >
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-[var(--text)]">
              {label(r)}
            </span>
            <span className="shrink-0 font-medium tabular-nums text-[var(--text)]">
              {format(value(r))}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-muted)] print:hidden">
              <span
                className="block h-full rounded-full bg-[var(--accent)]"
                style={{ width: `${value(r) > 0 ? Math.max(2, (value(r) / max) * 100) : 0}%` }}
              />
            </span>
            {detail ? (
              <span className="shrink-0 text-xs text-[var(--text-muted)]">
                {detail(r)}
              </span>
            ) : null}
          </div>
        </li>
      ))}
      {rows.length > limit ? (
        <li className="px-4 py-2 text-xs text-[var(--text-muted)]">
          and {rows.length - limit} more
        </li>
      ) : null}
    </ul>
  );
}

export function DocLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="font-mono text-xs text-[var(--accent)] hover:underline print:text-[var(--text)] print:no-underline"
    >
      {children}
    </Link>
  );
}

export const twoCol = "grid grid-cols-1 gap-4 lg:grid-cols-2 print:grid-cols-2";
