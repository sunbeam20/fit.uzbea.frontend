/**
 * Who may do what, mirroring the API's policy map
 * (fit.uzbea.backend/server/src/auth/roles.ts, spec §8). The API enforces
 * these; the UI uses them to hide actions a user can't take (spec §10.1).
 * Keep the two in step when roles change.
 */

export const SUPER_ADMIN = "Super Admin";

const ALIAS_GROUPS: string[][] = [
  ["Admin", "Administrator", SUPER_ADMIN],
  ["Sales", "Sales Executive"],
  ["Sales Manager"],
  ["Manager", "Store Manager"],
  ["Purchase", "Purchase Manager"],
  ["Inventory", "Inventory Manager"],
  ["Technician", "Service Technician"],
  ["Accountant"],
  ["Customer Support"],
];

function expandRoles(roles: readonly string[]): Set<string> {
  const allowed = new Set<string>();
  for (const role of roles) {
    allowed.add(role);
    if (role.toLowerCase() === SUPER_ADMIN.toLowerCase()) continue;
    ALIAS_GROUPS.find((g) => g.some((n) => n.toLowerCase() === role.toLowerCase()))?.forEach((n) => allowed.add(n));
  }
  return allowed;
}

const SALES = ["Sales", "Sales Manager"];
const PURCHASE = ["Purchase", "Inventory"];
const MANAGEMENT = ["Manager", "Admin"];

export const POLICIES = {
  productWrite: ["Inventory", "Purchase", ...MANAGEMENT],
  productDelete: MANAGEMENT,
  inventoryReconcile: ["Admin"],
  salesWrite: [...SALES, ...MANAGEMENT],
  purchaseWrite: [...PURCHASE, ...MANAGEMENT],
  serviceWrite: ["Technician", ...SALES, ...MANAGEMENT],
  expenseWrite: ["Accountant", ...SALES, ...MANAGEMENT],
  customerWrite: [...SALES, "Customer Support", ...MANAGEMENT],
  masterDataWrite: [...PURCHASE, ...MANAGEMENT],
  recordDelete: MANAGEMENT,
  usersAdmin: [SUPER_ADMIN],
  reportsView: ["Accountant", ...MANAGEMENT],
  permissionsAdmin: ["Admin"],
} as const;

export type Policy = keyof typeof POLICIES;

/** True when a user with this role may perform the policy's actions. */
export function can(role: string | null | undefined, policy: Policy): boolean {
  if (!role) return false;
  if (role === SUPER_ADMIN) return true;
  return expandRoles(POLICIES[policy]).has(role);
}
