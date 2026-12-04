"use client";

import { ReactNode } from "react";
import { cn } from "./cn";

export type AppTableColumn<T> = {
  key: string;
  header: string;
  className?: string;
  hideOnMobile?: boolean;
  render: (row: T) => ReactNode;
  mobileLabel?: string;
  /** Numbers and money read best right-aligned. */
  align?: "left" | "right";
};

export function AppTable<T extends { id?: string | number }>({
  columns,
  rows,
  getKey,
  empty,
  onRowClick,
  className,
}: {
  columns: AppTableColumn<T>[];
  rows: T[];
  getKey?: (row: T, index: number) => string | number;
  empty?: ReactNode;
  onRowClick?: (row: T) => void;
  className?: string;
}) {
  if (!rows.length) {
    return <>{empty ?? null}</>;
  }

  return (
    <div className={cn("ui-table-wrap", className)}>
      {/* Desktop / tablet table */}
      <table className="ui-table hidden md:table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} className={cn(col.align === "right" && "text-right", col.className)}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={getKey?.(row, i) ?? row.id ?? i}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              onKeyDown={onRowClick ? (e) => (e.key === "Enter" ? onRowClick(row) : undefined) : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              className={onRowClick ? "cursor-pointer outline-none focus-visible:bg-[var(--bg-muted)]" : undefined}
            >
              {columns.map((col) => (
                <td key={col.key} className={cn(col.align === "right" && "text-right tabular-nums", col.className)}>
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {/* Mobile card rows */}
      <div className="divide-y divide-[var(--border)] md:hidden">
        {rows.map((row, i) => (
          <div
            key={getKey?.(row, i) ?? row.id ?? i}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            className={cn(
              "flex flex-col gap-2 p-3",
              onRowClick && "cursor-pointer active:bg-[var(--bg-muted)]",
            )}
          >
            {columns
              .filter((c) => !c.hideOnMobile)
              .map((col) => (
                <div
                  key={col.key}
                  className="flex items-start justify-between gap-3 text-sm"
                >
                  <span className="text-[var(--text-muted)] shrink-0">
                    {col.mobileLabel ?? col.header}
                  </span>
                  <span className="text-right text-[var(--text)] min-w-0">
                    {col.render(row)}
                  </span>
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}
