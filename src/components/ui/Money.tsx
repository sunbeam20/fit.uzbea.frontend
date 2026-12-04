"use client";

import { formatMoney } from "@/lib/format";
import { cn } from "./cn";

/** ৳ amount with tabular digits; tone colours it for dues and refunds. */
export function Money({
  value,
  tone,
  className,
}: {
  value: number | string | null | undefined;
  tone?: "default" | "muted" | "warning" | "danger" | "success";
  className?: string;
}) {
  const tones = {
    default: "text-[var(--text)]",
    muted: "text-[var(--text-muted)]",
    warning: "text-[var(--warning)]",
    danger: "text-[var(--danger)]",
    success: "text-[var(--success)]",
  } as const;
  return <span className={cn("whitespace-nowrap tabular-nums", tones[tone ?? "default"], className)}>{formatMoney(value)}</span>;
}
