"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Field, Input, SkeletonRows } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/format";
import { usePurchasesListQuery, type Purchase } from "@/features/purchases/api";

/** Pick the purchase to return goods from: search by number, supplier, phone or product. */
export function PurchasePicker({ onPick, error }: { onPick: (p: Purchase) => void; error?: string | null }) {
  const { data, isLoading, isError } = usePurchasesListQuery();
  const [text, setText] = useState("");

  const matches = useMemo(() => {
    const q = text.trim().toLowerCase();
    const rows = data ?? [];
    const hits = q
      ? rows.filter((p) =>
          [p.purchaseNo, p.Suppliers?.name, p.Suppliers?.phone, ...p.PurchasesItems.map((i) => i.Products?.name)]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(q),
        )
      : rows;
    return hits.slice(0, 8);
  }, [data, text]);

  return (
    <div className="flex flex-col gap-3">
      <Field label="Find the purchase" hint="Purchase number, supplier, phone or product" error={error ?? (isError ? "Couldn't load purchases" : null)}>
        {(p) => (
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)]" aria-hidden />
            <Input {...p} value={text} onChange={(e) => setText(e.target.value)} placeholder="Search purchases" className="pl-9" autoComplete="off" autoFocus />
          </div>
        )}
      </Field>
      {isLoading ? (
        <SkeletonRows rows={4} />
      ) : matches.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">{text ? `No purchases match "${text}".` : "No purchases yet."}</p>
      ) : (
        <ul aria-label="Purchases" className="flex flex-col divide-y divide-[var(--border)] rounded-[var(--radius)] border border-[var(--border)]">
          {matches.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onPick(p)}
                className="flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-[var(--bg-muted)]"
              >
                <span className="min-w-0">
                  <span className="block font-mono text-xs text-[var(--accent)]">{p.purchaseNo}</span>
                  <span className="block truncate text-[var(--text)]">{p.Suppliers?.name ?? "—"}</span>
                </span>
                <span className="shrink-0 text-right text-xs text-[var(--text-muted)]">
                  <span className="block">{formatDate(p.createdAt)}</span>
                  <span className="block tabular-nums">{formatMoney(p.totalAmount)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
