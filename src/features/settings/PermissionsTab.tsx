"use client";

import { useEffect, useMemo, useState } from "react";
import { Info } from "lucide-react";
import { Button, Card, EmptyState, ErrorBlock, Field, Select, SkeletonRows, useToast } from "@/components/ui";
import { apiErrorMessage } from "@/lib/apiError";
import {
  useSettingsPermissionRolesQuery,
  useSettingsPermissionsQuery,
  useSettingsRolePermissionsQuery,
  useSettingsRolePermissionsSaveMutation,
  type Permission,
  type PermissionFlags,
} from "./api";

const FLAGS = [
  { key: "can_view", label: "View" },
  { key: "can_create", label: "Create" },
  { key: "can_edit", label: "Edit" },
  { key: "can_delete", label: "Delete" },
] as const satisfies readonly { key: keyof PermissionFlags; label: string }[];

const NONE: PermissionFlags = { can_view: false, can_create: false, can_edit: false, can_delete: false };

type Matrix = Record<number, PermissionFlags>;

const sameMatrix = (a: Matrix, b: Matrix, ids: number[]) =>
  ids.every((id) => FLAGS.every(({ key }) => (a[id] ?? NONE)[key] === (b[id] ?? NONE)[key]));

/** "sale_create" → "Sale create" */
const permissionLabel = (p: Permission) => {
  const text = p.name.replace(/[_-]+/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export function PermissionsTab() {
  const { data: roles = [], isLoading: rolesLoading, isError: rolesError, refetch: refetchRoles } = useSettingsPermissionRolesQuery();
  const [roleId, setRoleId] = useState<number | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--info-muted)] p-3 text-sm text-[var(--text)]">
        <Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-[var(--info)]" />
        <p>
          Which pages and actions a user can reach is decided by their <strong>role</strong>, and the server enforces it on every request.
          This matrix is an optional, finer-grained layer stored per role; changing it does not widen or narrow what the server allows.
        </p>
      </div>

      <Card title="Role permissions" description="Pick a role, tick what it may do, then save.">
        {rolesError ? (
          <ErrorBlock title="Couldn't load roles" description="Check your connection and try again." onRetry={refetchRoles} />
        ) : (
          <div className="flex flex-col gap-4">
            <Field label="Role" className="max-w-xs">
              {(p) => (
                <Select {...p} value={roleId ?? ""} onChange={(e) => setRoleId(e.target.value ? Number(e.target.value) : null)} disabled={rolesLoading}>
                  <option value="">{rolesLoading ? "Loading roles…" : "Choose a role"}</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            {roleId ? (
              <RoleMatrix key={roleId} roleId={roleId} roleName={roles.find((r) => r.id === roleId)?.name ?? "this role"} />
            ) : (
              <EmptyState title="No role chosen" description="Choose a role to see and edit its permissions." />
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

function RoleMatrix({ roleId, roleName }: { roleId: number; roleName: string }) {
  const toast = useToast();
  const perms = useSettingsPermissionsQuery();
  const role = useSettingsRolePermissionsQuery(roleId);
  const [save, { isLoading: saving }] = useSettingsRolePermissionsSaveMutation();

  const saved = useMemo<Matrix>(() => {
    const m: Matrix = {};
    for (const rp of role.data?.rolePermissions ?? []) {
      m[rp.permission_id] = { can_view: rp.can_view, can_create: rp.can_create, can_edit: rp.can_edit, can_delete: rp.can_delete };
    }
    return m;
  }, [role.data]);
  const [matrix, setMatrix] = useState<Matrix>(saved);
  useEffect(() => setMatrix(saved), [saved]);

  const permissions = perms.data ?? [];
  const ids = permissions.map((p) => p.id);
  const dirty = !sameMatrix(matrix, saved, ids);

  const toggle = (id: number, key: keyof PermissionFlags) =>
    setMatrix((m) => ({ ...m, [id]: { ...(m[id] ?? NONE), [key]: !(m[id] ?? NONE)[key] } }));
  const setRow = (id: number, on: boolean) =>
    setMatrix((m) => ({ ...m, [id]: { can_view: on, can_create: on, can_edit: on, can_delete: on } }));
  const setColumn = (key: keyof PermissionFlags, on: boolean) =>
    setMatrix((m) => Object.fromEntries(ids.map((id) => [id, { ...(m[id] ?? NONE), [key]: on }])));

  const submit = async () => {
    try {
      await save({
        role_id: roleId,
        // Rows with nothing ticked are left out, like the server stores them.
        permissions: ids
          .map((id) => ({ permission_id: id, ...(matrix[id] ?? NONE) }))
          .filter((p) => p.can_view || p.can_create || p.can_edit || p.can_delete),
      }).unwrap();
      toast.success(`Permissions saved for ${roleName}`);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't save the permissions."));
    }
  };

  if (perms.isError || role.isError) {
    return (
      <ErrorBlock
        title="Couldn't load permissions"
        description="Check your connection and try again."
        onRetry={() => {
          perms.refetch();
          role.refetch();
        }}
       
      />
    );
  }
  if (perms.isLoading || role.isLoading) return <SkeletonRows rows={8} />;
  if (!permissions.length) return <EmptyState title="No permissions defined" description="The permission list on the server is empty." />;

  const columnAll = (key: keyof PermissionFlags) => ids.every((id) => (matrix[id] ?? NONE)[key]);

  return (
    <div className="flex flex-col gap-3">
      <div className="ui-table-wrap">
        <table className="ui-table">
          <caption className="sr-only">Permissions for {roleName}</caption>
          <thead>
            <tr>
              <th scope="col">Permission</th>
              {FLAGS.map(({ key, label }) => (
                <th key={key} scope="col" className="text-center">
                  <label className="inline-flex cursor-pointer flex-col items-center gap-1">
                    <span>{label}</span>
                    <input
                      type="checkbox"
                      checked={columnAll(key)}
                      onChange={(e) => setColumn(key, e.target.checked)}
                      aria-label={`${label}: all permissions`}
                      className="h-4 w-4 cursor-pointer accent-[var(--accent)]"
                    />
                  </label>
                </th>
              ))}
              <th scope="col" className="text-center">
                All
              </th>
            </tr>
          </thead>
          <tbody>
            {permissions.map((p) => {
              const flags = matrix[p.id] ?? NONE;
              const all = FLAGS.every(({ key }) => flags[key]);
              const label = permissionLabel(p);
              return (
                <tr key={p.id}>
                  <td>
                    <p className="font-medium text-[var(--text)]">{label}</p>
                    {p.description ? <p className="text-xs text-[var(--text-muted)]">{p.description}</p> : null}
                  </td>
                  {FLAGS.map(({ key, label: flagLabel }) => (
                    <td key={key} className="text-center">
                      <input
                        type="checkbox"
                        checked={flags[key]}
                        onChange={() => toggle(p.id, key)}
                        aria-label={`${label}: ${flagLabel}`}
                        className="h-4 w-4 cursor-pointer accent-[var(--accent)]"
                      />
                    </td>
                  ))}
                  <td className="text-center">
                    <input
                      type="checkbox"
                      checked={all}
                      onChange={(e) => setRow(p.id, e.target.checked)}
                      aria-label={`${label}: all actions`}
                      className="h-4 w-4 cursor-pointer accent-[var(--accent)]"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {dirty ? <p className="mr-auto text-xs text-[var(--warning)]">Unsaved changes</p> : null}
        <Button variant="secondary" disabled={!dirty || saving} onClick={() => setMatrix(saved)}>
          Discard
        </Button>
        <Button disabled={!dirty || saving} onClick={submit}>
          {saving ? "Saving…" : "Save permissions"}
        </Button>
      </div>
    </div>
  );
}
