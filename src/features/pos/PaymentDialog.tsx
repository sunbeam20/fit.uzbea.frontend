"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Banknote, CheckCircle2, CreditCard, Printer, Smartphone } from "lucide-react";
import { Button, Field, Input, Modal, Textarea, cn } from "@/components/ui";
import type { Sale } from "@/features/sales/api";
import { apiErrorMessage } from "@/lib/apiError";
import { dhakaDayKey, formatMoney } from "@/lib/format";
import { usePosSaleCreateMutation, type PosCustomer, type SaleLineInput } from "./api";

const METHODS = [
  { value: "cash", label: "Cash", icon: Banknote },
  { value: "card", label: "Card", icon: CreditCard },
  { value: "mobile_banking", label: "Mobile banking", icon: Smartphone },
] as const;

const inDays = (days: number) => dhakaDayKey(new Date(Date.now() + days * 86_400_000));

/** Tender-only payment sheet (spec §6.4 step 4 / §9). */
export function PaymentDialog({
  total,
  orderDiscount,
  lines,
  customer,
  onClose,
  onDone,
}: {
  total: number;
  orderDiscount: number;
  lines: SaleLineInput[];
  customer: PosCustomer | null;
  onClose: () => void;
  onDone: (sale: Sale, change: number) => void;
}) {
  const [createSale, { isLoading }] = usePosSaleCreateMutation();
  const [method, setMethod] = useState<(typeof METHODS)[number]["value"]>("cash");
  const [received, setReceived] = useState(String(total));
  const [dueDate, setDueDate] = useState(inDays(7));
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const amount = Math.max(0, Math.round(Number(received) || 0));
  const paid = Math.min(amount, total);
  const change = method === "cash" ? Math.max(0, amount - total) : 0;
  const due = total - paid;

  const quick = useMemo(() => {
    const ups = [100, 500, 1000].map((step) => Math.ceil(total / step) * step).filter((v) => v > total);
    return [...new Set([total, ...ups])].slice(0, 4);
  }, [total]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (method !== "cash" && amount > total) return setError("Card and mobile payments can't be more than the total");
    if (due > 0 && !dueDate) return setError("Choose when the rest is due");
    try {
      const sale = await createSale({
        customer_id: customer?.id ?? null,
        items: lines,
        orderDiscount,
        totalPaid: paid,
        payment_method: method,
        dueDate: due > 0 ? dueDate : null,
        note: note.trim() || undefined,
      }).unwrap();
      onDone(sale, change);
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't complete the sale."));
    }
  }

  return (
    <Modal
      open
      onClose={isLoading ? () => {} : onClose}
      title="Payment"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isLoading}>Back to cart</Button>
          <Button type="submit" form="pos-pay" size="lg" disabled={isLoading}>
            {isLoading ? "Completing…" : due > 0 ? `Complete · ${formatMoney(due)} due` : "Complete sale"}
          </Button>
        </>
      }
    >
      <form id="pos-pay" onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <div className="flex items-baseline justify-between rounded-[var(--radius-lg)] bg-[var(--bg-muted)] px-4 py-3">
          <span className="text-sm text-[var(--text-muted)]">Total to pay</span>
          <span className="text-2xl font-semibold tabular-nums">{formatMoney(total)}</span>
        </div>

        {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Method</legend>
          <div className="grid grid-cols-3 gap-2">
            {METHODS.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                aria-pressed={method === value}
                onClick={() => {
                  setMethod(value);
                  setError(null);
                  if (value !== "cash" && amount > total) setReceived(String(total));
                }}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-[var(--radius)] border px-2 py-2.5 text-xs font-medium transition-colors",
                  method === value
                    ? "border-[var(--accent)] bg-[var(--accent-muted)] text-[var(--accent)]"
                    : "border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden /> {label}
              </button>
            ))}
          </div>
        </fieldset>

        <Field label={method === "cash" ? "Cash received (৳)" : "Amount paid (৳)"} hint="Less than the total leaves the rest due on this sale.">
          {(p) => (
            <Input
              {...p}
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={received}
              onChange={(e) => {
                setReceived(e.target.value);
                setError(null);
              }}
              onFocus={(e) => e.target.select()}
              className="h-11 text-lg"
              autoFocus
            />
          )}
        </Field>
        {method === "cash" ? (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Quick amounts">
            {quick.map((v) => (
              <Button key={v} type="button" variant="secondary" size="sm" onClick={() => setReceived(String(v))}>
                {v === total ? "Exact" : formatMoney(v)}
              </Button>
            ))}
          </div>
        ) : null}

        <dl className="grid grid-cols-2 gap-3">
          <div className="rounded-[var(--radius)] border border-[var(--border)] px-3 py-2">
            <dt className="text-xs text-[var(--text-muted)]">{change ? "Change to give" : "Paid now"}</dt>
            <dd className="text-lg font-semibold tabular-nums text-[var(--success)]">{formatMoney(change || paid)}</dd>
          </div>
          <div className="rounded-[var(--radius)] border border-[var(--border)] px-3 py-2">
            <dt className="text-xs text-[var(--text-muted)]">Left due</dt>
            <dd className={cn("text-lg font-semibold tabular-nums", due ? "text-[var(--warning)]" : "text-[var(--text-muted)]")}>{formatMoney(due)}</dd>
          </div>
        </dl>

        {due > 0 ? (
          <div className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-[var(--warning)]/40 bg-[var(--warning-muted)] p-3">
            <Field label="Rest due by">
              {(p) => <Input {...p} type="date" value={dueDate} min={dhakaDayKey(new Date())} onChange={(e) => setDueDate(e.target.value)} />}
            </Field>
            {!customer ? (
              <p className="text-xs text-[var(--warning)]">This is a walk-in sale. Add the customer on the cart so you know who owes the {formatMoney(due)}.</p>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">{customer.name} will owe {formatMoney(due)}. Collect it later with Cash in.</p>
            )}
          </div>
        ) : null}

        <Field label="Note (optional)">
          {(p) => <Textarea {...p} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />}
        </Field>
      </form>
    </Modal>
  );
}

/** After the sale: receipt, change, and straight on to the next customer. */
export function SaleDoneDialog({ sale, change, onNext }: { sale: Sale; change: number; onNext: () => void }) {
  const due = Math.max(0, Number(sale.totalAmount) - Number(sale.totalPaid));
  return (
    <Modal
      open
      onClose={onNext}
      title="Sale complete"
      size="sm"
      footer={
        <>
          <Link href={`/sale/${sale.id}?print=1`} target="_blank" rel="noopener">
            <Button variant="secondary">
              <Printer className="h-4 w-4" /> Print receipt
            </Button>
          </Link>
          <Button onClick={onNext} autoFocus>New sale</Button>
        </>
      }
    >
      <div className="flex flex-col items-center gap-2 py-2 text-center">
        <CheckCircle2 className="h-10 w-10 text-[var(--success)]" aria-hidden />
        <p className="font-mono text-sm text-[var(--accent)]">{sale.saleNo}</p>
        <p className="text-2xl font-semibold tabular-nums">{formatMoney(sale.totalAmount)}</p>
        {change > 0 ? <p className="text-base font-medium text-[var(--success)]">Give {formatMoney(change)} change</p> : null}
        {due > 0 ? <p className="text-sm text-[var(--warning)]">{formatMoney(due)} left due</p> : null}
        <Link href={`/sale/${sale.id}`} className="text-xs text-[var(--accent)] hover:underline">
          View sale
        </Link>
      </div>
    </Modal>
  );
}
