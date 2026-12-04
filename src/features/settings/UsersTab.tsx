"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Power, ShieldCheck, Trash2, UserCheck, Users, UserX } from "lucide-react";
import { useSession } from "@/components/shell/useSession";
import {
  Badge,
  Button,
  ConfirmDialog,
  Field,
  Input,
  Modal,
  Select,
  StatTile,
  Textarea,
  useToast,
  type AppTableColumn,
} from "@/components/ui";
import { apiErrorMessage } from "@/lib/apiError";
import { formatDate, formatNumber } from "@/lib/format";
import { statusTone } from "@/lib/statusTone";
import {
  useSettingsRolesQuery,
  useSettingsUserCreateMutation,
  useSettingsUserDeleteMutation,
  useSettingsUserSetStatusMutation,
  useSettingsUserStatsQuery,
  useSettingsUserUpdateMutation,
  useSettingsUsersQuery,
  type AppUser,
  type Role,
  type UserStatus,
} from "./api";
import { apiFieldErrors, isEmail, ListCard, RowActions, useDebounced } from "./shared";

const PAGE_SIZE = 10;

export function UsersTab() {
  const toast = useToast();
  const { user: me } = useSession();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const q = useDebounced(search);

  useEffect(() => setPage(1), [q, role, status]);

  const { data, isLoading, isFetching, isError, refetch } = useSettingsUsersQuery({ page, limit: PAGE_SIZE, search: q.trim(), role, status });
  const { data: stats, isLoading: statsLoading } = useSettingsUserStatsQuery();
  const { data: roles = [] } = useSettingsRolesQuery();

  const [editing, setEditing] = useState<AppUser | "new" | null>(null);
  const [toggling, setToggling] = useState<AppUser | null>(null);
  const [deleting, setDeleting] = useState<AppUser | null>(null);
  const [setUserStatus, statusState] = useSettingsUserSetStatusMutation();
  const [deleteUser, deleteState] = useSettingsUserDeleteMutation();

  const isMe = (u: AppUser) => u.id === me?.id;

  const confirmToggle = async () => {
    if (!toggling) return;
    const next: UserStatus = toggling.status === "Active" ? "Inactive" : "Active";
    try {
      await setUserStatus({ id: toggling.id, status: next }).unwrap();
      toast.success(`${toggling.name} ${next === "Active" ? "activated" : "deactivated"}`);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't change the user's status."));
    }
    setToggling(null);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await deleteUser(deleting.id).unwrap();
      toast.success(`${deleting.name} deleted`);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't delete the user."));
    }
    setDeleting(null);
  };

  const columns: AppTableColumn<AppUser>[] = [
    { key: "code", header: "ID", hideOnMobile: true, render: (u) => <span className="font-mono text-xs text-[var(--accent)]">{u.userId}</span> },
    {
      key: "name",
      header: "Name",
      render: (u) => (
        <div className="min-w-0">
          <p className="font-medium text-[var(--text)]">
            {u.name}
            {isMe(u) ? <span className="ml-1.5 text-xs font-normal text-[var(--text-muted)]">(you)</span> : null}
          </p>
          <p className="truncate text-xs text-[var(--text-muted)]">{u.email}</p>
        </div>
      ),
    },
    { key: "role", header: "Role", render: (u) => u.Roles?.name ?? "—" },
    { key: "phone", header: "Phone", hideOnMobile: true, render: (u) => u.phone || <span className="text-[var(--text-subtle)]">—</span> },
    { key: "since", header: "Added", hideOnMobile: true, render: (u) => formatDate(u.createdAt) },
    { key: "status", header: "Status", render: (u) => <Badge tone={statusTone(u.status)}>{u.status}</Badge> },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (u) => (
        <RowActions>
          <Button variant="ghost" size="icon" aria-label={`Edit ${u.name}`} title="Edit" onClick={() => setEditing(u)}>
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`${u.status === "Active" ? "Deactivate" : "Activate"} ${u.name}`}
            title={u.status === "Active" ? "Deactivate" : "Activate"}
            onClick={() => setToggling(u)}
          >
            <Power className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" aria-label={`Delete ${u.name}`} title="Delete" onClick={() => setDeleting(u)}>
            <Trash2 className="h-4 w-4 text-[var(--danger)]" />
          </Button>
        </RowActions>
      ),
    },
  ];

  const addButton = (
    <Button size="sm" onClick={() => setEditing("new")}>
      <Plus className="h-4 w-4" /> Add user
    </Button>
  );

  const tiles = [
    { label: "Users", value: stats?.totalUsers, icon: <Users className="h-4 w-4" /> },
    { label: "Active", value: stats?.activeUsers, icon: <UserCheck className="h-4 w-4" /> },
    { label: "Inactive", value: stats?.inactiveUsers, icon: <UserX className="h-4 w-4" />, hint: "Can't sign in" },
    { label: "Admins", value: stats?.adminUsers, icon: <ShieldCheck className="h-4 w-4" />, hint: "Admin, Administrator, Super Admin" },
  ];

  return (
    <div className="flex flex-col gap-4">
      <section aria-label="User summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <StatTile key={t.label} label={t.label} value={statsLoading || t.value === undefined ? "—" : formatNumber(t.value)} hint={t.hint} icon={t.icon} />
        ))}
      </section>

      <ListCard
        title="Users"
        description="Accounts that can sign in. Inactive users can't sign in; their records stay."
        actions={addButton}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Name, email or user ID"
        filters={
          <>
            <Select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)} className="w-44">
              <option value="all">All roles</option>
              {roles.map((r) => (
                <option key={r.id} value={r.name}>
                  {r.name}
                </option>
              ))}
            </Select>
            <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="w-36">
              <option value="all">All statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </Select>
          </>
        }
        columns={columns}
        rows={data?.users ?? []}
        onRowClick={setEditing}
        loading={isLoading || (isFetching && !data)}
        error={isError}
        onRetry={refetch}
        empty={{ title: role !== "all" || status !== "all" ? "No users match these filters" : "No users yet", action: addButton }}
        page={page}
        totalPages={Math.max(1, data?.totalPages ?? 1)}
        onPageChange={setPage}
        total={data?.totalCount ?? 0}
      />

      {editing ? <UserModal user={editing === "new" ? null : editing} roles={roles} isMe={editing !== "new" && isMe(editing)} onClose={() => setEditing(null)} /> : null}

      <ConfirmDialog
        open={Boolean(toggling)}
        title={toggling?.status === "Active" ? `Deactivate ${toggling?.name}?` : `Activate ${toggling?.name}?`}
        description={
          toggling?.status === "Active"
            ? "They won't be able to sign in until you activate them again. Their sales, purchases and other records stay."
            : "They will be able to sign in again with their current password."
        }
        confirmLabel={toggling?.status === "Active" ? "Deactivate" : "Activate"}
        tone={toggling?.status === "Active" ? "danger" : "primary"}
        busy={statusState.isLoading}
        onConfirm={confirmToggle}
        onCancel={() => setToggling(null)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete ${deleting?.name ?? "user"}?`}
        description="This removes the account for good. Users who have recorded sales, purchases, returns, services, expenses or products can't be deleted: deactivate them instead."
        confirmLabel="Delete user"
        busy={deleteState.isLoading}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}

const USER_FIELDS = ["name", "email", "password", "newPassword", "role_id", "phone", "address", "status"] as const;
type UserField = (typeof USER_FIELDS)[number];

function UserModal({ user, roles, isMe, onClose }: { user: AppUser | null; roles: Role[]; isMe: boolean; onClose: () => void }) {
  const toast = useToast();
  const [create, createState] = useSettingsUserCreateMutation();
  const [update, updateState] = useSettingsUserUpdateMutation();
  const busy = createState.isLoading || updateState.isLoading;
  const [form, setForm] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    password: "",
    newPassword: "",
    role_id: user ? String(user.role_id) : "",
    phone: user?.phone ?? "",
    address: user?.address ?? "",
    status: (user?.status ?? "Active") as UserStatus,
  });
  const [errors, setErrors] = useState<Partial<Record<UserField, string>>>({});

  const set = (f: UserField) => (value: string) => {
    setForm((prev) => ({ ...prev, [f]: value }));
    setErrors((prev) => ({ ...prev, [f]: undefined }));
  };

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    const next: Partial<Record<UserField, string>> = {};
    if (!form.name.trim()) next.name = "Name is required";
    if (!form.email.trim()) next.email = "Email is required";
    else if (!isEmail(form.email)) next.email = "Enter a valid email address";
    if (!user && form.password.length < 6) next.password = "Use at least 6 characters";
    if (user && form.newPassword && form.newPassword.length < 6) next.newPassword = "Use at least 6 characters";
    if (!form.role_id) next.role_id = "Choose a role";
    setErrors(next);
    if (Object.keys(next).length) return;

    const common = {
      name: form.name.trim(),
      email: form.email.trim(),
      role_id: Number(form.role_id),
      status: form.status,
    };
    try {
      if (user) {
        // "" clears phone / address; the password is sent only when filled.
        await update({
          id: user.id,
          body: {
            ...common,
            phone: form.phone.trim(),
            address: form.address.trim(),
            ...(form.newPassword ? { password: form.newPassword } : {}),
          },
        }).unwrap();
        toast.success(`${common.name} updated`);
      } else {
        await create({ ...common, phone: form.phone.trim() || undefined, address: form.address.trim() || undefined, password: form.password }).unwrap();
        toast.success(`${common.name} added`);
      }
      onClose();
    } catch (err) {
      const { fields, form: message } = apiFieldErrors(err, USER_FIELDS);
      // On edit the server names the reset field "password".
      if (user && fields.password) {
        fields.newPassword = fields.password;
        delete fields.password;
      }
      setErrors(fields);
      if (message) toast.error(message);
    }
  };

  return (
    <Modal
      open
      onClose={busy ? () => {} : onClose}
      title={user ? `Edit ${user.name}` : "Add user"}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={() => submit()} disabled={busy}>
            {busy ? "Saving…" : user ? "Save changes" : "Add user"}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" error={errors.name}>
          {(p) => <Input {...p} value={form.name} onChange={(e) => set("name")(e.target.value)} autoFocus />}
        </Field>
        <Field label="Email" error={errors.email}>
          {(p) => <Input {...p} type="email" value={form.email} onChange={(e) => set("email")(e.target.value)} autoComplete="off" />}
        </Field>
        {user ? (
          <Field label="New password (optional)" error={errors.newPassword} hint="Leave empty to keep the current one. If filled (6+ characters), it replaces the user's password.">
            {(p) => <Input {...p} type="password" value={form.newPassword} onChange={(e) => set("newPassword")(e.target.value)} autoComplete="new-password" />}
          </Field>
        ) : (
          <Field label="Password" error={errors.password} hint="At least 6 characters. Share it with the user privately.">
            {(p) => <Input {...p} type="password" value={form.password} onChange={(e) => set("password")(e.target.value)} autoComplete="new-password" />}
          </Field>
        )}
        <Field label="Role" error={errors.role_id} hint={isMe ? "You can't demote your own Super Admin account." : "Decides which pages and actions the user can reach."}>
          {(p) => (
            <Select {...p} value={form.role_id} onChange={(e) => set("role_id")(e.target.value)}>
              <option value="">Choose a role</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Phone" error={errors.phone}>
          {(p) => <Input {...p} type="tel" value={form.phone} onChange={(e) => set("phone")(e.target.value)} />}
        </Field>
        <Field label="Status" error={errors.status} hint="Inactive users can't sign in.">
          {(p) => (
            <Select {...p} value={form.status} onChange={(e) => set("status")(e.target.value)}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </Select>
          )}
        </Field>
        <Field label="Address" error={errors.address} className="sm:col-span-2">
          {(p) => <Textarea {...p} rows={2} value={form.address} onChange={(e) => set("address")(e.target.value)} />}
        </Field>
        {/* Enter in a text box submits. */}
        <button type="submit" hidden aria-hidden tabIndex={-1} />
      </form>
    </Modal>
  );
}
