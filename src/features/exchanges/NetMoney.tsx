"use client";

import { Money } from "@/components/ui";

/** Net money of an exchange: "in" when the customer paid more than they got back, "out" otherwise (text, not just colour). */
export function NetMoney({ value }: { value: number }) {
  if (!value) return <Money value={0} tone="muted" />;
  return (
    <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
      <Money value={Math.abs(value)} tone={value > 0 ? "success" : "warning"} />
      <span className="text-xs font-normal text-[var(--text-muted)]">{value > 0 ? "in" : "out"}</span>
    </span>
  );
}
