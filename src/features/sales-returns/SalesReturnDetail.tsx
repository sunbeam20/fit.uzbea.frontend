"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { DetailPage, MetaCard } from "@/components/patterns/DetailPage";
import { useSession } from "@/components/shell/useSession";
import { BrandMark } from "@/components/brand/BrandMark";
import { Button, Card, ConfirmDialog, Field, Modal, Money, Textarea, useToast } from "@/components/ui";
import { apiErrorMessage } from "@/lib/apiError";
import { formatDate, formatDateTime, formatMoney, formatNumber } from "@/lib/format";
import { isWalkIn, returnGoodsValue, useSalesReturnByIdQuery, useSalesReturnDeleteMutation, useSalesReturnUpdateMutation, type SalesReturn } from "./api";

export function SalesReturnDetail({ id }: { id: number }) {
  const { data: ret, isLoading, isError, error, refetch } = useSalesReturnByIdQuery(id);
  const { allowed } = useSession();
  const router = useRouter();
  const toast = useToast();
  const [remove, deleting] = useSalesReturnDeleteMutation();
  const [dialog, setDialog] = useState<null | "edit" | "delete">(null);
  const notFound = isError && (error as { status?: number })?.status === 404;

  async function onDelete() {
    if (!ret) return;
    try {
      await remove({ id, saleId: ret.sales_id }).unwrap();
      toast.success(`${ret.return_number} deleted. The goods left stock again and ${ret.original_invoice || "the sale"} is back to its earlier totals.`);
      router.replace("/salesreturn");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't delete this return."));
      setDialog(null);
    }
  }

  const goodsValue = ret ? returnGoodsValue(ret) : 0;

  return (
    <>
      <DetailPage
        backHref="/salesreturn"
        backLabel="Sales returns"
        loading={isLoading}
        error={isError && !notFound}
        notFound={notFound}
        onRetry={refetch}
        title={ret?.return_number}
        subtitle={ret ? `${formatDateTime(ret.created_at)} · against ${ret.original_invoice || "a deleted sale"}` : undefined}
        actions={
          ret ? (
            <>
              {allowed("salesWrite") ? (
                <Button variant="secondary" onClick={() => setDialog("edit")}>
                  <Pencil className="h-4 w-4" /> Edit reason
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
                { label: "Refunded", value: formatMoney(ret.total_amount) },
                { label: "Goods value", value: formatMoney(goodsValue) },
                { label: "Items", value: formatNumber(ret.items.reduce((n, i) => n + i.quantity, 0)) },
                { label: "Date", value: formatDate(ret.created_at) },
              ]
            : undefined
        }
        aside={
          ret ? (
            <>
              <MetaCard
                title="Original sale"
                rows={[
                  {
                    label: "Invoice",
                    value: ret.original_invoice ? (
                      <Link href={`/sale/${ret.sales_id}`} className="font-mono text-xs text-[var(--accent)] hover:underline print:no-underline">
                        {ret.original_invoice}
                      </Link>
                    ) : (
                      "—"
                    ),
                  },
                  { label: "Effect", value: `Total down by ${formatMoney(goodsValue)}, paid down by ${formatMoney(ret.total_amount)}` },
                ]}
              />
              <MetaCard
                title="Customer"
                rows={
                  isWalkIn(ret.customer_name)
                    ? [{ label: "Name", value: "Walk-in customer" }]
                    : [
                        { label: "Name", value: ret.customer_name },
                        { label: "Phone", value: ret.customer_phone || "—" },
                        { label: "Address", value: ret.customer_address || "—" },
                      ]
                }
              />
              <MetaCard title="Reason" rows={[{ label: "Note", value: ret.reason ? <span className="whitespace-pre-line">{ret.reason}</span> : "—" }]} />
            </>
          ) : null
        }
      >
        {ret ? <PrintHeader ret={ret} /> : null}
        {ret ? <ReturnLines ret={ret} /> : null}
      </DetailPage>

      {ret ? (
        <>
          {dialog === "edit" ? <EditReasonDialog ret={ret} onClose={() => setDialog(null)} /> : null}
          <ConfirmDialog
            open={dialog === "delete"}
            title={`Delete ${ret.return_number}?`}
            description={
              <div className="flex flex-col gap-2">
                <p>The returned goods leave stock again (returned serials go back to Sold) and {ret.original_invoice || "the sale"}&apos;s total and paid amounts are restored.</p>
                <p>This can&apos;t be undone.</p>
              </div>
            }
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

/** Only on paper: shop name and the return number above the lines. */
function PrintHeader({ ret }: { ret: SalesReturn }) {
  return (
    <div className="hidden items-center justify-between border-b border-[var(--border)] pb-3 print:flex">
      <BrandMark size="sm" showWordmark />
      <p className="text-sm">
        Sales return <span className="font-mono">{ret.return_number}</span> · {formatDate(ret.created_at)}
      </p>
    </div>
  );
}

function ReturnLines({ ret }: { ret: SalesReturn }) {
  const total = returnGoodsValue(ret);
  return (
    <Card title="Returned items" bodyClassName="p-0">
      <div className="overflow-x-auto">
        <table className="ui-table">
          <thead>
            <tr>
              <th>Product</th>
              <th className="text-right">Qty</th>
              <th className="text-right">Unit price</th>
              <th className="text-right">Value</th>
            </tr>
          </thead>
          <tbody>
            {ret.items.map((line) => (
              <tr key={line.id}>
                <td>
                  <p className="font-medium text-[var(--text)]">{line.product_name}</p>
                  {line.serials.length ? <p className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">{line.serials.join(", ")}</p> : null}
                </td>
                <td className="text-right tabular-nums">{line.quantity}</td>
                <td className="text-right">
                  <Money value={line.price} />
                </td>
                <td className="text-right font-medium">
                  <Money value={line.quantity * line.price} />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3} className="text-right text-[var(--text-muted)]">Goods value</td>
              <td className="text-right">
                <Money value={total} />
              </td>
            </tr>
            <tr>
              <td colSpan={3} className="text-right font-semibold">Paid back</td>
              <td className="text-right font-semibold">
                <Money value={ret.total_amount} />
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}

/**
 * The backend's PUT also accepts total_payback, but changing it there doesn't
 * adjust the sale's paid amount, so only the reason is editable here.
 */
function EditReasonDialog({ ret, onClose }: { ret: SalesReturn; onClose: () => void }) {
  const toast = useToast();
  const [update, { isLoading }] = useSalesReturnUpdateMutation();
  const [note, setNote] = useState(ret.reason ?? "");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return setError("Enter a reason");
    try {
      await update({ id: ret.id, body: { note: note.trim() } }).unwrap();
      toast.success(`${ret.return_number} updated`);
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't save the reason."));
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
          <Button type="submit" form="edit-return-form" disabled={isLoading}>{isLoading ? "Saving…" : "Save"}</Button>
        </>
      }
    >
      <form id="edit-return-form" onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Reason" error={error}>
          {(p) => <Textarea {...p} rows={4} value={note} onChange={(e) => { setNote(e.target.value); setError(null); }} autoFocus />}
        </Field>
        <p className="text-xs text-[var(--text-muted)]">Items and amounts can&apos;t be changed. Delete the return and make a new one instead.</p>
      </form>
    </Modal>
  );
}
