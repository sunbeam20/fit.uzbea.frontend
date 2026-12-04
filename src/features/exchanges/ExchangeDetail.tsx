"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, ArrowRight, Pencil, Trash2 } from "lucide-react";
import { DetailPage, MetaCard } from "@/components/patterns/DetailPage";
import { useSession } from "@/components/shell/useSession";
import { BrandMark } from "@/components/brand/BrandMark";
import { Button, Card, ConfirmDialog, Field, Modal, Money, Textarea, useToast } from "@/components/ui";
import { isWalkIn } from "@/features/sales-returns/api";
import { apiErrorMessage } from "@/lib/apiError";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { useExchangeByIdQuery, useExchangeDeleteMutation, useExchangeUpdateMutation, type Exchange } from "./api";
import { NetMoney } from "./NetMoney";

export function ExchangeDetail({ id }: { id: number }) {
  const { data: ex, isLoading, isError, error, refetch } = useExchangeByIdQuery(id);
  const { allowed } = useSession();
  const router = useRouter();
  const toast = useToast();
  const [remove, deleting] = useExchangeDeleteMutation();
  const [dialog, setDialog] = useState<null | "edit" | "delete">(null);
  const [deleteError, setDeleteError] = useState<{ message: string; notReversible: boolean } | null>(null);
  const notFound = isError && (error as { status?: number })?.status === 404;

  async function onDelete() {
    if (!ex) return;
    try {
      await remove({ id, saleId: ex.sales_id }).unwrap();
      toast.success(`${ex.exchange_number} deleted. Stock and ${ex.original_invoice || "the sale"} are back as they were.`);
      router.replace("/exchange");
    } catch (err) {
      const notReversible = (err as { data?: { code?: string } })?.data?.code === "NOT_REVERSIBLE";
      setDeleteError({ message: apiErrorMessage(err, "Couldn't delete this exchange."), notReversible });
      setDialog(null);
    }
  }

  return (
    <>
      <DetailPage
        backHref="/exchange"
        backLabel="Exchanges"
        loading={isLoading}
        error={isError && !notFound}
        notFound={notFound}
        onRetry={refetch}
        title={ex?.exchange_number}
        subtitle={ex ? `${formatDateTime(ex.created_at)} · against ${ex.original_invoice || "a deleted sale"}` : undefined}
        actions={
          ex ? (
            <>
              {allowed("salesWrite") ? (
                <Button variant="secondary" onClick={() => setDialog("edit")}>
                  <Pencil className="h-4 w-4" /> Edit note
                </Button>
              ) : null}
              {allowed("recordDelete") ? (
                <Button
                  variant="ghost"
                  className="text-[var(--danger)]"
                  onClick={() => {
                    setDeleteError(null);
                    setDialog("delete");
                  }}
                >
                  <Trash2 className="h-4 w-4" /> Delete
                </Button>
              ) : null}
            </>
          ) : null
        }
        metrics={
          ex
            ? [
                { label: "Paid by customer", value: formatMoney(ex.total_paid) },
                { label: "Paid back", value: formatMoney(ex.total_payback) },
                { label: "Net", value: <NetMoney value={ex.net_amount} /> },
                { label: "Date", value: formatDate(ex.created_at) },
              ]
            : undefined
        }
        aside={
          ex ? (
            <>
              <MetaCard
                title="Original sale"
                rows={[
                  {
                    label: "Invoice",
                    value: ex.original_invoice ? (
                      <Link href={`/sale/${ex.sales_id}`} className="font-mono text-xs text-[var(--accent)] hover:underline print:no-underline">
                        {ex.original_invoice}
                      </Link>
                    ) : (
                      "—"
                    ),
                  },
                ]}
              />
              <MetaCard
                title="Customer"
                rows={
                  isWalkIn(ex.customer_name)
                    ? [{ label: "Name", value: "Walk-in customer" }]
                    : [
                        { label: "Name", value: ex.customer_name },
                        { label: "Phone", value: ex.customer_phone || "—" },
                        { label: "Address", value: ex.customer_address || "—" },
                      ]
                }
              />
              <MetaCard title="Note" rows={[{ label: "Note", value: ex.reason ? <span className="whitespace-pre-line">{ex.reason}</span> : "—" }]} />
            </>
          ) : null
        }
      >
        {deleteError ? (
          <div role="alert" className="flex items-start gap-2 rounded-[var(--radius)] border border-[var(--danger)] bg-[var(--danger-muted)] px-3 py-2 text-sm text-[var(--danger)] print:hidden">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <div>
              <p className="font-medium">{deleteError.notReversible ? "This exchange can't be deleted" : "Couldn't delete this exchange"}</p>
              <p>{deleteError.message}</p>
            </div>
          </div>
        ) : null}
        {ex ? <PrintHeader ex={ex} /> : null}
        {ex ? <ExchangePairs ex={ex} /> : null}
      </DetailPage>

      {ex ? (
        <>
          {dialog === "edit" ? <EditNoteDialog ex={ex} onClose={() => setDialog(null)} /> : null}
          <ConfirmDialog
            open={dialog === "delete"}
            title={`Delete ${ex.exchange_number}?`}
            description={
              <div className="flex flex-col gap-2">
                <p>
                  The goods that came back return to the customer (out of stock, serials back to Sold) and the replacement goods go back into stock (serials Available).{" "}
                  {ex.original_invoice || "The sale"}&apos;s total and paid amounts are restored.
                </p>
                <p>Exchanges where only one side is serialized can&apos;t be undone; the server will refuse those. This can&apos;t be undone either.</p>
              </div>
            }
            confirmLabel="Delete exchange"
            busy={deleting.isLoading}
            onConfirm={onDelete}
            onCancel={() => setDialog(null)}
          />
        </>
      ) : null}
    </>
  );
}

function PrintHeader({ ex }: { ex: Exchange }) {
  return (
    <div className="hidden items-center justify-between border-b border-[var(--border)] pb-3 print:flex">
      <BrandMark size="sm" showWordmark />
      <p className="text-sm">
        Exchange <span className="font-mono">{ex.exchange_number}</span> · {formatDate(ex.created_at)}
      </p>
    </div>
  );
}

function ExchangePairs({ ex }: { ex: Exchange }) {
  const newValue = ex.items.reduce((sum, i) => sum + i.quantity * Number(i.unit_price), 0);
  return (
    <Card title="Swapped items" description="What came back and what went out in its place." bodyClassName="p-0">
      <div className="overflow-x-auto">
        <table className="ui-table">
          <thead>
            <tr>
              <th>Came back</th>
              <th aria-label="Swapped for" />
              <th>Went out</th>
              <th className="text-right">Qty</th>
              <th className="text-right">Unit price</th>
              <th className="text-right">Value</th>
            </tr>
          </thead>
          <tbody>
            {ex.items.map((line) => (
              <tr key={line.id}>
                <td>
                  <p className="font-medium text-[var(--text)]">{line.old_product_name}</p>
                  {line.old_serials.length ? <p className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">{line.old_serials.join(", ")}</p> : null}
                </td>
                <td className="text-[var(--text-subtle)]">
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </td>
                <td>
                  <p className="font-medium text-[var(--text)]">{line.new_product_name}</p>
                  {line.new_serials.length ? <p className="mt-0.5 font-mono text-xs text-[var(--text-muted)]">{line.new_serials.join(", ")}</p> : null}
                  {line.note && line.note !== ex.reason ? <p className="mt-0.5 text-xs text-[var(--text-muted)]">{line.note}</p> : null}
                </td>
                <td className="text-right tabular-nums">{line.quantity}</td>
                <td className="text-right">
                  <Money value={line.unit_price} />
                </td>
                <td className="text-right font-medium">
                  <Money value={line.quantity * Number(line.unit_price)} />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={5} className="text-right text-[var(--text-muted)]">New goods value</td>
              <td className="text-right"><Money value={newValue} /></td>
            </tr>
            <tr>
              <td colSpan={5} className="text-right text-[var(--text-muted)]">Paid by customer</td>
              <td className="text-right"><Money value={ex.total_paid} /></td>
            </tr>
            <tr>
              <td colSpan={5} className="text-right text-[var(--text-muted)]">Paid back</td>
              <td className="text-right"><Money value={ex.total_payback} /></td>
            </tr>
            <tr>
              <td colSpan={5} className="text-right font-semibold">Net</td>
              <td className="text-right font-semibold"><NetMoney value={ex.net_amount} /></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}

/**
 * The backend's PUT also accepts totalPaid / totalPayback, but changing them
 * there doesn't adjust the sale, so only the note is editable here.
 */
function EditNoteDialog({ ex, onClose }: { ex: Exchange; onClose: () => void }) {
  const toast = useToast();
  const [update, { isLoading }] = useExchangeUpdateMutation();
  const [note, setNote] = useState(ex.reason ?? "");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return setError("Enter a note");
    try {
      await update({ id: ex.id, body: { note: note.trim() } }).unwrap();
      toast.success(`${ex.exchange_number} updated`);
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't save the note."));
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Edit ${ex.exchange_number}`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="edit-exchange-form" disabled={isLoading}>{isLoading ? "Saving…" : "Save"}</Button>
        </>
      }
    >
      <form id="edit-exchange-form" onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Note" error={error}>
          {(p) => <Textarea {...p} rows={4} value={note} onChange={(e) => { setNote(e.target.value); setError(null); }} autoFocus />}
        </Field>
        <p className="text-xs text-[var(--text-muted)]">Items and amounts can&apos;t be changed. Delete the exchange and make a new one instead.</p>
      </form>
    </Modal>
  );
}
