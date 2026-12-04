"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { DetailPage, MetaCard } from "@/components/patterns/DetailPage";
import { useSession } from "@/components/shell/useSession";
import { BrandMark } from "@/components/brand/BrandMark";
import { Button, Card, ConfirmDialog, Field, Input, Modal, Money, Textarea, useToast } from "@/components/ui";
import { apiErrorMessage } from "@/lib/apiError";
import { formatDate, formatDateTime, formatMoney, formatNumber } from "@/lib/format";
import { returnGoodsValue, usePurchaseReturnByIdQuery, usePurchaseReturnDeleteMutation, usePurchaseReturnUpdateMutation, type PurchaseReturn } from "./api";

export function PurchaseReturnDetail({ id }: { id: number }) {
  const { data: ret, isLoading, isError, error, refetch } = usePurchaseReturnByIdQuery(id);
  const { allowed } = useSession();
  const router = useRouter();
  const toast = useToast();
  const [deleteReturn, deleting] = usePurchaseReturnDeleteMutation();
  const [dialog, setDialog] = useState<null | "edit" | "delete">(null);
  const notFound = isError && (error as { status?: number })?.status === 404;

  const units = ret ? ret.items.reduce((n, i) => n + i.quantity, 0) : 0;

  async function onDelete() {
    try {
      await deleteReturn(id).unwrap();
      toast.success(`${ret?.return_number} deleted and its stock put back`);
      router.replace("/purchasereturn");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't delete this return."));
      setDialog(null);
    }
  }

  return (
    <>
      <DetailPage
        backHref="/purchasereturn"
        backLabel="Purchase returns"
        loading={isLoading}
        error={isError && !notFound}
        notFound={notFound}
        onRetry={refetch}
        title={ret?.return_number}
        subtitle={ret ? `${formatDateTime(ret.created_at)} · from purchase ${ret.original_invoice || "—"}` : undefined}
        actions={
          ret ? (
            <>
              {allowed("purchaseWrite") ? (
                <Button variant="secondary" onClick={() => setDialog("edit")}>
                  <Pencil className="h-4 w-4" /> Edit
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
          ret
            ? [
                { label: "Refund", value: formatMoney(ret.total_amount) },
                { label: "Goods value", value: formatMoney(returnGoodsValue(ret)) },
                { label: "Units", value: formatNumber(units) },
                { label: "Products", value: formatNumber(ret.items.length) },
              ]
            : undefined
        }
        aside={
          ret ? (
            <>
              <MetaCard
                title="Supplier"
                rows={[
                  { label: "Name", value: ret.supplier_name },
                  { label: "Phone", value: ret.supplier_phone || null },
                  { label: "Address", value: ret.supplier_address || null },
                ]}
              />
              <MetaCard
                title="Info"
                rows={[
                  {
                    label: "Purchase",
                    value: ret.original_invoice ? (
                      <Link href={`/purchase/${ret.purchase_id}`} className="font-mono text-xs text-[var(--accent)] hover:underline print:no-underline">
                        {ret.original_invoice}
                      </Link>
                    ) : null,
                  },
                  { label: "Date", value: formatDate(ret.created_at) },
                  { label: "Reason", value: ret.reason ? <span className="whitespace-pre-line">{ret.reason}</span> : null },
                ]}
              />
            </>
          ) : null
        }
      >
        {ret ? <PrintHeader ret={ret} /> : null}
        {ret ? <LineItems ret={ret} /> : null}
      </DetailPage>

      {ret ? (
        <>
          {dialog === "edit" ? <EditDialog ret={ret} onClose={() => setDialog(null)} /> : null}
          <ConfirmDialog
            open={dialog === "delete"}
            title={`Delete ${ret.return_number}?`}
            description="The return is removed and its goods come back into stock: quantities go back up and returned serials become Available again. This can't be undone."
            confirmLabel="Delete return"
            busy={deleting.isLoading}
            onConfirm={onDelete}
            onCancel={() => setDialog(null)}
          />
        </>
      ) : null}
    </>
  );
}

function PrintHeader({ ret }: { ret: PurchaseReturn }) {
  return (
    <div className="hidden items-center justify-between border-b border-[var(--border)] pb-3 print:flex">
      <BrandMark size="sm" showWordmark />
      <p className="text-sm">
        Purchase return <span className="font-mono">{ret.return_number}</span> · {formatDate(ret.created_at)}
      </p>
    </div>
  );
}

function LineItems({ ret }: { ret: PurchaseReturn }) {
  return (
    <Card title="Items returned" bodyClassName="p-0">
      <div className="overflow-x-auto">
        <table className="ui-table">
          <thead>
            <tr>
              <th>Product</th>
              <th className="text-right">Qty</th>
              <th className="text-right">Price each</th>
              <th className="text-right">Line total</th>
            </tr>
          </thead>
          <tbody>
            {ret.items.map((line) => (
              <tr key={line.id}>
                <td>
                  <p className="font-medium text-[var(--text)]">{line.product_name}</p>
                  {line.serials?.length ? <p className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">{line.serials.join(", ")}</p> : null}
                </td>
                <td className="text-right tabular-nums">{line.quantity}</td>
                <td className="text-right"><Money value={line.price} /></td>
                <td className="text-right font-medium"><Money value={line.quantity * Number(line.price)} /></td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3} className="text-right text-[var(--text-muted)]">Goods value</td>
              <td className="text-right"><Money value={returnGoodsValue(ret)} /></td>
            </tr>
            <tr>
              <td colSpan={3} className="text-right font-semibold">Refund from supplier</td>
              <td className="text-right font-semibold"><Money value={ret.total_amount} /></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}

/** Refund and reason only (PUT /purchasereturn/:id); stock never changes here. */
function EditDialog({ ret, onClose }: { ret: PurchaseReturn; onClose: () => void }) {
  const toast = useToast();
  const [updateReturn, { isLoading }] = usePurchaseReturnUpdateMutation();
  const [refund, setRefund] = useState(String(ret.total_amount));
  const [reason, setReason] = useState(ret.reason ?? "");
  const [refundError, setRefundError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(refund);
    if (refund.trim() === "" || !Number.isFinite(value) || value < 0) return setRefundError("Enter the refund (0 is allowed)");
    try {
      await updateReturn({ id: ret.id, body: { totalPaid: Math.round(value), ...(reason.trim() ? { note: reason.trim() } : {}) } }).unwrap();
      toast.success(`${ret.return_number} updated`);
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't save the changes."));
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Edit ${ret.return_number}`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="edit-preturn-form" disabled={isLoading}>{isLoading ? "Saving…" : "Save changes"}</Button>
        </>
      }
    >
      <form id="edit-preturn-form" onSubmit={submit} className="flex flex-col gap-4" noValidate>
        {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
        <Field label="Refund from supplier (৳)" error={refundError}>
          {(p) => <Input {...p} type="number" min={0} step={1} inputMode="numeric" value={refund} onChange={(e) => { setRefund(e.target.value); setRefundError(null); }} autoFocus />}
        </Field>
        <Field label="Reason">
          {(p) => <Textarea {...p} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />}
        </Field>
        <p className="text-xs text-[var(--text-muted)]">Items and serials can&apos;t be edited. Delete the return and record it again to change them.</p>
      </form>
    </Modal>
  );
}
