"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Badge, Button, Card, Field, Input, Money, Skeleton } from "@/components/ui";
import type { Sale } from "@/features/sales/api";
import { formatDate } from "@/lib/format";
import { statusTone } from "@/lib/statusTone";
import { useReturnsSaleSearchQuery } from "./api";

/**
 * Find the sale a return or exchange is against (GET /sale/search): by
 * invoice, customer name or phone, product or serial. Shared by the sales
 * return and exchange forms.
 */
export function SaleSearch({ onPick, error }: { onPick: (sale: Sale) => void; error?: string | null }) {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setQuery(text.trim()), 250);
    return () => clearTimeout(t);
  }, [text]);

  const { data, isFetching, isError } = useReturnsSaleSearchQuery(query, { skip: query.length < 2 });
  const results = data ?? [];
  const open = query.length >= 2;

  return (
    <div className="relative">
      <Field label="Find the sale" hint="Type at least 2 characters of the invoice number, customer, phone, product or serial" error={error}>
        {(p) => (
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)]" aria-hidden />
            <Input
              {...p}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setText("");
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (results.length === 1) onPick(results[0]);
                }
              }}
              placeholder="e.g. SAL-00042 or 01711…"
              className="pl-9"
              autoComplete="off"
              autoFocus
            />
          </div>
        )}
      </Field>
      {open ? (
        <div className="ui-surface absolute left-0 right-0 top-full z-20 mt-1 max-h-80 overflow-y-auto p-1 shadow-[var(--shadow-lg)]">
          {isFetching && !data ? (
            <div className="flex flex-col gap-1 p-1">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
          ) : isError ? (
            <p className="px-3 py-2 text-sm text-[var(--danger)]">Couldn&apos;t search sales. Try again.</p>
          ) : results.length === 0 ? (
            <p className="px-3 py-2 text-sm text-[var(--text-muted)]">No sales match &quot;{query}&quot;.</p>
          ) : (
            <ul role="listbox" aria-label="Matching sales">
              {results.map((sale) => (
                <li key={sale.id} role="option" aria-selected={false}>
                  <button
                    type="button"
                    onClick={() => onPick(sale)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[var(--radius)] px-3 py-2 text-left text-sm hover:bg-[var(--bg-muted)]"
                  >
                    <span className="min-w-0">
                      <span className="block font-mono text-xs text-[var(--accent)]">{sale.saleNo}</span>
                      <span className="block truncate text-[var(--text)]">
                        {sale.Customers?.name ?? "Walk-in customer"} · {formatDate(sale.createdAt)}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <Money value={sale.totalAmount} />
                      <Badge tone={statusTone(sale.status)}>{sale.status}</Badge>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}

/** The picked sale: invoice (linked), customer, date and totals, with a way to pick another. */
export function SaleSummary({ sale, onChange }: { sale: Sale; onChange?: () => void }) {
  return (
    <Card
      title="Original sale"
      actions={
        onChange ? (
          <Button variant="ghost" size="sm" onClick={onChange}>
            Change sale
          </Button>
        ) : null
      }
    >
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-[var(--text-muted)]">Invoice</dt>
          <dd className="mt-0.5">
            <Link href={`/sale/${sale.id}`} className="font-mono text-xs text-[var(--accent)] hover:underline">
              {sale.saleNo}
            </Link>{" "}
            <Badge tone={statusTone(sale.status)}>{sale.status}</Badge>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--text-muted)]">Customer</dt>
          <dd className="mt-0.5 text-[var(--text)]">
            {sale.Customers ? (
              <>
                {sale.Customers.name}
                {sale.Customers.phone ? <span className="block text-xs text-[var(--text-muted)]">{sale.Customers.phone}</span> : null}
              </>
            ) : (
              <span className="text-[var(--text-muted)]">Walk-in customer</span>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--text-muted)]">Date</dt>
          <dd className="mt-0.5 text-[var(--text)]">{formatDate(sale.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--text-muted)]">Total · paid</dt>
          <dd className="mt-0.5">
            <Money value={sale.totalAmount} /> · <Money value={sale.totalPaid} tone="muted" />
          </dd>
        </div>
      </dl>
      {sale.status === "Cancelled" ? (
        <p role="note" className="mt-3 text-xs text-[var(--warning)]">
          This sale is cancelled. Check that the goods really left the shop before taking them back.
        </p>
      ) : null}
    </Card>
  );
}
