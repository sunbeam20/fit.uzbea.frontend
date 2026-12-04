"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, Pencil, Trash2 } from "lucide-react";
import { DetailPage, MetaCard } from "@/components/patterns/DetailPage";
import { useSession } from "@/components/shell/useSession";
import { BrandMark } from "@/components/brand/BrandMark";
import { Badge, Button, Card, ConfirmDialog, useToast } from "@/components/ui";
import { apiErrorMessage } from "@/lib/apiError";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { ServiceForm } from "./ServiceForm";
import { serialTone, serviceTone } from "./serviceTone";
import {
  isCompletedStatus,
  serialStatusLabel,
  useServiceByIdQuery,
  useServiceDeleteMutation,
  useServiceUpdateMutation,
  type ServiceTicket,
} from "./api";

export function ServiceDetail({ id }: { id: number }) {
  const { data: ticket, isLoading, isError, error, refetch } = useServiceByIdQuery(id);
  const { allowed } = useSession();
  const router = useRouter();
  const toast = useToast();
  const [deleteTicket, deleting] = useServiceDeleteMutation();
  const [updateTicket, updating] = useServiceUpdateMutation();
  const [dialog, setDialog] = useState<null | "edit" | "complete" | "delete">(null);
  const notFound = isError && (error as { status?: number })?.status === 404;

  const canWrite = allowed("serviceWrite");
  const completed = ticket ? isCompletedStatus(ticket.service_status) : false;
  const held = ticket?.serials.filter((s) => s.status === "InService") ?? [];

  async function onComplete() {
    try {
      await updateTicket({ id, body: { service_status: "Completed" } }).unwrap();
      toast.success(held.length ? `${ticket?.service_number} completed; ${held.length} unit${held.length === 1 ? "" : "s"} handed back` : `${ticket?.service_number} completed`);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't complete this ticket."));
    }
    setDialog(null);
  }

  async function onDelete() {
    try {
      await deleteTicket(id).unwrap();
      toast.success(`${ticket?.service_number} deleted`);
      router.replace("/service");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't delete this ticket."));
      setDialog(null);
    }
  }

  return (
    <>
      <DetailPage
        backHref="/service"
        backLabel="Service"
        loading={isLoading}
        error={isError && !notFound}
        notFound={notFound}
        onRetry={refetch}
        title={
          ticket ? (
            <span className="flex flex-wrap items-center gap-2">
              {ticket.service_number}
              <Badge tone={serviceTone(ticket.service_status)} className="font-sans">
                {ticket.service_status}
              </Badge>
            </span>
          ) : undefined
        }
        subtitle={ticket ? `${ticket.service_product_name} · received ${formatDateTime(ticket.created_at)}` : undefined}
        actions={
          ticket ? (
            <>
              {canWrite && !completed ? (
                <Button onClick={() => setDialog("complete")}>
                  <CheckCircle2 className="h-4 w-4" /> Mark completed
                </Button>
              ) : null}
              {canWrite ? (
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
          ticket
            ? [
                { label: "Cost", value: formatMoney(ticket.service_cost) },
                { label: "Technician", value: ticket.technician_id ? ticket.assigned_technician : "Unassigned" },
                { label: "Serials", value: ticket.serials.length ? `${ticket.serials.length} (${held.length} in service)` : "None" },
                { label: "Received", value: formatDate(ticket.created_at) },
              ]
            : undefined
        }
        aside={
          ticket ? (
            <>
              <MetaCard
                title="Customer"
                rows={
                  ticket.customer_id
                    ? [
                        { label: "Name", value: ticket.customer_name },
                        { label: "Phone", value: ticket.customer_phone || "—" },
                        { label: "Address", value: ticket.customer_address || "—" },
                      ]
                    : [{ label: "Name", value: "Walk-in customer" }]
                }
              />
              <MetaCard
                title="Ticket"
                rows={[
                  { label: "Technician", value: ticket.technician_id ? ticket.assigned_technician : <span className="text-[var(--text-muted)]">Unassigned</span> },
                  { label: "Received", value: formatDateTime(ticket.created_at) },
                  { label: "Updated", value: formatDateTime(ticket.updated_at) },
                ]}
              />
            </>
          ) : null
        }
      >
        {ticket ? <SlipHeader ticket={ticket} /> : null}
        {ticket ? <WorkCard ticket={ticket} /> : null}
        {ticket ? <SerialsCard ticket={ticket} /> : null}
        {ticket ? <SlipFooter /> : null}
      </DetailPage>

      {ticket ? (
        <>
          {dialog === "edit" ? <ServiceForm ticket={ticket} onClose={() => setDialog(null)} /> : null}
          <ConfirmDialog
            open={dialog === "complete"}
            title={`Complete ${ticket.service_number}?`}
            tone="primary"
            description={
              held.length
                ? `The status becomes Completed and ${held.length} unit${held.length === 1 ? "" : "s"} still in service (${held.map((s) => s.serial).join(", ")}) go back to the status they had before, normally Sold.`
                : "The status becomes Completed. No units are held in service on this ticket."
            }
            confirmLabel="Mark completed"
            busy={updating.isLoading}
            onConfirm={onComplete}
            onCancel={() => setDialog(null)}
          />
          <ConfirmDialog
            open={dialog === "delete"}
            title={`Delete ${ticket.service_number}?`}
            description={
              held.length
                ? `The ticket is removed and ${held.length} unit${held.length === 1 ? "" : "s"} still in service go back to the status they had before. This can't be undone.`
                : "The ticket is removed. This can't be undone."
            }
            confirmLabel="Delete ticket"
            busy={deleting.isLoading}
            onConfirm={onDelete}
            onCancel={() => setDialog(null)}
          />
        </>
      ) : null}
    </>
  );
}

/** Only on paper: shop name and "Repair slip" above the ticket. */
function SlipHeader({ ticket }: { ticket: ServiceTicket }) {
  return (
    <div className="hidden items-center justify-between border-b border-[var(--border)] pb-3 print:flex">
      <BrandMark size="sm" showWordmark />
      <p className="text-sm">
        Repair slip <span className="font-mono">{ticket.service_number}</span> · {formatDate(ticket.created_at)}
      </p>
    </div>
  );
}

/** Only on paper: signature lines for hand-over and collection. */
function SlipFooter() {
  return (
    <div className="hidden grid-cols-2 gap-8 pt-10 text-sm print:grid">
      <p className="border-t border-[var(--border-strong)] pt-1 text-[var(--text-muted)]">Customer signature</p>
      <p className="border-t border-[var(--border-strong)] pt-1 text-[var(--text-muted)]">Received by</p>
    </div>
  );
}

function WorkCard({ ticket }: { ticket: ServiceTicket }) {
  return (
    <Card title="Work">
      <dl className="flex flex-col gap-3 text-sm">
        <div>
          <dt className="text-xs text-[var(--text-muted)]">Product or service</dt>
          <dd className="mt-0.5 font-medium text-[var(--text)]">{ticket.service_product_name}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--text-muted)]">Description</dt>
          <dd className="mt-0.5 whitespace-pre-line text-[var(--text)]">{ticket.service_description}</dd>
        </div>
      </dl>
    </Card>
  );
}

function SerialsCard({ ticket }: { ticket: ServiceTicket }) {
  return (
    <Card title="Serial numbers" description="Units taken in on this ticket, with their stock status now." bodyClassName="p-0">
      {ticket.serials.length ? (
        <div className="overflow-x-auto">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Serial</th>
                <th>Current status</th>
              </tr>
            </thead>
            <tbody>
              {ticket.serials.map((s) => (
                <tr key={s.serial}>
                  <td className="font-mono text-xs">{s.serial}</td>
                  <td>
                    <Badge tone={serialTone(s.status)}>{serialStatusLabel(s.status)}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="px-4 py-3 text-sm text-[var(--text-muted)]">No serial numbers are linked to this ticket.</p>
      )}
    </Card>
  );
}
