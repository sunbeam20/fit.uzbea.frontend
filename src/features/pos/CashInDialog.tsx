"use client";

import { useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button, EmptyState, ErrorBlock, Field, Input, Modal, Select, SkeletonRows, cn, useToast } from "@/components/ui";
import { usePurchaseUpdateMutation } from "@/features/purchases/api";
import { PAYMENT_METHODS, paymentMethodLabel, useSaleUpdateMutation } from "@/features/sales/api";
import { apiErrorMessage } from "@/lib/apiError";
import { dhakaDayKey, formatDate, formatMoney } from "@/lib/format";
import { usePosDuePurchasesQuery, usePosDueSalesQuery } from "./api";

type Due = {
  kind: "sale" | "purchase";
  id: number;
  number: string;
  party: string;
  date: string;
  totalPaid: number;
  due: number;
};

/**
 * Cash in (spec §6.4): take a payment against a sale that still has money
 * due, or pay a supplier what a purchase still owes. Adds to Paid and
 * appends a payment line to the notes.
 */
export function CashInDialog({ onClose, canPaySuppliers }: { onClose: () => void; canPaySuppliers: boolean }) {
  const [tab, setTab] = useState<"sale" | "purchase">("sale");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Due | null>(null);
  const sales = usePosDueSalesQuery();
  const purchases = usePosDuePurchasesQuery(undefined, { skip: !canPaySuppliers });
  const source = tab === "sale" ? sales : purchases;

  const rows = useMemo<Due[]>(() => {
    const q = query.trim().toLowerCase();
    const list: Due[] =
      tab === "sale"
        ? (sales.data ?? []).map((s) => ({
            kind: "sale",
            id: s.id,
            number: s.saleNo,
            party: s.Customers?.name ?? "Walk-in",
            date: s.createdAt,
            totalPaid: Number(s.totalPaid),
            due: Number(s.dueAmount),
          }))
        : (purchases.data ?? []).map((p) => ({
            kind: "purchase",
            id: p.id,
            number: p.purchaseNo,
            party: p.Suppliers?.name ?? "—",
            date: p.createdAt,
            totalPaid: Number(p.totalPaid),
            due: Number(p.dueAmount),
          }));
    return q ? list.filter((r) => `${r.number} ${r.party}`.toLowerCase().includes(q)) : list;
  }, [tab, query, sales.data, purchases.data]);

  return (
    <Modal open onClose={onClose} title={picked ? `Payment · ${picked.number}` : "Cash in"} size="md">
      {picked ? (
        <PaymentForm due={picked} onBack={() => setPicked(null)} onDone={onClose} />
      ) : (
        <div className="flex flex-col gap-3">
          {canPaySuppliers ? (
            <div role="tablist" aria-label="Whose dues" className="grid grid-cols-2 gap-1 rounded-[var(--radius)] bg-[var(--bg-muted)] p-1">
              {(["sale", "purchase"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className={cn(
                    "rounded-[calc(var(--radius)-2px)] px-3 py-1.5 text-sm font-medium transition-colors",
                    tab === t ? "bg-[var(--surface)] text-[var(--text)] shadow-[var(--shadow-sm)]" : "text-[var(--text-muted)]",
                  )}
                >
                  {t === "sale" ? "Customers owe" : "We owe suppliers"}
                </button>
              ))}
            </div>
          ) : null}
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search number or name" aria-label="Search dues" />
          {source.isError ? (
            <ErrorBlock title="Couldn't load dues" description="Check your connection and try again." onRetry={source.refetch} />
          ) : source.isLoading ? (
            <SkeletonRows rows={5} />
          ) : rows.length === 0 ? (
            <EmptyState title="Nothing due" description={tab === "sale" ? "No sale has money left to collect." : "No purchase has money left to pay."} />
          ) : (
            <ul className="max-h-80 divide-y divide-[var(--border)] overflow-y-auto rounded-[var(--radius-lg)] border border-[var(--border)]">
              {rows.map((r) => (
                <li key={`${r.kind}${r.id}`}>
                  <button type="button" onClick={() => setPicked(r)} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-2.5 text-left hover:bg-[var(--bg-muted)]">
                    <span className="min-w-0">
                      <span className="block font-mono text-xs text-[var(--accent)]">{r.number}</span>
                      <span className="block truncate text-sm text-[var(--text)]">{r.party}</span>
                      <span className="block text-xs text-[var(--text-muted)]">{formatDate(r.date)}</span>
                    </span>
                    <span className="text-right text-sm font-semibold tabular-nums text-[var(--warning)]">{formatMoney(r.due)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Modal>
  );
}

function PaymentForm({ due, onBack, onDone }: { due: Due; onBack: () => void; onDone: () => void }) {
  const toast = useToast();
  const [updateSale, sale] = useSaleUpdateMutation();
  const [updatePurchase, purchase] = usePurchaseUpdateMutation();
  const [amount, setAmount] = useState(String(due.due));
  const [method, setMethod] = useState("cash");
  const [error, setError] = useState<string | null>(null);
  const busy = sale.isLoading || purchase.isLoading;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = Math.round(Number(amount));
    if (!Number.isFinite(value) || value <= 0) return setError("Enter an amount greater than 0");
    if (value > due.due) return setError(`Only ${formatMoney(due.due)} is due`);
    const line = `Payment ${formatMoney(value)} by ${paymentMethodLabel(method)} on ${dhakaDayKey(new Date())}`;
    try {
      if (due.kind === "sale") {
        await updateSale({ id: due.id, body: { totalPaid: due.totalPaid + value, paymentMethod: method, paymentAppend: line } }).unwrap();
      } else {
        await updatePurchase({ id: due.id, body: { totalPaid: due.totalPaid + value, paymentAppend: line } }).unwrap();
      }
      toast.success(`${formatMoney(value)} recorded on ${due.number}`);
      onDone();
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't record the payment."));
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <button type="button" onClick={onBack} className="flex items-center gap-1 self-start text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
        <ArrowLeft className="h-4 w-4" /> All dues
      </button>
      <p className="text-sm text-[var(--text-muted)]">
        {due.kind === "sale" ? `${due.party} owes` : `You owe ${due.party}`} <span className="font-semibold text-[var(--warning)]">{formatMoney(due.due)}</span> on{" "}
        <span className="font-mono">{due.number}</span>.
      </p>
      <Field label={due.kind === "sale" ? "Amount received (৳)" : "Amount paid (৳)"} error={error}>
        {(p) => <Input {...p} type="number" min={1} max={due.due} step={1} inputMode="numeric" value={amount} onChange={(e) => { setAmount(e.target.value); setError(null); }} autoFocus />}
      </Field>
      <Field label="Method">
        {(p) => (
          <Select {...p} value={method} onChange={(e) => setMethod(e.target.value)}>
            {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </Select>
        )}
      </Field>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onBack}>Back</Button>
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Record payment"}</Button>
      </div>
    </form>
  );
}
