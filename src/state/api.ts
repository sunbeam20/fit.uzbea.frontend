import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from "@reduxjs/toolkit/query/react";
import { API_BASE_URL } from "@/lib/config";
import { logout } from "./authSlice";

/**
 * The one RTK Query API. Each feature adds its own typed endpoints with
 * api.injectEndpoints (src/features/<module>/api.ts); this file only holds
 * the connection, auth handling, cache tags and sign-in / sign-up.
 */

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: (headers) => {
    headers.set("Content-Type", "application/json");
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return headers;
  },
});

/** A 401 on anything but the auth calls means the session ended: sign out and go to /login. */
const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions);
  if (result.error?.status === 401) {
    const url = typeof args === "string" ? args : args.url;
    if (!/\/auth\/(login|register|logout)/.test(url)) {
      api.dispatch(logout());
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
        window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
      }
    }
  }
  return result;
};

export const api = createApi({
  baseQuery,
  reducerPath: "api",
  tagTypes: [
    "DashboardMetrics",
    "Product",
    "Category",
    "ProductSales",
    "ProductExchanges",
    "ProductSalesReturns",
    "ProductPurchases",
    "SalesReturn",
    "PurchaseReturn",
    "Exchange",
    "Service",
    "Sale",
    "Customer",
    "Purchase",
    "User",
    "Supplier",
    "Permission",
    "Role",
    "Expense",
  ],
  endpoints: (build) => ({
    login: build.mutation<AuthResponse, { email: string; password: string }>({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
    }),
    register: build.mutation<AuthResponse, { name: string; email: string; password: string; password_confirmation: string }>({
      query: (body) => ({ url: "/auth/register", method: "POST", body }),
    }),
  }),
});

/** /auth/login and /auth/register (backend modules/users). */
export type AuthResponse = {
  token: string;
  user: {
    id: number;
    userId: string;
    name: string;
    email: string;
    phone?: string | null;
    address?: string | null;
    status: string;
    role_id: number;
    role?: string;
    Roles: { id: number; name: string } | null;
    createdAt?: string;
    updatedAt?: string;
  };
};

export const { useLoginMutation, useRegisterMutation } = api;
