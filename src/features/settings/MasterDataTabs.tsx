"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2, UserCheck, Users, UserX } from "lucide-react";
import { useListState } from "@/components/patterns/ListPage";
import { useSession } from "@/components/shell/useSession";
import { Button, ConfirmDialog, Field, Input, Modal, StatTile, Textarea, useToast, type AppTableColumn } from "@/components/ui";
import { apiErrorMessage } from "@/lib/apiError";
import { formatNumber } from "@/lib/format";
import {
  useSettingsCategoriesQuery,
  useSettingsCategoryCreateMutation,
  useSettingsCategoryDeleteMutation,
  useSettingsCategoryUpdateMutation,
  useSettingsCustomerCreateMutation,
  useSettingsCustomerDeleteMutation,
  useSettingsCustomersQuery,
  useSettingsCustomerStatsQuery,
  useSettingsCustomerUpdateMutation,
  useSettingsSupplierCreateMutation,
  useSettingsSupplierDeleteMutation,
  useSettingsSuppliersQuery,
  useSettingsSupplierUpdateMutation,
  type Category,
  type Customer,
  type Party,
  type PartyInput,
  type Supplier,
} from "./api";
import { apiFieldErrors, isEmail, ListCard, orNull, RowActions, useDebounced } from "./shared";

const PAGE_SIZE = 10;
const muted = (text = "—") => <span className="text-[var(--text-subtle)]">{text}</span>;

// ---------------------------------------------------------------- customers

export function CustomersTab() {
  const toast = useToast();
  const { allowed } = useSession();
  const canWrite = allowed("customerWrite");
  const canDelete = allowed("recordDelete");

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search);
  useEffect(() => setPage(1), [q]);

  const { data, isLoading, isFetching, isError, refetch } = useSettingsCustomersQuery({ page, limit: PAGE_SIZE, search: q.trim() });
  const { data: stats } = useSettingsCustomerStatsQuery();
  const [create] = useSettingsCustomerCreateMutation();
  const [update] = useSettingsCustomerUpdateMutation();
  const [remove, removeState] = useSettingsCustomerDeleteMutation();

  const [editing, setEditing] = useState<Customer | "new" | null>(null);
  const [deleting, setDeleting] = useState<Customer | null>(null);

  const records = (c: Customer) => (c._count ? c._count.Sales + c._count.SalesReturn + c._count.Exchanges + c._count.Services : 0);

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await remove(deleting.id).unwrap();
      toast.success(`${deleting.name} deleted`);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't delete the customer."));
    }
    setDeleting(null);
  };

  const columns: AppTableColumn<Customer>[] = [
    { key: "code", header: "ID", render: (c) => <span className="font-mono text-xs text-[var(--accent)]">{c.custId}</span> },
    { key: "name", header: "Name", render: (c) => <span className="font-medium">{c.name}</span> },
    { key: "phone", header: "Phone", render: (c) => c.phone },
    { key: "email", header: "Email", hideOnMobile: true, render: (c) => c.email || muted() },
    { key: "address", header: "Address", hideOnMobile: true, className: "max-w-[16rem] truncate", render: (c) => c.address || muted() },
    { key: "records", header: "Records", align: "right", hideOnMobile: true, render: (c) => formatNumber(records(c)) },
    ...actionColumn<Customer>({ canWrite, canDelete, onEdit: setEditing, onDelete: setDeleting }),
  ];

  const addButton = canWrite ? (
    <Button size="sm" onClick={() => setEditing("new")}>
      <Plus className="h-4 w-4" /> Add customer
    </Button>
  ) : undefined;

  return (
    <div className="flex flex-col gap-4">
      <section aria-label="Customer summary" className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatTile label="Customers" value={stats ? formatNumber(stats.totalCustomers) : "—"} icon={<Users className="h-4 w-4" />} />
        <StatTile label="Have bought" value={stats ? formatNumber(stats.customersWithSales) : "—"} icon={<UserCheck className="h-4 w-4" />} />
        <StatTile label="No sales yet" value={stats ? formatNumber(stats.customersWithoutSales) : "—"} icon={<UserX className="h-4 w-4" />} className="col-span-2 lg:col-span-1" />
      </section>
      <ListCard
        title="Customers"
        description="Name and phone are required. Customers with sales, returns, exchanges or services can't be deleted."
        actions={addButton}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Name, phone, email or ID"
        columns={columns}
        rows={data?.customers ?? []}
        onRowClick={canWrite ? setEditing : undefined}
        loading={isLoading || (isFetching && !data)}
        error={isError}
        onRetry={refetch}
        empty={{ title: "No customers yet", description: "Customers added here or at the POS show up here.", action: addButton }}
        page={page}
        totalPages={Math.max(1, data?.totalPages ?? 1)}
        onPageChange={setPage}
        total={data?.totalCount ?? 0}
      />
      {editing ? (
        <PartyModal
          kind="customer"
          party={editing === "new" ? null : editing}
          onSave={(body) => (editing === "new" ? create(body) : update({ id: editing.id, body })).unwrap()}
          onClose={() => setEditing(null)}
        />
      ) : null}
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete ${deleting?.name ?? "customer"}?`}
        description={
          deleting && records(deleting) > 0
            ? `This customer has ${formatNumber(records(deleting))} sales, returns, exchanges or services, so the server will refuse. Those records have to go first.`
            : "This removes the customer for good. It can't be undone."
        }
        confirmLabel="Delete customer"
        busy={removeState.isLoading}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}

// ---------------------------------------------------------------- suppliers

const supplierText = (s: Supplier) => [s.suppId, s.name, s.phone, s.email, s.address].filter(Boolean).join(" ");

export function SuppliersTab() {
  const toast = useToast();
  const { allowed } = useSession();
  const canWrite = allowed("masterDataWrite");
  const canDelete = allowed("recordDelete");

  const { data, isLoading, isError, refetch } = useSettingsSuppliersQuery();
  const list = useListState(data, { searchText: supplierText, pageSize: PAGE_SIZE });
  const [create] = useSettingsSupplierCreateMutation();
  const [update] = useSettingsSupplierUpdateMutation();
  const [remove, removeState] = useSettingsSupplierDeleteMutation();

  const [editing, setEditing] = useState<Supplier | "new" | null>(null);
  const [deleting, setDeleting] = useState<Supplier | null>(null);

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await remove(deleting.id).unwrap();
      toast.success(`${deleting.name} deleted`);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't delete the supplier."));
    }
    setDeleting(null);
  };

  const columns: AppTableColumn<Supplier>[] = [
    { key: "code", header: "ID", render: (s) => <span className="font-mono text-xs text-[var(--accent)]">{s.suppId}</span> },
    { key: "name", header: "Name", render: (s) => <span className="font-medium">{s.name}</span> },
    { key: "phone", header: "Phone", render: (s) => s.phone },
    { key: "email", header: "Email", hideOnMobile: true, render: (s) => s.email || muted() },
    { key: "address", header: "Address", hideOnMobile: true, className: "max-w-[16rem] truncate", render: (s) => s.address || muted() },
    ...actionColumn<Supplier>({ canWrite, canDelete, onEdit: setEditing, onDelete: setDeleting }),
  ];

  const addButton = canWrite ? (
    <Button size="sm" onClick={() => setEditing("new")}>
      <Plus className="h-4 w-4" /> Add supplier
    </Button>
  ) : undefined;

  return (
    <>
      <ListCard
        title="Suppliers"
        description="Name and phone are required. Suppliers with purchases or received serials can't be deleted."
        actions={addButton}
        search={list.search}
        onSearchChange={list.setSearch}
        searchPlaceholder="Name, phone, email or ID"
        columns={columns}
        rows={list.pageRows}
        onRowClick={canWrite ? setEditing : undefined}
        loading={isLoading}
        error={isError}
        onRetry={refetch}
        empty={{ title: "No suppliers yet", description: "Add the suppliers you buy stock from.", action: addButton }}
        page={list.page}
        totalPages={list.totalPages}
        onPageChange={list.setPage}
        total={list.total}
      />
      {editing ? (
        <PartyModal
          kind="supplier"
          party={editing === "new" ? null : editing}
          onSave={(body) => (editing === "new" ? create(body) : update({ id: editing.id, body })).unwrap()}
          onClose={() => setEditing(null)}
        />
      ) : null}
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete ${deleting?.name ?? "supplier"}?`}
        description="This removes the supplier for good. The server refuses if any purchase, purchase return or received serial points to them."
        confirmLabel="Delete supplier"
        busy={removeState.isLoading}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}

// ---------------------------------------------------------------- categories

export function CategoriesTab() {
  const toast = useToast();
  const { allowed } = useSession();
  const canWrite = allowed("masterDataWrite");
  const canDelete = allowed("recordDelete");

  const { data, isLoading, isError, refetch } = useSettingsCategoriesQuery();
  const searchText = useCallback((c: Category) => c.name, []);
  const list = useListState(data, { searchText, pageSize: PAGE_SIZE });
  const [remove, removeState] = useSettingsCategoryDeleteMutation();

  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await remove(deleting.id).unwrap();
      toast.success(`${deleting.name} deleted`);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't delete the category."));
    }
    setDeleting(null);
  };

  const columns: AppTableColumn<Category>[] = [
    { key: "name", header: "Name", render: (c) => <span className="font-medium">{c.name}</span> },
    ...actionColumn<Category>({ canWrite, canDelete, onEdit: setEditing, onDelete: setDeleting }),
  ];

  const addButton = canWrite ? (
    <Button size="sm" onClick={() => setEditing("new")}>
      <Plus className="h-4 w-4" /> Add category
    </Button>
  ) : undefined;

  return (
    <>
      <ListCard
        title="Categories"
        description="Product categories. Names are unique; a category in use by a product can't be deleted."
        actions={addButton}
        search={list.search}
        onSearchChange={list.setSearch}
        searchPlaceholder="Category name"
        columns={columns}
        rows={list.pageRows}
        onRowClick={canWrite ? setEditing : undefined}
        loading={isLoading}
        error={isError}
        onRetry={refetch}
        empty={{ title: "No categories yet", description: "Add categories to group your products.", action: addButton }}
        page={list.page}
        totalPages={list.totalPages}
        onPageChange={list.setPage}
        total={list.total}
      />
      {editing ? <CategoryModal category={editing === "new" ? null : editing} onClose={() => setEditing(null)} /> : null}
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete ${deleting?.name ?? "category"}?`}
        description="This removes the category for good. The server refuses while any product uses it: move those products to another category first."
        confirmLabel="Delete category"
        busy={removeState.isLoading}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}

function CategoryModal({ category, onClose }: { category: Category | null; onClose: () => void }) {
  const toast = useToast();
  const [create, createState] = useSettingsCategoryCreateMutation();
  const [update, updateState] = useSettingsCategoryUpdateMutation();
  const busy = createState.isLoading || updateState.isLoading;
  const [name, setName] = useState(category?.name ?? "");
  const [error, setError] = useState<string | null>(null);

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    const value = name.trim();
    if (!value) return setError("Category name is required");
    try {
      if (category) await update({ id: category.id, name: value }).unwrap();
      else await create({ name: value }).unwrap();
      toast.success(category ? "Category renamed" : `${value} added`);
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't save the category."));
    }
  };

  return (
    <Modal
      open
      onClose={busy ? () => {} : onClose}
      title={category ? `Rename ${category.name}` : "Add category"}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={() => submit()} disabled={busy}>
            {busy ? "Saving…" : category ? "Save" : "Add category"}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate>
        <Field label="Name" error={error} hint={category ? "Products in this category show the new name." : undefined}>
          {(p) => (
            <Input
              {...p}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              autoFocus
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- shared bits

function actionColumn<T extends { id: number; name: string }>({
  canWrite,
  canDelete,
  onEdit,
  onDelete,
}: {
  canWrite: boolean;
  canDelete: boolean;
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
}): AppTableColumn<T>[] {
  if (!canWrite && !canDelete) return [];
  return [
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <RowActions>
          {canWrite ? (
            <Button variant="ghost" size="icon" aria-label={`Edit ${row.name}`} title="Edit" onClick={() => onEdit(row)}>
              <Pencil className="h-4 w-4" />
            </Button>
          ) : null}
          {canDelete ? (
            <Button variant="ghost" size="icon" aria-label={`Delete ${row.name}`} title="Delete" onClick={() => onDelete(row)}>
              <Trash2 className="h-4 w-4 text-[var(--danger)]" />
            </Button>
          ) : null}
        </RowActions>
      ),
    },
  ];
}

const PARTY_FIELDS = ["name", "phone", "email", "address"] as const;
type PartyField = (typeof PARTY_FIELDS)[number];

/** Create / edit a customer or supplier (same fields and rules on the server). */
function PartyModal({
  kind,
  party,
  onSave,
  onClose,
}: {
  kind: "customer" | "supplier";
  party: Party | null;
  onSave: (body: PartyInput) => Promise<unknown>;
  onClose: () => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<Record<PartyField, string>>({
    name: party?.name ?? "",
    phone: party?.phone ?? "",
    email: party?.email ?? "",
    address: party?.address ?? "",
  });
  const [errors, setErrors] = useState<Partial<Record<PartyField, string>>>({});

  const set = (f: PartyField) => (value: string) => {
    setForm((prev) => ({ ...prev, [f]: value }));
    setErrors((prev) => ({ ...prev, [f]: undefined }));
  };

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    const next: Partial<Record<PartyField, string>> = {};
    if (!form.name.trim()) next.name = "Name is required";
    if (!form.phone.trim()) next.phone = "Phone is required";
    if (form.email.trim() && !isEmail(form.email)) next.email = "Enter a valid email address";
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      // Empty email / address are sent as null, which clears them.
      await onSave({ name: form.name.trim(), phone: form.phone.trim(), email: orNull(form.email), address: orNull(form.address) });
      toast.success(party ? `${form.name.trim()} updated` : `${form.name.trim()} added`);
      onClose();
    } catch (err) {
      const { fields, form: message } = apiFieldErrors(err, PARTY_FIELDS);
      setErrors(fields);
      if (message) toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  const noun = kind === "customer" ? "customer" : "supplier";
  return (
    <Modal
      open
      onClose={busy ? () => {} : onClose}
      title={party ? `Edit ${party.name}` : `Add ${noun}`}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={() => submit()} disabled={busy}>
            {busy ? "Saving…" : party ? "Save changes" : `Add ${noun}`}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" error={errors.name}>
          {(p) => <Input {...p} value={form.name} onChange={(e) => set("name")(e.target.value)} autoFocus />}
        </Field>
        <Field label="Phone" error={errors.phone}>
          {(p) => <Input {...p} type="tel" value={form.phone} onChange={(e) => set("phone")(e.target.value)} />}
        </Field>
        <Field label="Email (optional)" error={errors.email} hint={`Must not belong to another ${noun}.`} className="sm:col-span-2">
          {(p) => <Input {...p} type="email" value={form.email} onChange={(e) => set("email")(e.target.value)} autoComplete="off" />}
        </Field>
        <Field label="Address (optional)" error={errors.address} className="sm:col-span-2">
          {(p) => <Textarea {...p} rows={2} value={form.address} onChange={(e) => set("address")(e.target.value)} />}
        </Field>
        <button type="submit" hidden aria-hidden tabIndex={-1} />
      </form>
    </Modal>
  );
}
