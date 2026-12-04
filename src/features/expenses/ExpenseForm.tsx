"use client";

import { useState } from "react";
import { Button, Field, Input, Modal, Select, Textarea, useToast } from "@/components/ui";
import { apiErrorMessage } from "@/lib/apiError";
import { dhakaDayKey, formatMoney } from "@/lib/format";
import { useExpenseCategoriesQuery, useExpenseCreateMutation } from "./api";

type Errors = Partial<Record<"amount" | "date", string>>;

/** Add expense (spec §6.10). Expenses can't be edited or deleted afterwards, so the form says so. */
export function ExpenseForm({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const { data: categories, isLoading: loadingCategories, isError: categoriesFailed } = useExpenseCategoriesQuery();
  const [createExpense, { isLoading }] = useExpenseCreateMutation();

  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => dhakaDayKey(new Date()));
  const [description, setDescription] = useState("");
  const [vendor, setVendor] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const next: Errors = {};
    const value = Math.round(Number(amount));
    if (amount.trim() === "" || !Number.isFinite(value) || value <= 0) next.amount = "Enter an amount greater than 0";
    if (!date) next.date = "Choose the date";
    setErrors(next);
    if (Object.keys(next).length) return;

    try {
      const created = await createExpense({
        ...(categoryId ? { category_id: Number(categoryId) } : {}),
        amount: value,
        date,
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(vendor.trim() ? { vendor_name: vendor.trim() } : {}),
      }).unwrap();
      toast.success(`${created.expenseNo} added: ${formatMoney(created.amount)}`);
      onClose();
    } catch (err) {
      setFormError(apiErrorMessage(err, "Couldn't add the expense."));
    }
  }

  return (
    <Modal
      open
      onClose={isLoading ? () => {} : onClose}
      title="Add expense"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" form="expense-form" disabled={isLoading}>
            {isLoading ? "Saving…" : "Add expense"}
          </Button>
        </>
      }
    >
      <form id="expense-form" onSubmit={submit} className="flex flex-col gap-4" noValidate>
        {formError ? (
          <p role="alert" className="rounded-[var(--radius)] border border-[var(--danger)]/30 bg-[var(--danger-muted)] px-3 py-2 text-sm text-[var(--danger)]">
            {formError}
          </p>
        ) : null}

        <Field label="Category" hint={categoriesFailed ? "Couldn't load the categories. You can still save without one." : undefined}>
          {(p) => (
            <Select {...p} value={categoryId} onChange={(e) => setCategoryId(e.target.value)} disabled={loadingCategories}>
              <option value="">{loadingCategories ? "Loading…" : "No category"}</option>
              {(categories ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Amount (৳)" error={errors.amount}>
            {(p) => (
              <Input
                {...p}
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setErrors((prev) => ({ ...prev, amount: undefined }));
                }}
                autoFocus
              />
            )}
          </Field>
          <Field label="Date" error={errors.date}>
            {(p) => (
              <Input
                {...p}
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setErrors((prev) => ({ ...prev, date: undefined }));
                }}
              />
            )}
          </Field>
        </div>

        <Field label="Description" hint="Optional. Used as the title when no category is chosen.">
          {(p) => <Textarea {...p} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />}
        </Field>

        <Field label="Vendor" hint="Optional">
          {(p) => <Input {...p} value={vendor} onChange={(e) => setVendor(e.target.value)} placeholder="Who was paid" />}
        </Field>

        <p className="text-xs text-[var(--text-muted)]">Expenses can&apos;t be edited or deleted once added, so check the amount before saving.</p>
      </form>
    </Modal>
  );
}
