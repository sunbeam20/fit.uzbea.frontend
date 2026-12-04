"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, Undo2 } from "lucide-react";
import { Button, Card, EmptyState, ErrorBlock, Field, Input, Money, PageHeader, Skeleton, Textarea, useToast } from "@/components/ui";
import { useExchangesListQuery } from "@/features/exchanges/api";
import type { Sale } from "@/features/sales/api";
import { apiErrorMessage } from "@/lib/apiError";
import { formatMoney } from "@/lib/format";
import { useReturnsSaleByIdQuery, useSalesReturnCreateMutation, useSalesReturnsListQuery } from "./api";
import { SaleSearch, SaleSummary } from "./SalePicker";
import { saleBalance, wholeNumber, type SaleProductBalance } from "./saleBalance";
import { SerialChecklist } from "./SerialChecklist";

/** /salesreturn/new: pick the sale, then what comes back (spec §6.6). */
export function SalesReturnForm({ initialSaleId }: { initialSaleId?: number }) {
  const [saleId, setSaleId] = useState<number | null>(initialSaleId ?? null);
  const { data: sale, isLoading, isError, error, refetch } = useReturnsSaleByIdQuery(saleId ?? 0, { skip: !saleId });
  const notFound = isError && (error as { status?: number })?.status === 404;

  return (
    <div className="flex flex-col gap-5">
      <Link href="/salesreturn" className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
        <ArrowLeft className="h-4 w-4" /> Sales returns
      </Link>
      <PageHeader title="New sales return" description="Take goods back against one sale. They go back into stock and the sale's totals go down." />

      {!saleId ? (
        <Card>
          <SaleSearch onPick={(s) => setSaleId(s.id)} />
        </Card>
      ) : isLoading ? (
        <div className="flex flex-col gap-4" aria-busy="true">
          <Skeleton className="h-24" />
          <Skeleton className="h-64" />
        </div>
      ) : notFound ? (
        <EmptyState
          title="Sale not found"
          description="It may have been deleted, or the link is wrong."
          action={<Button variant="secondary" onClick={() => setSaleId(null)}>Find another sale</Button>}
        />
      ) : isError || !sale ? (
        <ErrorBlock title="Couldn't load the sale" description="Check your connection and try again." onRetry={refetch} />
      ) : (
        <ReturnEditor key={sale.id} sale={sale} onChangeSale={() => setSaleId(null)} />
      )}
    </div>
  );
}

type LineState = { qty: string; price: string; serials: string[] };

function ReturnEditor({ sale, onChangeSale }: { sale: Sale; onChangeSale: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const returns = useSalesReturnsListQuery();
  const exchanges = useExchangesListQuery();
  const [create, { isLoading: saving }] = useSalesReturnCreateMutation();

  const balances = useMemo(() => saleBalance(sale, returns.data, exchanges.data), [sale, returns.data, exchanges.data]);
  // If earlier returns / exchanges couldn't be loaded, "left" is only the sold quantity; the server still checks.
  const balanceKnown = Boolean(returns.data && exchanges.data);

  const [lines, setLines] = useState<Record<number, LineState>>(() =>
    Object.fromEntries(balances.map((b) => [b.productId, { qty: "", price: String(b.unitPaid), serials: [] }])),
  );
  const [payback, setPayback] = useState("");
  const [paybackTouched, setPaybackTouched] = useState(false);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const line = (id: number): LineState => lines[id] ?? { qty: "", price: "", serials: [] };
  const qtyOf = (b: SaleProductBalance) => (b.serialized ? line(b.productId).serials.length : wholeNumber(line(b.productId).qty) ?? 0);
  const priceOf = (b: SaleProductBalance) => wholeNumber(line(b.productId).price) ?? 0;

  const chosen = balances.filter((b) => qtyOf(b) > 0);
  const goodsValue = chosen.reduce((sum, b) => sum + qtyOf(b) * priceOf(b), 0);
  const paybackValue = paybackTouched ? wholeNumber(payback) ?? 0 : goodsValue;

  function update(id: number, patch: Partial<LineState>) {
    setLines((prev) => ({ ...prev, [id]: { ...line(id), ...prev[id], ...patch } }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`qty-${id}`];
      delete next[`price-${id}`];
      return next;
    });
    setFormError(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    for (const b of balances) {
      const l = line(b.productId);
      if (!b.serialized && l.qty.trim() !== "" && wholeNumber(l.qty) === null) next[`qty-${b.productId}`] = "Enter a whole number";
      else if (qtyOf(b) > b.left) next[`qty-${b.productId}`] = `Only ${b.left} can still come back`;
      if (qtyOf(b) > 0 && wholeNumber(l.price) === null) next[`price-${b.productId}`] = "Enter a whole amount, 0 or more";
    }
    if (paybackTouched && wholeNumber(payback) === null) next.payback = "Enter a whole amount, 0 or more";
    setErrors(next);
    if (Object.keys(next).length) return;
    if (!chosen.length) return setFormError("Choose at least one item to take back.");

    try {
      const created = await create({
        sales_id: sale.id,
        total_payback: paybackValue,
        note: note.trim() || null,
        items: chosen.map((b) => ({ product_id: b.productId, quantity: qtyOf(b), unitPrice: priceOf(b), serials: b.serialized ? line(b.productId).serials : [] })),
      }).unwrap();
      toast.success(`${created.return_number} saved. The goods are back in stock.`);
      router.push(`/salesreturn/${created.id}`);
    } catch (err) {
      setFormError(apiErrorMessage(err, "Couldn't save the return."));
    }
  }

  const nothingLeft = balanceKnown && balances.every((b) => b.left === 0);
  const nextTotal = Math.max(0, Number(sale.totalAmount) - goodsValue);
  const nextPaid = Math.max(0, Number(sale.totalPaid) - paybackValue);

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
        <SaleSummary sale={sale} onChange={onChangeSale} />

        {returns.isLoading || exchanges.isLoading ? (
          <Skeleton className="h-48" />
        ) : nothingLeft ? (
          <EmptyState
            icon={<Undo2 className="h-6 w-6" />}
            title="Nothing left to return"
            description={`Everything sold on ${sale.saleNo} has already come back through returns or exchanges.`}
          />
        ) : (
          <Card
            title="What comes back"
            description={
              balanceKnown
                ? "Only goods sold on this sale, up to what's left after earlier returns and exchanges."
                : "Earlier returns and exchanges couldn't be loaded, so the limits shown are what was sold. The server will still check."
            }
            bodyClassName="p-0"
          >
            <ul className="divide-y divide-[var(--border)]">
              {balances.map((b) => (
                <ReturnLineRow
                  key={b.productId}
                  balance={b}
                  state={line(b.productId)}
                  onChange={(patch) => update(b.productId, patch)}
                  qtyError={errors[`qty-${b.productId}`]}
                  priceError={errors[`price-${b.productId}`]}
                  qty={qtyOf(b)}
                  price={priceOf(b)}
                />
              ))}
            </ul>
          </Card>
        )}
      </div>

      <aside className="flex min-w-0 flex-col gap-4">
        <Card title="Refund">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--text-muted)]">Goods value</span>
              <Money value={goodsValue} className="font-semibold" />
            </div>
            <Field
              label="Paid back to the customer (৳)"
              error={errors.payback}
              hint={
                paybackValue > Number(sale.totalPaid)
                  ? `More than the ${formatMoney(sale.totalPaid)} paid on this sale; the sale's paid amount stops at ৳ 0.`
                  : "Defaults to the goods value. Enter 0 if nothing is paid back."
              }
            >
              {(p) => (
                <Input
                  {...p}
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={paybackTouched ? payback : String(goodsValue)}
                  onChange={(e) => {
                    setPaybackTouched(true);
                    setPayback(e.target.value);
                    setErrors((prev) => ({ ...prev, payback: "" }));
                  }}
                />
              )}
            </Field>
            <Field label="Reason">
              {(p) => <Textarea {...p} rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Faulty on arrival" />}
            </Field>
          </div>
        </Card>

        <Card title="What happens">
          <ul className="flex list-disc flex-col gap-2 pl-4 text-sm text-[var(--text-muted)]">
            <li>The goods go back into stock; returned serials become Available for sale again.</li>
            <li>
              {sale.saleNo}&apos;s total goes from {formatMoney(sale.totalAmount)} to <span className="text-[var(--text)]">{formatMoney(nextTotal)}</span>.
            </li>
            <li>
              Its paid amount goes from {formatMoney(sale.totalPaid)} to <span className="text-[var(--text)]">{formatMoney(nextPaid)}</span>, and its status is worked out again.
            </li>
            <li>Deleting the return later puts all of this back.</li>
          </ul>
        </Card>

        {formError ? (
          <p role="alert" className="rounded-[var(--radius)] border border-[var(--danger)] bg-[var(--danger-muted)] px-3 py-2 text-sm text-[var(--danger)]">
            {formError}
          </p>
        ) : null}
        <Button type="submit" size="lg" disabled={saving || nothingLeft}>
          <Undo2 className="h-4 w-4" /> {saving ? "Saving…" : "Save return"}
        </Button>
      </aside>
    </form>
  );
}

function ReturnLineRow({
  balance: b,
  state,
  onChange,
  qtyError,
  priceError,
  qty,
  price,
}: {
  balance: SaleProductBalance;
  state: LineState;
  onChange: (patch: Partial<LineState>) => void;
  qtyError?: string;
  priceError?: string;
  qty: number;
  price: number;
}) {
  const done = b.left === 0;
  return (
    <li className="flex flex-col gap-3 px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium text-[var(--text)]">{b.name}</p>
          <p className="text-xs text-[var(--text-muted)]">
            Sold {b.sold}
            {b.back ? ` · ${b.back} already back` : ""} · <span className={done ? undefined : "text-[var(--text)]"}>{b.left} can come back</span> · paid{" "}
            {formatMoney(b.unitPaid)} each
          </p>
        </div>
        {qty > 0 ? <Money value={qty * price} className="font-medium" /> : null}
      </div>

      {done ? (
        <p className="text-xs text-[var(--text-muted)]">All of it has already come back.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {b.serialized ? (
            <SerialChecklist
              legend="Serials coming back"
              serials={b.serials}
              selected={state.serials}
              max={b.left}
              onChange={(serials) => onChange({ serials })}
              error={qtyError}
              empty="No serials from this sale are still with the customer."
            />
          ) : null}
          <div className="grid grid-cols-2 gap-3 sm:max-w-md">
            {b.serialized ? (
              <div className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-[var(--text)]">Qty</span>
                <span className="flex h-9 items-center tabular-nums text-[var(--text)]">{qty}</span>
              </div>
            ) : (
              <Field label="Qty" error={qtyError}>
                {(p) => <Input {...p} type="number" min={0} max={b.left} step={1} inputMode="numeric" placeholder="0" value={state.qty} onChange={(e) => onChange({ qty: e.target.value })} />}
              </Field>
            )}
            <Field label="Unit price (৳)" error={priceError}>
              {(p) => <Input {...p} type="number" min={0} step={1} inputMode="numeric" value={state.price} onChange={(e) => onChange({ price: e.target.value })} />}
            </Field>
          </div>
        </div>
      )}
    </li>
  );
}
