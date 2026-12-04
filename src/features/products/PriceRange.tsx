"use client";

import { Money } from "@/components/ui";

/** "৳ a – ৳ b" (or one price when they match); a dash when nothing is in stock. */
export function PriceRange({ range }: { range: { min: number; max: number } | null }) {
  if (!range) return <span className="text-[var(--text-subtle)]">—</span>;
  if (range.min === range.max) return <Money value={range.min} />;
  return (
    <span className="whitespace-nowrap">
      <Money value={range.min} /> – <Money value={range.max} />
    </span>
  );
}
