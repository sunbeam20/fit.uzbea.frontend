"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { HandCoins, Pencil, Trash2, Undo2 } from "lucide-react";
import { DetailPage, MetaCard } from "@/components/patterns/DetailPage";
import { useSession } from "@/components/shell/useSession";
import { BrandMark } from "@/components/brand/BrandMark";
import { Badge, Button, Card, ConfirmDialog, Field, Input, Modal, Money, Select, Textarea, useToast } from "@/components/ui";
import { apiErrorMessage } from "@/lib/apiError";
import { statusTone } from "@/lib/statusTone";
import { dhakaDayKey, formatDate, formatDateTime, formatMoney, formatNumber } from "@/lib/format";
import { purchaseDue, usePurchaseByIdQuery, usePurchaseDeleteMutation, usePurchaseUpdateMutation, type Purchase } from "./api";

const PAY_METHODS = ["Cash", "Bank transfer", "Mobile banking", "Cheque"] as const;

export function PurchaseDetail({ id }: { id: number }) {
  const { data: purchase, isLoading, isError, error, refetch } = usePurchaseByIdQuery(id);
  const { allowed } = useSession();
  const router = useRouter();
  const toast = useToast();
  const [deletePurchase, deleting] = usePurchaseDeleteMutation();
  const [dialog, setDialog] = useState<null | "pay" | "edit" | "delete">(null);
  const notFound = isError && (error as { status?: number })?.status === 404;

  const due = purchase ? purchaseDue(purchase) : 0;
  const canWrite = allowed("purchaseWrite");
  const units = purchase ? purchase.PurchasesItems.reduce((n, i) => n + i.quantity, 0) : 0;

  async function onDelete() {
    try {
      await deletePurchase(id).unwrap();
      toast.success(`${purchase?.purchaseNo} deleted and its stock removed`);
      router.replace("/purchase");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't delete this purchase."));
      setDialog(null);
    }
  }

  return (
    <>
      <DetailPage
        backHref="/purchase"
        backLabel="Purchases"
        loading={isLoading}
        error={isError && !notFound}
        notFound={notFound}
        onRetry={refetch}
        title={purchase?.purchaseNo}
        status={purchase ? (due > 0 ? "Owed" : "Paid") : undefined}
        subtitle={purchase ? `${formatDateTime(purchase.createdAt)} · recorded by ${purchase.Users?.name ?? "—"}` : undefined}
        actions={
          purchase ? (
            <>
              {canWrite && due > 0 ? (
                <Button onClick={() => setDialog("pay")}>
                  <HandCoins className="h-4 w-4" /> Record payment
                </Button>
              ) : null}
              {canWrite ? (
                <>
                  <Link href={`/purchasereturn/new?purchase=${purchase.id}`}>
                    <Button variant="secondary">
                      <Undo2 className="h-4 w-4" /> Create return
                    </Button>
                  </Link>
                  <Button variant="secondary" onClick={() => setDialog("edit")}>
                    <Pencil className="h-4 w-4" /> Edit
                  </Button>
                </>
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
          purchase
            ? [
                { label: "Total", value: formatMoney(purchase.totalAmount) },
                { label: "Paid", value: formatMoney(purchase.totalPaid) },
                { label: "Owed", value: <span className={due > 0 ? "text-[var(--warning)]" : undefined}>{formatMoney(due)}</span> },
                { label: "Items", value: formatNumber(units) },
              ]
            : undefined
        }
        aside={
          purchase ? (
            <>
              <MetaCard
                title="Supplier"
                rows={[
                  { label: "Name", value: purchase.Suppliers?.name },
                  { label: "Code", value: purchase.Suppliers?.suppId ? <span className="font-mono text-xs">{purchase.Suppliers.suppId}</span> : null },
                  { label: "Phone", value: purchase.Suppliers?.phone },
                  { label: "Email", value: purchase.Suppliers?.email },
                  { label: "Address", value: purchase.Suppliers?.address },
                ]}
              />
              <MetaCard
                title="Info"
                rows={[
                  { label: "Due date", value: formatDate(purchase.dueDate) },
                  { label: "Recorded by", value: purchase.Users?.name },
                  { label: "Last changed", value: formatDateTime(purchase.updatedAt) },
                  { label: "Notes", value: purchase.note ? <span className="whitespace-pre-line">{purchase.note}</span> : "—" },
                ]}
              />
            </>
          ) : null
        }
      >
        {purchase ? <PrintHeader purchase={purchase} /> : null}
        {purchase ? <LineItems purchase={purchase} /> : null}
      </DetailPage>

      {purchase ? (
        <>
          {dialog === "pay" ? <PaymentDialog purchase={purchase} onClose={() => setDialog(null)} /> : null}
          {dialog === "edit" ? <EditDialog purchase={purchase} onClose={() => setDialog(null)} /> : null}
          <ConfirmDialog
            open={dialog === "delete"}
            title={`Delete ${purchase.purchaseNo}?`}
            description="The purchase is removed and the stock it added is taken back out of inventory, including any serials it created. This can't be undone. It isn't possible once any of that stock was sold or returned."
            confirmLabel="Delete purchase"
            busy={deleting.isLoading}
            onConfirm={onDelete}
            onCancel={() => setDialog(null)}
          />
        </>
      ) : null}
    </>
  );
}

/** Only on paper: shop name and "Purchase" above the line items. */
function PrintHeader({ purchase }: { purchase: Purchase }) {
  return (
    <div className="hidden items-center justify-between border-b border-[var(--border)] pb-3 print:flex">
      <BrandMark size="sm" showWordmark />
      <p className="text-sm">
        Purchase <span className="font-mono">{purchase.purchaseNo}</span> · {formatDate(purchase.createdAt)}
      </p>
    </div>
  );
}

function LineItems({ purchase }: { purchase: Purchase }) {
  return (
    <Card title="Items" bodyClassName="p-0">
      <div className="overflow-x-auto">
        <table className="ui-table">
          <thead>
            <tr>
              <th>Product</th>
              <th className="text-right">Qty</th>
              <th className="text-right">Unit price</th>
              <th className="text-right">Line total</th>
            </tr>
          </thead>
          <tbody>
            {purchase.PurchasesItems.map((line) => (
              <tr key={line.id}>
                <td>
                  <p className="font-medium text-[var(--text)]">{line.Products?.name ?? `Product ${line.product_id}`}</p>
                  {line.Products ? (
                    <p className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">
                      {line.Products.productCode}
                      {line.Products.useIndividualSerials ? " · serialized" : ""}
                    </p>
                  ) : null}
                  {line.purchaseItemSerials?.length ? (
                    <ul aria-label="Serials" className="mt-1.5 flex flex-wrap gap-1.5">
                      {line.purchaseItemSerials.map((link) =>
                        link.ProductSerials ? (
                          <li key={link.id} className="inline-flex items-center gap-1">
                            <span className="font-mono text-xs text-[var(--text)]">{link.ProductSerials.serial}</span>
                            <Badge tone={statusTone(link.ProductSerials.status)}>{link.ProductSerials.status}</Badge>
                          </li>
                        ) : null,
                      )}
                    </ul>
                  ) : null}
                </td>
                <td className="text-right tabular-nums">{line.quantity}</td>
                <td className="text-right"><Money value={line.unitPrice} /></td>
                <td className="text-right font-medium"><Money value={line.quantity * Number(line.unitPrice)} /></td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3} className="text-right font-semibold">Total</td>
              <td className="text-right font-semibold"><Money value={purchase.totalAmount} /></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}

/** Pay the supplier: adds to Paid and appends a payment line to the notes (PUT totalPaid + paymentAppend). */
function PaymentDialog({ purchase, onClose }: { purchase: Purchase; onClose: () => void }) {
  const toast = useToast();
  const [updatePurchase, { isLoading }] = usePurchaseUpdateMutation();
  const due = purchaseDue(purchase);
  const [amount, setAmount] = useState(String(due));
  const [method, setMethod] = useState<string>(PAY_METHODS[0]);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = Math.round(Number(amount));
    if (!Number.isFinite(value) || value <= 0) return setError("Enter an amount greater than 0");
    if (value > due) return setError(`Only ${formatMoney(due)} is owed`);
    try {
      await updatePurchase({
        id: purchase.id,
        body: {
          totalPaid: Number(purchase.totalPaid) + value,
          paymentAppend: `Paid ${formatMoney(value)} to supplier by ${method.toLowerCase()} on ${dhakaDayKey(new Date())}`,
        },
      }).unwrap();
      toast.success(`${formatMoney(value)} paid on ${purchase.purchaseNo}`);
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't record the payment."));
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Record payment"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="purchase-pay-form" disabled={isLoading}>{isLoading ? "Saving…" : "Record payment"}</Button>
        </>
      }
    >
      <form id="purchase-pay-form" onSubmit={submit} className="flex flex-col gap-4">
        <p className="text-sm text-[var(--text-muted)]">
          {formatMoney(due)} is still owed to {purchase.Suppliers?.name ?? "the supplier"} on <span className="font-mono">{purchase.purchaseNo}</span>.
        </p>
        <Field label="Amount paid (৳)" error={error}>
          {(p) => <Input {...p} type="number" min={1} max={due} step={1} inputMode="numeric" value={amount} onChange={(e) => { setAmount(e.target.value); setError(null); }} autoFocus />}
        </Field>
        <Field label="Method" hint="Saved in the purchase notes">
          {(p) => (
            <Select {...p} value={method} onChange={(e) => setMethod(e.target.value)}>
              {PAY_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
            </Select>
          )}
        </Field>
      </form>
    </Modal>
  );
}

/** Header fields only: due date and notes. Lines and stock never change here. */
function EditDialog({ purchase, onClose }: { purchase: Purchase; onClose: () => void }) {
  const toast = useToast();
  const [updatePurchase, { isLoading }] = usePurchaseUpdateMutation();
  const [dueDate, setDueDate] = useState(dhakaDayKey(purchase.dueDate));
  const [note, setNote] = useState(purchase.note ?? "");
  const [dueError, setDueError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!dueDate) return setDueError("Due date is required");
    try {
      await updatePurchase({ id: purchase.id, body: { dueDate, note: note || null } }).unwrap();
      toast.success(`${purchase.purchaseNo} updated`);
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't save the changes."));
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Edit ${purchase.purchaseNo}`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="edit-purchase-form" disabled={isLoading}>{isLoading ? "Saving…" : "Save changes"}</Button>
        </>
      }
    >
      <form id="edit-purchase-form" onSubmit={submit} className="flex flex-col gap-4" noValidate>
        {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
        <Field label="Due date" hint="When the balance should be paid" error={dueError}>
          {(p) => <Input {...p} type="date" value={dueDate} onChange={(e) => { setDueDate(e.target.value); setDueError(null); }} />}
        </Field>
        <Field label="Notes">
          {(p) => <Textarea {...p} rows={4} value={note} onChange={(e) => setNote(e.target.value)} />}
        </Field>
        <p className="text-xs text-[var(--text-muted)]">Items and amounts can&apos;t be edited. Use a purchase return to send goods back.</p>
      </form>
    </Modal>
  );
}
