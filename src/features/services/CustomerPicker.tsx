"use client";

import { useEffect, useState } from "react";
import { UserRound, X } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { useServiceCustomerSearchQuery } from "./api";

export type PickedCustomer = { id: number; name: string; phone?: string | null } | null;

/**
 * Optional customer for a ticket: type to search GET /customer/search
 * (name, phone, email or code), pick one, or clear back to walk-in.
 */
export function CustomerPicker({ value, onChange }: { value: PickedCustomer; onChange: (customer: PickedCustomer) => void }) {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setQuery(text.trim()), 250);
    return () => clearTimeout(t);
  }, [text]);

  const { data: hits, isFetching, isError } = useServiceCustomerSearchQuery(query, { skip: !query || !!value });

  if (value) {
    return (
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-[var(--text)]">Customer</span>
        <div className="flex items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <UserRound className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <span className="truncate text-[var(--text)]">{value.name}</span>
            {value.phone ? <span className="truncate text-[var(--text-muted)]">{value.phone}</span> : null}
          </div>
          <Button type="button" variant="ghost" size="sm" aria-label="Remove customer" onClick={() => onChange(null)}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Field label="Customer" hint="Optional. Leave empty for a walk-in customer.">
        {(p) => <Input {...p} type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search name, phone or customer code" autoComplete="off" />}
      </Field>
      {query ? (
        <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]" aria-live="polite">
          {isFetching ? (
            <p className="px-3 py-2 text-sm text-[var(--text-muted)]">Searching…</p>
          ) : isError ? (
            <p className="px-3 py-2 text-sm text-[var(--danger)]">Couldn&apos;t search customers.</p>
          ) : !hits?.length ? (
            <p className="px-3 py-2 text-sm text-[var(--text-muted)]">No customer matches &quot;{query}&quot;.</p>
          ) : (
            <ul className="max-h-48 divide-y divide-[var(--border)] overflow-y-auto">
              {hits.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className="flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-[var(--bg-muted)]"
                    onClick={() => {
                      onChange({ id: c.id, name: c.name, phone: c.phone });
                      setText("");
                      setQuery("");
                    }}
                  >
                    <span className="truncate text-[var(--text)]">{c.name}</span>
                    <span className="shrink-0 text-xs text-[var(--text-muted)]">
                      {c.phone} · <span className="font-mono">{c.custId}</span>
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
