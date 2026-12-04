"use client";

import { ReactNode } from "react";
import { cn } from "./cn";

export function StatTile({
  label,
  value,
  hint,
  icon,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "ui-surface flex items-start justify-between gap-3 p-4",
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          {label}
        </p>
        <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--text)]">
          {value}
        </p>
        {hint ? (
          <p className="mt-1 text-xs text-[var(--text-subtle)]">{hint}</p>
        ) : null}
      </div>
      {icon ? (
        <div className="rounded-[var(--radius)] bg-[var(--accent-muted)] p-2 text-[var(--accent)]">
          {icon}
        </div>
      ) : null}
    </div>
  );
}
