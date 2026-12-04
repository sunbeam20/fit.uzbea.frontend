import { api } from "@/state/api";

/**
 * Settings module endpoints. Shapes follow the backend:
 * fit.uzbea.backend/server/src/modules/{users,customers,suppliers,categories}.
 */

// ---- users / profile ----

export type UserStatus = "Active" | "Inactive";
export type Role = { id: number; name: string };

export type AppUser = {
  id: number;
  userId: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  status: UserStatus;
  role_id: number;
  createdAt: string;
  updatedAt: string;
  Roles: Role | null;
};

export type ProfileUpdate = {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  currentPassword?: string;
  newPassword?: string;
};

export type UsersQuery = { page: number; limit: number; search: string; role: string; status: string };

export type UsersPage = {
  users: AppUser[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
};

export type UserStats = {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  adminUsers: number;
  salesUsers: number;
  managerUsers: number;
  otherUsers: number;
};

export type UserCreate = {
  name: string;
  email: string;
  password: string;
  role_id: number;
  phone?: string;
  address?: string;
  status: UserStatus;
};

/** `password` resets it (admin); "" for phone / address clears them. */
export type UserUpdate = Partial<UserCreate>;

// ---- permissions ----

export type Permission = { id: number; name: string; description: string | null };

export type PermissionFlags = { can_view: boolean; can_create: boolean; can_edit: boolean; can_delete: boolean };

export type RolePermission = PermissionFlags & { id: number; role_id: number; permission_id: number; Permissions: Permission };

export type RoleWithPermissions = Role & { rolePermissions: RolePermission[] };

// ---- master data ----

export type Party = { id: number; name: string; phone: string; email: string | null; address: string | null };
export type Customer = Party & { custId: string; _count?: { Sales: number; SalesReturn: number; Exchanges: number; Services: number } };
export type Supplier = Party & { suppId: string };
export type PartyInput = { name: string; phone: string; email: string | null; address: string | null };

export type CustomersPage = {
  customers: Customer[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
};

export type CustomerStats = { totalCustomers: number; customersWithSales: number; customersWithoutSales: number };

export type Category = { id: number; name: string };

const settingsApi = api.injectEndpoints({
  endpoints: (build) => ({
    // Own profile (any signed-in user).
    settingsProfile: build.query<AppUser, void>({
      query: () => "/users/profile",
      transformResponse: (r: { user: AppUser }) => r.user,
      providesTags: [{ type: "User", id: "ME" }],
    }),
    settingsProfileUpdate: build.mutation<AppUser, ProfileUpdate>({
      query: (body) => ({ url: "/users/profile", method: "PUT", body }),
      transformResponse: (r: { user: AppUser }) => r.user,
      invalidatesTags: ["User"],
    }),

    // User administration (Super Admin).
    settingsUsers: build.query<UsersPage, UsersQuery>({
      query: (params) => ({ url: "/users", params }),
      transformResponse: (r: UsersPage & { success: boolean }) => ({
        users: r.users,
        totalCount: r.totalCount,
        currentPage: r.currentPage,
        totalPages: r.totalPages,
        hasNext: r.hasNext,
        hasPrev: r.hasPrev,
      }),
      providesTags: [{ type: "User", id: "LIST" }],
    }),
    settingsUserStats: build.query<UserStats, void>({
      query: () => "/users/stats",
      transformResponse: (r: { stats: UserStats }) => r.stats,
      providesTags: [{ type: "User", id: "STATS" }],
    }),
    settingsRoles: build.query<Role[], void>({
      query: () => "/users/roles",
      transformResponse: (r: { roles: Role[] }) => r.roles,
      providesTags: [{ type: "Role", id: "LIST" }],
    }),
    settingsUserCreate: build.mutation<AppUser, UserCreate>({
      query: (body) => ({ url: "/users", method: "POST", body }),
      transformResponse: (r: { user: AppUser }) => r.user,
      invalidatesTags: ["User"],
    }),
    settingsUserUpdate: build.mutation<AppUser, { id: number; body: UserUpdate }>({
      query: ({ id, body }) => ({ url: `/users/${id}`, method: "PUT", body }),
      transformResponse: (r: { user: AppUser }) => r.user,
      invalidatesTags: ["User"],
    }),
    settingsUserSetStatus: build.mutation<AppUser, { id: number; status: UserStatus }>({
      query: ({ id, status }) => ({ url: `/users/${id}/${status === "Active" ? "activate" : "deactivate"}`, method: "PUT" }),
      transformResponse: (r: { user: AppUser }) => r.user,
      invalidatesTags: ["User"],
    }),
    settingsUserDelete: build.mutation<{ message: string }, number>({
      query: (id) => ({ url: `/users/${id}`, method: "DELETE" }),
      invalidatesTags: ["User"],
    }),

    // Role permission matrix (permissionsAdmin).
    settingsPermissions: build.query<Permission[], void>({
      query: () => "/permission/permissions",
      transformResponse: (r: { permissions: Permission[] }) => r.permissions,
      providesTags: [{ type: "Permission", id: "LIST" }],
    }),
    settingsPermissionRoles: build.query<Role[], void>({
      query: () => "/permission/roles",
      transformResponse: (r: { roles: Role[] }) => r.roles,
      providesTags: [{ type: "Role", id: "LIST" }],
    }),
    settingsRolePermissions: build.query<RoleWithPermissions, number>({
      query: (roleId) => `/permission/roles/${roleId}/permissions`,
      transformResponse: (r: { role: RoleWithPermissions }) => r.role,
      providesTags: (_r, _e, roleId) => [{ type: "Permission", id: `ROLE-${roleId}` }],
    }),
    settingsRolePermissionsSave: build.mutation<{ message: string }, { role_id: number; permissions: (PermissionFlags & { permission_id: number })[] }>({
      query: (body) => ({ url: "/permission/roles/permissions", method: "PUT", body }),
      invalidatesTags: (_r, _e, { role_id }) => [{ type: "Permission", id: `ROLE-${role_id}` }],
    }),

    // Customers (server-paged).
    settingsCustomers: build.query<CustomersPage, { page: number; limit: number; search: string }>({
      query: (params) => ({ url: "/customer/pagination", params }),
      providesTags: [{ type: "Customer", id: "LIST" }],
    }),
    settingsCustomerStats: build.query<CustomerStats, void>({
      query: () => "/customer/stats",
      providesTags: [{ type: "Customer", id: "STATS" }],
    }),
    settingsCustomerCreate: build.mutation<Customer, PartyInput>({
      query: (body) => ({ url: "/customer", method: "POST", body }),
      invalidatesTags: ["Customer"],
    }),
    settingsCustomerUpdate: build.mutation<Customer, { id: number; body: PartyInput }>({
      query: ({ id, body }) => ({ url: `/customer/${id}`, method: "PUT", body }),
      invalidatesTags: ["Customer"],
    }),
    settingsCustomerDelete: build.mutation<{ message: string }, number>({
      query: (id) => ({ url: `/customer/${id}`, method: "DELETE" }),
      invalidatesTags: ["Customer", "DashboardMetrics"],
    }),

    // Suppliers (full list).
    settingsSuppliers: build.query<Supplier[], void>({
      query: () => "/supplier",
      providesTags: [{ type: "Supplier", id: "LIST" }],
    }),
    settingsSupplierCreate: build.mutation<Supplier, PartyInput>({
      query: (body) => ({ url: "/supplier", method: "POST", body }),
      invalidatesTags: ["Supplier"],
    }),
    settingsSupplierUpdate: build.mutation<Supplier, { id: number; body: PartyInput }>({
      query: ({ id, body }) => ({ url: `/supplier/${id}`, method: "PUT", body }),
      invalidatesTags: ["Supplier"],
    }),
    settingsSupplierDelete: build.mutation<{ message: string }, number>({
      query: (id) => ({ url: `/supplier/${id}`, method: "DELETE" }),
      invalidatesTags: ["Supplier"],
    }),

    // Categories (full list).
    settingsCategories: build.query<Category[], void>({
      query: () => "/categories",
      providesTags: [{ type: "Category", id: "LIST" }],
    }),
    settingsCategoryCreate: build.mutation<Category, { name: string }>({
      query: (body) => ({ url: "/categories", method: "POST", body }),
      invalidatesTags: ["Category"],
    }),
    settingsCategoryUpdate: build.mutation<Category, { id: number; name: string }>({
      query: ({ id, name }) => ({ url: `/categories/${id}`, method: "PUT", body: { name } }),
      // Product lists show the category name.
      invalidatesTags: ["Category", "Product"],
    }),
    settingsCategoryDelete: build.mutation<{ message: string }, number>({
      query: (id) => ({ url: `/categories/${id}`, method: "DELETE" }),
      invalidatesTags: ["Category"],
    }),
  }),
});

export const {
  useSettingsProfileQuery,
  useSettingsProfileUpdateMutation,
  useSettingsUsersQuery,
  useSettingsUserStatsQuery,
  useSettingsRolesQuery,
  useSettingsUserCreateMutation,
  useSettingsUserUpdateMutation,
  useSettingsUserSetStatusMutation,
  useSettingsUserDeleteMutation,
  useSettingsPermissionsQuery,
  useSettingsPermissionRolesQuery,
  useSettingsRolePermissionsQuery,
  useSettingsRolePermissionsSaveMutation,
  useSettingsCustomersQuery,
  useSettingsCustomerStatsQuery,
  useSettingsCustomerCreateMutation,
  useSettingsCustomerUpdateMutation,
  useSettingsCustomerDeleteMutation,
  useSettingsSuppliersQuery,
  useSettingsSupplierCreateMutation,
  useSettingsSupplierUpdateMutation,
  useSettingsSupplierDeleteMutation,
  useSettingsCategoriesQuery,
  useSettingsCategoryCreateMutation,
  useSettingsCategoryUpdateMutation,
  useSettingsCategoryDeleteMutation,
} = settingsApi;
