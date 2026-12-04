"use client";

import { cn } from "./cn";

export function LoadingBlock({
  label = "Loading…",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[40vh] flex-col items-center justify-center gap-3 text-[var(--text-muted)]",
        className,
      )}
    >
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--accent)]" />
      <p className="text-sm">{label}</p>
    </div>
  );
}
