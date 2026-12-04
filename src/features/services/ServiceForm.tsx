"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useSession } from "@/components/shell/useSession";
import { Badge, Button, Field, Input, Modal, Select, Textarea, useToast } from "@/components/ui";
import { apiErrorMessage } from "@/lib/apiError";
import { CustomerPicker, type PickedCustomer } from "./CustomerPicker";
import { serialTone } from "./serviceTone";
import {
  SERVICE_STATUSES,
  isCompletedStatus,
  parseSerials,
  serialStatusLabel,
  useServiceCreateMutation,
  useServiceStaffQuery,
  useServiceUpdateMutation,
  type ServiceTicket,
} from "./api";

type Errors = Partial<Record<"name" | "description" | "cost" | "status", string>>;

/**
 * New / edit repair ticket (spec §6.9). Serials can only be given when the
 * ticket is created: the backend links them then and ignores them on update.
 */
export function ServiceForm({ ticket, onClose }: { ticket?: ServiceTicket; onClose: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const { user, allowed } = useSession();
  const isAdmin = allowed("usersAdmin");
  const [createTicket, creating] = useServiceCreateMutation();
  const [updateTicket, updating] = useServiceUpdateMutation();
  const { data: staff } = useServiceStaffQuery(undefined, { skip: !isAdmin });
  const busy = creating.isLoading || updating.isLoading;

  const [name, setName] = useState(ticket?.service_product_name ?? "");
  const [description, setDescription] = useState(ticket?.service_description ?? "");
  const [cost, setCost] = useState(ticket ? String(ticket.service_cost) : "0");
  const [status, setStatus] = useState(ticket?.service_status ?? "Received");
  const [customer, setCustomer] = useState<PickedCustomer>(
    ticket?.customer_id ? { id: ticket.customer_id, name: ticket.customer_name, phone: ticket.customer_phone } : null,
  );
  const [technician, setTechnician] = useState(ticket?.technician_id ? String(ticket.technician_id) : "");
  const [serialText, setSerialText] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const statusOptions = useMemo(() => {
    const base: string[] = [...SERVICE_STATUSES];
    return ticket && !base.some((s) => s.toLowerCase() === ticket.service_status.toLowerCase()) ? [ticket.service_status, ...base] : base;
  }, [ticket]);

  /** Unassigned, me, the current technician, and (Super Admin only) every user. */
  const technicianOptions = useMemo(() => {
    const options: { value: string; label: string }[] = [{ value: "", label: "Unassigned" }];
    const seen = new Set<string>([""]);
    const add = (id: number | null | undefined, label: string) => {
      if (!id || seen.has(String(id))) return;
      seen.add(String(id));
      options.push({ value: String(id), label });
    };
    if (user) add(user.id, `Me (${user.name})`);
    if (ticket?.technician_id) add(ticket.technician_id, ticket.assigned_technician);
    for (const u of staff ?? []) add(u.id, u.status && u.status !== "Active" ? `${u.name} (inactive)` : u.name);
    return options;
  }, [user, ticket, staff]);

  const serials = parseSerials(serialText);
  const completingNow = isCompletedStatus(status) && !(ticket && isCompletedStatus(ticket.service_status));

  function validate(): Errors {
    const next: Errors = {};
    if (!name.trim()) next.name = "Enter the product or service name";
    if (!description.trim()) next.description = "Describe the problem or the work";
    const n = Number(cost);
    if (cost.trim() === "" || !Number.isFinite(n)) next.cost = "Enter the cost (0 if free)";
    else if (n < 0) next.cost = "Cost can't be negative";
    if (!status.trim()) next.status = "Choose a status";
    return next;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    const body = {
      service_product_name: name.trim(),
      service_description: description.trim(),
      service_cost: Math.round(Number(cost)),
      service_status: status.trim(),
      customer_id: customer?.id ?? null,
      user_id: technician ? Number(technician) : null,
    };

    try {
      if (ticket) {
        await updateTicket({ id: ticket.id, body }).unwrap();
        toast.success(`${ticket.service_number} updated`);
        onClose();
      } else {
        const created = await createTicket({ ...body, product_serials: serials }).unwrap();
        const linked = new Set(created.serials.map((s) => s.serial));
        const unknown = serials.filter((s) => !linked.has(s));
        toast.success(`${created.service_number} created`);
        if (unknown.length) toast.info(`Not found in stock, so not linked: ${unknown.join(", ")}`);
        router.push(`/service/${created.id}`);
      }
    } catch (err) {
      setFormError(apiErrorMessage(err, ticket ? "Couldn't save the changes." : "Couldn't create the ticket."));
    }
  }

  const clear = (key: keyof Errors) => setErrors((prev) => ({ ...prev, [key]: undefined }));

  return (
    <Modal
      open
      onClose={busy ? () => {} : onClose}
      title={ticket ? `Edit ${ticket.service_number}` : "New service ticket"}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="service-form" disabled={busy}>
            {busy ? "Saving…" : ticket ? "Save changes" : "Create ticket"}
          </Button>
        </>
      }
    >
      <form id="service-form" onSubmit={submit} className="flex flex-col gap-4" noValidate>
        {formError ? (
          <p role="alert" className="rounded-[var(--radius)] border border-[var(--danger)]/30 bg-[var(--danger-muted)] px-3 py-2 text-sm text-[var(--danger)]">
            {formError}
          </p>
        ) : null}

        <Field label="Product or service name" error={errors.name}>
          {(p) => (
            <Input
              {...p}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clear("name");
              }}
              placeholder="e.g. iPhone 13 screen replacement"
              autoFocus
            />
          )}
        </Field>

        <Field label="Description" error={errors.description}>
          {(p) => (
            <Textarea
              {...p}
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                clear("description");
              }}
              placeholder="The fault, what was agreed, accessories handed in…"
            />
          )}
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Cost (৳)" error={errors.cost} hint="0 is fine for warranty or free work">
            {(p) => (
              <Input
                {...p}
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                value={cost}
                onChange={(e) => {
                  setCost(e.target.value);
                  clear("cost");
                }}
              />
            )}
          </Field>
          <Field
            label="Status"
            error={errors.status}
            hint={completingNow ? "Saving with this status hands the linked serials back to their previous status." : undefined}
          >
            {(p) => (
              <Select
                {...p}
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  clear("status");
                }}
              >
                {statusOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <CustomerPicker value={customer} onChange={setCustomer} />
          <Field label="Technician" hint={isAdmin ? undefined : "Only a Super Admin can assign someone else."}>
            {(p) => (
              <Select {...p} value={technician} onChange={(e) => setTechnician(e.target.value)}>
                {technicianOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>

        {ticket ? (
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-[var(--text)]">Serial numbers</span>
            {ticket.serials.length ? (
              <ul className="flex flex-wrap gap-2">
                {ticket.serials.map((s) => (
                  <li key={s.serial} className="flex items-center gap-1.5">
                    <span className="font-mono text-xs">{s.serial}</span>
                    <Badge tone={serialTone(s.status)}>{serialStatusLabel(s.status)}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">No serials linked.</p>
            )}
            <p className="text-xs text-[var(--text-muted)]">Serials are linked when the ticket is created and can&apos;t be changed here.</p>
          </div>
        ) : (
          <Field
            label="Serial numbers being serviced"
            hint={
              serials.length
                ? `${serials.length} serial${serials.length === 1 ? "" : "s"}. They go "In service" until the ticket is completed or deleted.`
                : "Optional. One per line. Sold, available or returned units go \"In service\"."
            }
          >
            {(p) => <Textarea {...p} rows={3} className="font-mono" value={serialText} onChange={(e) => setSerialText(e.target.value)} placeholder={"SN123456\nSN123457"} />}
          </Field>
        )}
      </form>
    </Modal>
  );
}
