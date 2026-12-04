"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, Ban, HandCoins, Pencil, Trash2, Undo2 } from "lucide-react";
import { DetailPage, MetaCard } from "@/components/patterns/DetailPage";
import { useSession } from "@/components/shell/useSession";
import { BrandMark } from "@/components/brand/BrandMark";
import { Button, Card, ConfirmDialog, Field, Input, Modal, Money, Select, Textarea, useToast } from "@/components/ui";
import { apiErrorMessage } from "@/lib/apiError";
import { dhakaDayKey, formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { PAYMENT_METHODS, paymentMethodLabel, saleDue, useSaleByIdQuery, useSaleDeleteMutation, useSaleUpdateMutation, type Sale } from "./api";

export function SaleDetail({ id, autoPrint = false }: { id: number; autoPrint?: boolean }) {
  const { data: sale, isLoading, isError, error, refetch } = useSaleByIdQuery(id);
  const { allowed } = useSession();
  const router = useRouter();
  const toast = useToast();
  const [deleteSale, deleting] = useSaleDeleteMutation();
  const [updateSale, updating] = useSaleUpdateMutation();

  const [dialog, setDialog] = useState<null | "pay" | "edit" | "delete" | "cancel">(null);
  const notFound = isError && (error as { status?: number })?.status === 404;

  const printed = useRef(false);
  useEffect(() => {
    if (autoPrint && sale && !printed.current) {
      printed.current = true;
      // Let the page paint before the print dialog takes over.
      window.setTimeout(() => window.print(), 300);
    }
  }, [autoPrint, sale]);

  const due = sale ? saleDue(sale) : 0;
  const cancelled = sale?.status === "Cancelled";
  const canWrite = allowed("salesWrite");

  async function onDelete() {
    try {
      await deleteSale(id).unwrap();
      toast.success(`${sale?.saleNo} deleted and its stock restored`);
      router.replace("/sale");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't delete this sale."));
      setDialog(null);
    }
  }

  async function onCancel() {
    try {
      await updateSale({ id, body: { status: "Cancelled" } }).unwrap();
      toast.success(`${sale?.saleNo} marked as cancelled`);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't cancel this sale."));
    }
    setDialog(null);
  }

  return (
    <>
      <DetailPage
        backHref="/sale"
        backLabel="Sales"
        loading={isLoading}
        error={isError && !notFound}
        notFound={notFound}
        onRetry={refetch}
        title={sale?.saleNo}
        status={sale?.status}
        subtitle={sale ? `${formatDateTime(sale.createdAt)} · sold by ${sale.Users?.name ?? "—"}` : undefined}
        actions={
          sale ? (
            <>
              {canWrite && due > 0 && !cancelled ? (
                <Button onClick={() => setDialog("pay")}>
                  <HandCoins className="h-4 w-4" /> Record payment
                </Button>
              ) : null}
              {canWrite && !cancelled ? (
                <>
                  <Link href={`/salesreturn/new?sale=${sale.id}`}>
                    <Button variant="secondary">
                      <Undo2 className="h-4 w-4" /> Return items
                    </Button>
                  </Link>
                  <Link href={`/exchange/new?sale=${sale.id}`}>
                    <Button variant="secondary">
                      <ArrowLeftRight className="h-4 w-4" /> Exchange
                    </Button>
                  </Link>
                </>
              ) : null}
              {canWrite ? (
                <Button variant="secondary" onClick={() => setDialog("edit")}>
                  <Pencil className="h-4 w-4" /> Edit
                </Button>
              ) : null}
              {canWrite && !cancelled ? (
                <Button variant="ghost" onClick={() => setDialog("cancel")}>
                  <Ban className="h-4 w-4" /> Cancel sale
                </Button>
              ) : null}
              {allowed("recordDelete") ? (
                <Button variant="ghost" className="text-[var(--danger)]" onClick={() => setDialog("delete")}>
                  <Trash2 className="h-4 w-4" /> Delete
                </Button>
              ) : null}
            </>
          ) : null
        }
        metrics={
          sale
            ? [
                { label: "Total", value: formatMoney(sale.totalAmount) },
                { label: "Paid", value: formatMoney(sale.totalPaid) },
                { label: "Due", value: <span className={due > 0 && !cancelled ? "text-[var(--warning)]" : undefined}>{formatMoney(due)}</span> },
                { label: "Discount", value: formatMoney(sale.totaldiscount ?? 0) },
              ]
            : undefined
        }
        aside={
          sale ? (
            <>
              <MetaCard
                title="Customer"
                rows={
                  sale.Customers
                    ? [
                        { label: "Name", value: sale.Customers.name },
                        { label: "Phone", value: sale.Customers.phone },
                        { label: "Email", value: sale.Customers.email },
                        { label: "Address", value: sale.Customers.address },
                      ]
                    : [{ label: "Name", value: "Walk-in customer" }]
                }
              />
              <MetaCard
                title="Payment"
                rows={[
                  { label: "Method", value: paymentMethodLabel(sale.paymentMethod) },
                  { label: "Due date", value: sale.dueDate ? formatDate(sale.dueDate) : "—" },
                  { label: "Notes", value: sale.note ? <span className="whitespace-pre-line">{sale.note}</span> : "—" },
                ]}
              />
            </>
          ) : null
        }
      >
        {sale ? <InvoiceHeader sale={sale} /> : null}
        {sale ? <LineItems sale={sale} /> : null}
      </DetailPage>

      {sale ? (
        <>
          {/* Mounted only while open, so they start from the current figures. */}
          {dialog === "pay" ? <PaymentDialog open sale={sale} onClose={() => setDialog(null)} /> : null}
          {dialog === "edit" ? <EditDialog open sale={sale} onClose={() => setDialog(null)} /> : null}
          <ConfirmDialog
            open={dialog === "cancel"}
            title={`Cancel ${sale.saleNo}?`}
            description="The sale stays on record as Cancelled. Stock is not put back; delete the sale instead if the goods never left."
            confirmLabel="Cancel sale"
            busy={updating.isLoading}
            onConfirm={onCancel}
            onCancel={() => setDialog(null)}
          />
          <ConfirmDialog
            open={dialog === "delete"}
            title={`Delete ${sale.saleNo}?`}
            description="The sale is removed and its items go back into stock. This can't be undone."
            confirmLabel="Delete sale"
            busy={deleting.isLoading}
            onConfirm={onDelete}
            onCancel={() => setDialog(null)}
          />
        </>
      ) : null}
    </>
  );
}

/** Only on paper: shop name and "Invoice" above the line items. */
function InvoiceHeader({ sale }: { sale: Sale }) {
  return (
    <div className="hidden items-center justify-between border-b border-[var(--border)] pb-3 print:flex">
      <BrandMark size="sm" showWordmark />
      <p className="text-sm">
        Invoice <span className="font-mono">{sale.saleNo}</span> · {formatDate(sale.createdAt)}
      </p>
    </div>
  );
}

function LineItems({ sale }: { sale: Sale }) {
  const subtotal = sale.SalesItems.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
  return (
    <Card title="Items" bodyClassName="p-0">
      <div className="overflow-x-auto">
        <table className="ui-table">
          <thead>
            <tr>
              <th>Product</th>
              <th className="text-right">Qty</th>
              <th className="text-right">Unit price</th>
              <th className="text-right">Discount</th>
              <th className="text-right">Line total</th>
            </tr>
          </thead>
          <tbody>
            {sale.SalesItems.map((line) => {
              const total = line.quantity * line.unitPrice - (line.discount ?? 0);
              return (
                <tr key={line.id}>
                  <td>
                    <p className="font-medium text-[var(--text)]">{line.Products?.name ?? `Product ${line.product_id}`}</p>
                    {line.salesItemSerials.length ? (
                      <p className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">{line.salesItemSerials.map((s) => s.ProductSerials.serial).join(", ")}</p>
                    ) : null}
                  </td>
                  <td className="text-right tabular-nums">{line.quantity}</td>
                  <td className="text-right"><Money value={line.unitPrice} /></td>
                  <td className="text-right">{line.discount ? <Money value={line.discount} tone="muted" /> : "—"}</td>
                  <td className="text-right font-medium"><Money value={total} /></td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={4} className="text-right text-[var(--text-muted)]">Subtotal</td>
              <td className="text-right"><Money value={subtotal} /></td>
            </tr>
            <tr>
              <td colSpan={4} className="text-right font-semibold">Total</td>
              <td className="text-right font-semibold"><Money value={sale.totalAmount} /></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}

/** Cash In against this sale (spec §6.3): adds to Paid and appends a payment line to the notes. */
function PaymentDialog({ open, sale, onClose }: { open: boolean; sale: Sale; onClose: () => void }) {
  const toast = useToast();
  const [updateSale, { isLoading }] = useSaleUpdateMutation();
  const due = saleDue(sale);
  const [amount, setAmount] = useState(String(due));
  const [method, setMethod] = useState(sale.paymentMethod ?? "cash");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = Math.round(Number(amount));
    if (!Number.isFinite(value) || value <= 0) return setError("Enter an amount greater than 0");
    if (value > due) return setError(`Only ${formatMoney(due)} is due`);
    try {
      await updateSale({
        id: sale.id,
        body: {
          totalPaid: Number(sale.totalPaid) + value,
          paymentMethod: method,
          paymentAppend: `Payment ${formatMoney(value)} by ${paymentMethodLabel(method)} on ${dhakaDayKey(new Date())}`,
        },
      }).unwrap();
      toast.success(`${formatMoney(value)} recorded on ${sale.saleNo}`);
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't record the payment."));
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record payment"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="pay-form" disabled={isLoading}>{isLoading ? "Saving…" : "Record payment"}</Button>
        </>
      }
    >
      <form id="pay-form" onSubmit={submit} className="flex flex-col gap-4">
        <p className="text-sm text-[var(--text-muted)]">
          {formatMoney(due)} is still due on <span className="font-mono">{sale.saleNo}</span>.
        </p>
        <Field label="Amount received (৳)" error={error}>
          {(p) => <Input {...p} type="number" min={1} max={due} step={1} inputMode="numeric" value={amount} onChange={(e) => { setAmount(e.target.value); setError(null); }} autoFocus />}
        </Field>
        <Field label="Method">
          {(p) => (
            <Select {...p} value={method} onChange={(e) => setMethod(e.target.value)}>
              {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </Select>
          )}
        </Field>
      </form>
    </Modal>
  );
}

/** Header fields only (spec §6.3): due date and notes. Lines and stock never change here. */
function EditDialog({ open, sale, onClose }: { open: boolean; sale: Sale; onClose: () => void }) {
  const toast = useToast();
  const [updateSale, { isLoading }] = useSaleUpdateMutation();
  const [dueDate, setDueDate] = useState(sale.dueDate ? dhakaDayKey(sale.dueDate) : "");
  const [note, setNote] = useState(sale.note ?? "");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await updateSale({ id: sale.id, body: { dueDate: dueDate || null, note: note || null } }).unwrap();
      toast.success(`${sale.saleNo} updated`);
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't save the changes."));
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Edit ${sale.saleNo}`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="edit-sale-form" disabled={isLoading}>{isLoading ? "Saving…" : "Save changes"}</Button>
        </>
      }
    >
      <form id="edit-sale-form" onSubmit={submit} className="flex flex-col gap-4">
        {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
        <Field label="Due date" hint="When the customer should pay what's left">
          {(p) => <Input {...p} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />}
        </Field>
        <Field label="Notes">
          {(p) => <Textarea {...p} rows={4} value={note} onChange={(e) => setNote(e.target.value)} />}
        </Field>
        <p className="text-xs text-[var(--text-muted)]">Items and amounts can&apos;t be edited. Use a return or exchange to change what was sold.</p>
      </form>
    </Modal>
  );
}
