"use client";

import { useEffect, useRef, useState } from "react";
import { UserPlus, UserRound, X } from "lucide-react";
import { Button, Field, Input, Modal, useToast } from "@/components/ui";
import { apiErrorMessage } from "@/lib/apiError";
import { usePosCustomerCreateMutation, usePosCustomerSearchQuery, type PosCustomer } from "./api";

/** Compact customer control on the cart (spec §9: not a third pane). Empty = walk-in. */
export function CustomerBar({ customer, onChange }: { customer: PosCustomer | null; onChange: (c: PosCustomer | null) => void }) {
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(query.trim()), 250);
    return () => window.clearTimeout(t);
  }, [query]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !boxRef.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const { data, isFetching } = usePosCustomerSearchQuery(debounced, { skip: debounced.length < 2 });

  if (customer) {
    return (
      <div className="flex items-center gap-3 rounded-[var(--radius)] bg-[var(--bg-muted)] px-3 py-2">
        <UserRound className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-medium text-[var(--text)]">{customer.name}</p>
          <p className="truncate text-xs text-[var(--text-muted)]">{customer.phone}</p>
        </div>
        <Button variant="ghost" size="icon" aria-label="Remove customer (walk-in)" onClick={() => onChange(null)}>
          <X className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div ref={boxRef} className="relative flex gap-2">
      <Input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Walk-in · search customer by name or phone"
        aria-label="Customer"
        autoComplete="off"
      />
      <Button variant="secondary" size="icon" aria-label="Add new customer" title="Add new customer" onClick={() => setAdding(true)}>
        <UserPlus className="h-4 w-4" />
      </Button>
      {open && debounced.length >= 2 ? (
        <ul role="listbox" aria-label="Customers" className="absolute left-0 right-11 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-elevated)] py-1 shadow-[var(--shadow-lg)]">
          {isFetching && !data ? (
            <li className="px-3 py-2 text-sm text-[var(--text-muted)]">Searching…</li>
          ) : data?.length ? (
            data.map((c) => (
              <li key={c.id} role="option" aria-selected={false}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(c);
                    setQuery("");
                    setOpen(false);
                  }}
                  className="flex w-full flex-col px-3 py-2 text-left hover:bg-[var(--bg-muted)]"
                >
                  <span className="text-sm text-[var(--text)]">{c.name}</span>
                  <span className="text-xs text-[var(--text-muted)]">{c.phone}</span>
                </button>
              </li>
            ))
          ) : (
            <li className="px-3 py-2 text-sm text-[var(--text-muted)]">
              No match.{" "}
              <button type="button" className="font-medium text-[var(--accent)] hover:underline" onClick={() => setAdding(true)}>
                Add &quot;{debounced}&quot;
              </button>
            </li>
          )}
        </ul>
      ) : null}
      {adding ? (
        <NewCustomerDialog
          initial={debounced}
          onClose={() => setAdding(false)}
          onCreated={(c) => {
            onChange(c);
            setQuery("");
            setOpen(false);
            setAdding(false);
          }}
        />
      ) : null}
    </div>
  );
}

function NewCustomerDialog({ initial, onClose, onCreated }: { initial: string; onClose: () => void; onCreated: (c: PosCustomer) => void }) {
  const toast = useToast();
  const [create, { isLoading }] = usePosCustomerCreateMutation();
  const looksLikePhone = /^[+\d][\d\s-]{4,}$/.test(initial);
  const [name, setName] = useState(looksLikePhone ? "" : initial);
  const [phone, setPhone] = useState(looksLikePhone ? initial : "");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<{ name?: string; phone?: string; email?: string; form?: string }>({});

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Name is required";
    if (!phone.trim()) next.phone = "Phone is required";
    if (email && !/^\S+@\S+\.\S+$/.test(email)) next.email = "Enter a valid email address";
    setErrors(next);
    if (Object.keys(next).length) return;
    try {
      const c = await create({ name: name.trim(), phone: phone.trim(), email: email.trim() || null }).unwrap();
      toast.success(`${c.name} added`);
      onCreated(c);
    } catch (err) {
      setErrors({ form: apiErrorMessage(err, "Couldn't add the customer.") });
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="New customer"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="pos-new-customer" disabled={isLoading}>{isLoading ? "Adding…" : "Add customer"}</Button>
        </>
      }
    >
      <form id="pos-new-customer" onSubmit={submit} className="flex flex-col gap-4" noValidate>
        {errors.form ? <p role="alert" className="text-sm text-[var(--danger)]">{errors.form}</p> : null}
        <Field label="Name" error={errors.name}>
          {(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} autoFocus={!looksLikePhone} />}
        </Field>
        <Field label="Phone" error={errors.phone}>
          {(p) => <Input {...p} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoFocus={looksLikePhone} />}
        </Field>
        <Field label="Email (optional)" error={errors.email}>
          {(p) => <Input {...p} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
      </form>
    </Modal>
  );
}
