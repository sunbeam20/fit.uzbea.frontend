"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowDown, ArrowLeft, ArrowLeftRight, Plus, Trash2, X } from "lucide-react";
import { Button, Card, EmptyState, ErrorBlock, Field, Input, Money, PageHeader, Select, Skeleton, Textarea, useToast } from "@/components/ui";
import type { Sale } from "@/features/sales/api";
import { useReturnsSaleByIdQuery, useSalesReturnsListQuery } from "@/features/sales-returns/api";
import { SaleSearch, SaleSummary } from "@/features/sales-returns/SalePicker";
import { saleBalance, wholeNumber, type SaleProductBalance } from "@/features/sales-returns/saleBalance";
import { SerialChecklist } from "@/features/sales-returns/SerialChecklist";
import { apiErrorMessage } from "@/lib/apiError";
import { formatMoney } from "@/lib/format";
import { useExchangeCreateMutation, useExchangeProductSerialsQuery, useExchangesListQuery, type ExchangeProduct } from "./api";
import { ExchangeProductPicker } from "./ExchangeProductPicker";
import { NetMoney } from "./NetMoney";

/** /exchange/new: pick the sale, then old → new pairs and the money (spec §6.8). */
export function ExchangeForm({ initialSaleId }: { initialSaleId?: number }) {
  const [saleId, setSaleId] = useState<number | null>(initialSaleId ?? null);
  const { data: sale, isLoading, isError, error, refetch } = useReturnsSaleByIdQuery(saleId ?? 0, { skip: !saleId });
  const notFound = isError && (error as { status?: number })?.status === 404;

  return (
    <div className="flex flex-col gap-5">
      <Link href="/exchange" className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
        <ArrowLeft className="h-4 w-4" /> Exchanges
      </Link>
      <PageHeader title="New exchange" description="Swap goods sold on one sale for other goods from stock." />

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
        <ExchangeEditor key={sale.id} sale={sale} onChangeSale={() => setSaleId(null)} />
      )}
    </div>
  );
}

type Pair = {
  key: number;
  oldProductId: number | null;
  qty: string;
  oldSerials: string[];
  newProduct: ExchangeProduct | null;
  newSerials: string[];
  price: string;
};

const emptyPair = (key: number): Pair => ({ key, oldProductId: null, qty: "1", oldSerials: [], newProduct: null, newSerials: [], price: "" });

type PairErrors = Partial<Record<"old" | "qty" | "new" | "newSerials" | "price", string>>;

function ExchangeEditor({ sale, onChangeSale }: { sale: Sale; onChangeSale: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const returns = useSalesReturnsListQuery();
  const exchanges = useExchangesListQuery();
  const [create, { isLoading: saving }] = useExchangeCreateMutation();

  const balances = useMemo(() => saleBalance(sale, returns.data, exchanges.data), [sale, returns.data, exchanges.data]);
  const byId = useMemo(() => new Map(balances.map((b) => [b.productId, b])), [balances]);
  const balanceKnown = Boolean(returns.data && exchanges.data);

  const [pairs, setPairs] = useState<Pair[]>([emptyPair(1)]);
  const [paid, setPaid] = useState("0");
  const [payback, setPayback] = useState("0");
  const [note, setNote] = useState("");
  const [pairErrors, setPairErrors] = useState<Record<number, PairErrors>>({});
  const [moneyErrors, setMoneyErrors] = useState<{ paid?: string; payback?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);

  const qtyOf = (p: Pair) => {
    const old = p.oldProductId ? byId.get(p.oldProductId) : undefined;
    return old?.serialized ? p.oldSerials.length : wholeNumber(p.qty) ?? 0;
  };
  const oldValue = pairs.reduce((sum, p) => sum + (p.oldProductId ? (byId.get(p.oldProductId)?.unitPaid ?? 0) * qtyOf(p) : 0), 0);
  const newValue = pairs.reduce((sum, p) => sum + (wholeNumber(p.price) ?? 0) * qtyOf(p), 0);
  const difference = newValue - oldValue;
  const paidValue = wholeNumber(paid) ?? 0;
  const paybackValue = wholeNumber(payback) ?? 0;

  function updatePair(key: number, patch: Partial<Pair>) {
    setPairs((prev) => prev.map((p) => (p.key === key ? { ...p, ...patch } : p)));
    setPairErrors((prev) => ({ ...prev, [key]: {} }));
    setFormError(null);
  }

  /** Qty of an old product used by the other pairs, and serials they've ticked. */
  function usedElsewhere(key: number, productId: number | null) {
    const others = pairs.filter((p) => p.key !== key && p.oldProductId === productId);
    return { qty: others.reduce((n, p) => n + qtyOf(p), 0), serials: others.flatMap((p) => p.oldSerials) };
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<number, PairErrors> = {};
    const takenPerProduct = new Map<number, number>();
    for (const p of pairs) {
      const pe: PairErrors = {};
      const old = p.oldProductId ? byId.get(p.oldProductId) : undefined;
      const qty = qtyOf(p);
      if (!old) pe.old = "Choose the item coming back";
      else if (old.serialized && qty === 0) pe.qty = "Tick the serials coming back";
      else if (!old.serialized && (wholeNumber(p.qty) === null || qty < 1)) pe.qty = "Enter a quantity of 1 or more";
      else {
        const total = (takenPerProduct.get(old.productId) ?? 0) + qty;
        takenPerProduct.set(old.productId, total);
        if (total > old.left) pe.qty = `Only ${old.left} of ${old.name} can still come back`;
      }
      if (!p.newProduct) pe.new = "Choose the replacement product";
      else if (p.newProduct.useIndividualSerials && p.newSerials.length > 0 && p.newSerials.length !== qty) {
        pe.newSerials = `Tick ${qty} serial${qty === 1 ? "" : "s"}, or none to use the oldest available`;
      }
      if (wholeNumber(p.price) === null) pe.price = "Enter a whole amount, 0 or more";
      if (Object.keys(pe).length) errs[p.key] = pe;
    }
    const me: { paid?: string; payback?: string } = {};
    if (wholeNumber(paid) === null) me.paid = "Enter a whole amount, 0 or more";
    if (wholeNumber(payback) === null) me.payback = "Enter a whole amount, 0 or more";
    setPairErrors(errs);
    setMoneyErrors(me);
    if (Object.keys(errs).length || Object.keys(me).length) return setFormError("Fix the highlighted fields.");

    try {
      const created = await create({
        sales_id: sale.id,
        totalPaid: paidValue,
        totalPayback: paybackValue,
        note: note.trim() || null,
        items: pairs.map((p) => ({
          old_product_id: p.oldProductId!,
          new_product_id: p.newProduct!.id,
          quantity: qtyOf(p),
          unit_price: wholeNumber(p.price) ?? 0,
          old_serials: p.oldSerials,
          new_serials: p.newProduct!.useIndividualSerials ? p.newSerials : [],
        })),
      }).unwrap();
      toast.success(`${created.exchange_number} saved`);
      router.push(`/exchange/${created.id}`);
    } catch (err) {
      setFormError(apiErrorMessage(err, "Couldn't save the exchange."));
    }
  }

  const nothingLeft = balanceKnown && balances.every((b) => b.left === 0);
  const nextTotal = Math.max(0, Number(sale.totalAmount) - oldValue);
  const nextPaid = Math.min(nextTotal, Math.max(0, Number(sale.totalPaid) - paybackValue));

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
        <SaleSummary sale={sale} onChange={onChangeSale} />

        {returns.isLoading || exchanges.isLoading ? (
          <Skeleton className="h-48" />
        ) : nothingLeft ? (
          <EmptyState
            icon={<ArrowLeftRight className="h-6 w-6" />}
            title="Nothing left to exchange"
            description={`Everything sold on ${sale.saleNo} has already come back through returns or exchanges.`}
          />
        ) : (
          <>
            {!balanceKnown ? (
              <p role="note" className="text-xs text-[var(--text-muted)]">
                Earlier returns and exchanges couldn&apos;t be loaded, so the limits shown are what was sold. The server will still check.
              </p>
            ) : null}
            {pairs.map((pair, index) => (
              <PairCard
                key={pair.key}
                index={index}
                pair={pair}
                balances={balances}
                errors={pairErrors[pair.key] ?? {}}
                used={usedElsewhere(pair.key, pair.oldProductId)}
                qty={qtyOf(pair)}
                onChange={(patch) => updatePair(pair.key, patch)}
                onRemove={pairs.length > 1 ? () => setPairs((prev) => prev.filter((p) => p.key !== pair.key)) : undefined}
              />
            ))}
            <div>
              <Button variant="secondary" onClick={() => setPairs((prev) => [...prev, emptyPair(Math.max(...prev.map((p) => p.key)) + 1)])}>
                <Plus className="h-4 w-4" /> Add another pair
              </Button>
            </div>
          </>
        )}
      </div>

      <aside className="flex min-w-0 flex-col gap-4">
        <Card title="Money">
          <div className="flex flex-col gap-4">
            <dl className="flex flex-col gap-1.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-[var(--text-muted)]">Goods coming back</dt>
                <dd><Money value={oldValue} /></dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-muted)]">Goods going out</dt>
                <dd><Money value={newValue} /></dd>
              </div>
              <div className="flex justify-between border-t border-[var(--border)] pt-1.5">
                <dt className="text-[var(--text-muted)]">Difference</dt>
                <dd>
                  {difference === 0 ? (
                    <Money value={0} tone="muted" />
                  ) : (
                    <span className="text-xs text-[var(--text-muted)]">
                      {difference > 0 ? "customer owes " : "shop owes "}
                      <Money value={Math.abs(difference)} className="text-sm" />
                    </span>
                  )}
                </dd>
              </div>
            </dl>
            {difference !== 0 ? (
              <Button
                variant="ghost"
                size="sm"
                className="self-start"
                onClick={() => {
                  setPaid(String(Math.max(0, difference)));
                  setPayback(String(Math.max(0, -difference)));
                  setMoneyErrors({});
                }}
              >
                Use the difference below
              </Button>
            ) : null}
            <Field label="Paid by the customer (৳)" error={moneyErrors.paid} hint="For the new goods. 0 is fine.">
              {(p) => <Input {...p} type="number" min={0} step={1} inputMode="numeric" value={paid} onChange={(e) => { setPaid(e.target.value); setMoneyErrors((m) => ({ ...m, paid: undefined })); }} />}
            </Field>
            <Field label="Paid back to the customer (৳)" error={moneyErrors.payback} hint="For the goods coming back. 0 is fine.">
              {(p) => <Input {...p} type="number" min={0} step={1} inputMode="numeric" value={payback} onChange={(e) => { setPayback(e.target.value); setMoneyErrors((m) => ({ ...m, payback: undefined })); }} />}
            </Field>
            <div className="flex items-center justify-between border-t border-[var(--border)] pt-3 text-sm">
              <span className="font-medium text-[var(--text)]">Net</span>
              <NetMoney value={paidValue - paybackValue} />
            </div>
            <Field label="Note">
              {(p) => <Textarea {...p} rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Wrong size, swapped for L" />}
            </Field>
          </div>
        </Card>

        <Card title="What happens">
          <ul className="flex list-disc flex-col gap-2 pl-4 text-sm text-[var(--text-muted)]">
            <li>The goods coming back go into stock; their serials are marked Exchanged and aren&apos;t offered for sale.</li>
            <li>The new goods leave stock; their serials become Sold (the oldest available ones if you don&apos;t tick any).</li>
            <li>
              {sale.saleNo}&apos;s total goes from {formatMoney(sale.totalAmount)} to <span className="text-[var(--text)]">{formatMoney(nextTotal)}</span>, and its
              paid amount from {formatMoney(sale.totalPaid)} to <span className="text-[var(--text)]">{formatMoney(nextPaid)}</span>.
            </li>
            <li>Money paid for the new goods is kept on the exchange, not added to the sale.</li>
          </ul>
        </Card>

        {formError ? (
          <p role="alert" className="rounded-[var(--radius)] border border-[var(--danger)] bg-[var(--danger-muted)] px-3 py-2 text-sm text-[var(--danger)]">
            {formError}
          </p>
        ) : null}
        <Button type="submit" size="lg" disabled={saving || nothingLeft}>
          <ArrowLeftRight className="h-4 w-4" /> {saving ? "Saving…" : "Save exchange"}
        </Button>
      </aside>
    </form>
  );
}

function PairCard({
  index,
  pair,
  balances,
  errors,
  used,
  qty,
  onChange,
  onRemove,
}: {
  index: number;
  pair: Pair;
  balances: SaleProductBalance[];
  errors: PairErrors;
  used: { qty: number; serials: string[] };
  qty: number;
  onChange: (patch: Partial<Pair>) => void;
  onRemove?: () => void;
}) {
  const old = balances.find((b) => b.productId === pair.oldProductId);
  const newSerialized = Boolean(pair.newProduct?.useIndividualSerials);
  const { data: available, isFetching: loadingSerials } = useExchangeProductSerialsQuery(pair.newProduct?.id ?? 0, { skip: !newSerialized });
  const availableSerials = (available ?? []).map((s) => s.serial);

  // A serialized product has no price of its own: start from its first available serial's retail price.
  const firstRetail = available?.[0]?.retailPrice;
  useEffect(() => {
    if (newSerialized && pair.price === "" && firstRetail != null) onChange({ price: String(Math.round(Number(firstRetail))) });
  }, [newSerialized, pair.price, firstRetail, onChange]);

  const oneSided = old && pair.newProduct && old.serialized !== newSerialized;
  const leftHere = old ? Math.max(0, old.left - used.qty) : 0;

  return (
    <Card
      title={`Pair ${index + 1}`}
      actions={
        onRemove ? (
          <Button variant="ghost" size="icon" aria-label={`Remove pair ${index + 1}`} onClick={onRemove}>
            <Trash2 className="h-4 w-4" />
          </Button>
        ) : null
      }
    >
      <div className="flex flex-col gap-4">
        <section aria-label="Coming back" className="flex flex-col gap-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">Coming back</p>
          <Field
            label="Item from the sale"
            error={errors.old}
            hint={old ? `${old.left} of ${old.sold} can come back · paid ${formatMoney(old.unitPaid)} each` : undefined}
          >
            {(p) => (
              <Select
                {...p}
                value={pair.oldProductId ?? ""}
                onChange={(e) => onChange({ oldProductId: e.target.value ? Number(e.target.value) : null, oldSerials: [], qty: "1" })}
              >
                <option value="">Choose an item…</option>
                {balances.map((b) => (
                  <option key={b.productId} value={b.productId} disabled={b.left === 0}>
                    {b.name} ({b.left === 0 ? "all back" : `${b.left} left`})
                  </option>
                ))}
              </Select>
            )}
          </Field>
          {old?.serialized ? (
            <SerialChecklist
              legend="Serials coming back"
              serials={old.serials}
              selected={pair.oldSerials}
              disabled={used.serials}
              max={leftHere}
              onChange={(oldSerials) => onChange({ oldSerials })}
              error={errors.qty}
              empty="No serials from this sale are still with the customer."
            />
          ) : old ? (
            <Field label="Qty" error={errors.qty} className="sm:max-w-40">
              {(p) => <Input {...p} type="number" min={1} max={leftHere} step={1} inputMode="numeric" value={pair.qty} onChange={(e) => onChange({ qty: e.target.value })} />}
            </Field>
          ) : null}
        </section>

        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]" aria-hidden>
          <ArrowDown className="h-4 w-4" /> swapped for
        </div>

        <section aria-label="Going out" className="flex flex-col gap-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">Going out</p>
          {pair.newProduct ? (
            <div className="flex items-start justify-between gap-3 rounded-[var(--radius)] border border-[var(--border)] px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[var(--text)]">{pair.newProduct.name}</p>
                <p className="font-mono text-xs text-[var(--text-muted)]">
                  {pair.newProduct.productCode} · {pair.newProduct.quantity} in stock
                </p>
              </div>
              <Button variant="ghost" size="icon" aria-label="Choose a different replacement product" onClick={() => onChange({ newProduct: null, newSerials: [], price: "" })}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <ExchangeProductPicker
              label="Replacement product"
              error={errors.new}
              onPick={(product) =>
                onChange({ newProduct: product, newSerials: [], price: product.retailPrice != null ? String(Math.round(Number(product.retailPrice))) : "" })
              }
            />
          )}
          {newSerialized ? (
            loadingSerials && !available ? (
              <Skeleton className="h-10" />
            ) : (
              <SerialChecklist
                legend="Serials going out (optional)"
                serials={availableSerials}
                selected={pair.newSerials}
                max={qty || undefined}
                onChange={(newSerials) => onChange({ newSerials })}
                error={errors.newSerials}
                hint="Leave all unticked to use the oldest available serials."
                empty="No serials of this product are available."
              />
            )
          ) : null}
          <div className="grid grid-cols-2 gap-3 sm:max-w-md">
            <Field label="Unit price (৳)" error={errors.price}>
              {(p) => <Input {...p} type="number" min={0} step={1} inputMode="numeric" value={pair.price} onChange={(e) => onChange({ price: e.target.value })} />}
            </Field>
            <div className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-[var(--text)]">Line value</span>
              <span className="flex h-9 items-center">
                <Money value={(wholeNumber(pair.price) ?? 0) * qty} />
              </span>
            </div>
          </div>
        </section>

        {oneSided ? (
          <p role="note" className="flex items-start gap-2 rounded-[var(--radius)] border border-[var(--warning)] bg-[var(--warning-muted)] px-3 py-2 text-xs text-[var(--warning)]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>
              Only one side of this pair is serialized, so the exchange can&apos;t be deleted (undone) later. Stock would have to be corrected by hand.
            </span>
          </p>
        ) : null}
      </div>
    </Card>
  );
}
