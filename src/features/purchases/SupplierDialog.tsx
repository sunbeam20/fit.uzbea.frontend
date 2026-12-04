"use client";

import { useState } from "react";
import { Button, Field, Input, Modal, Textarea, useToast } from "@/components/ui";
import { apiErrorMessage } from "@/lib/apiError";
import { usePurchaseSupplierCreateMutation, type Supplier } from "./api";

/** Quick "New supplier" from the purchase form (POST /supplier: name and phone required). */
export function SupplierDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (s: Supplier) => void }) {
  const toast = useToast();
  const [createSupplier, { isLoading }] = usePurchaseSupplierCreateMutation();
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "" });
  const [errors, setErrors] = useState<{ name?: string; phone?: string; form?: string }>({});

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((er) => ({ ...er, [key]: undefined, form: undefined }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!form.name.trim()) next.name = "Name is required";
    if (!form.phone.trim()) next.phone = "Phone is required";
    if (next.name || next.phone) return setErrors(next);
    try {
      const supplier = await createSupplier({
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        address: form.address.trim() || null,
      }).unwrap();
      toast.success(`${supplier.name} added`);
      onCreated(supplier);
    } catch (err) {
      setErrors({ form: apiErrorMessage(err, "Couldn't add the supplier.") });
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="New supplier"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="new-supplier-form" disabled={isLoading}>{isLoading ? "Saving…" : "Add supplier"}</Button>
        </>
      }
    >
      <form id="new-supplier-form" onSubmit={submit} className="flex flex-col gap-4" noValidate>
        {errors.form ? <p role="alert" className="text-sm text-[var(--danger)]">{errors.form}</p> : null}
        <Field label="Name" error={errors.name}>
          {(p) => <Input {...p} value={form.name} onChange={set("name")} autoFocus />}
        </Field>
        <Field label="Phone" error={errors.phone}>
          {(p) => <Input {...p} type="tel" inputMode="tel" value={form.phone} onChange={set("phone")} />}
        </Field>
        <Field label="Email (optional)">
          {(p) => <Input {...p} type="email" value={form.email} onChange={set("email")} />}
        </Field>
        <Field label="Address (optional)">
          {(p) => <Textarea {...p} rows={2} value={form.address} onChange={set("address")} />}
        </Field>
      </form>
    </Modal>
  );
}
