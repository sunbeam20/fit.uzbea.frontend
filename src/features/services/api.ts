import { api } from "@/state/api";

/** Shape returned by the API's /service routes (backend modules/services, toServiceDto). */

export type ServiceSerial = { serial: string; status: string };

export type ServiceTicket = {
  id: number;
  service_number: string;
  /** "Walk-in Customer" when no customer is linked. */
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  service_product_name: string;
  service_description: string;
  service_cost: number;
  service_status: string;
  /** "Unassigned" when no technician is linked. */
  assigned_technician: string;
  technician_id: number | null;
  customer_id: number | null;
  serials: ServiceSerial[];
  date: string;
  created_at: string;
  updated_at: string;
};

/** Body for POST / PUT /service (snake_case, as the backend's normalize() accepts). */
export type ServiceInput = {
  service_product_name?: string;
  service_description?: string;
  service_cost?: number;
  service_status?: string;
  customer_id?: number | null;
  user_id?: number | null;
  /** Create only: the backend links these and moves them to InService. Ignored on update. */
  product_serials?: string[];
};

export type CustomerHit = { id: number; custId: string; name: string; phone: string; email?: string | null };
export type StaffUser = { id: number; userId?: string; name: string; email?: string; status?: string };

/** Spec §4.1: completion is a case-insensitive match (same set as services.schema.ts). */
const COMPLETED = new Set(["completed", "complete", "done", "delivered", "closed"]);
export const isCompletedStatus = (status: string | null | undefined) => COMPLETED.has(String(status ?? "").trim().toLowerCase());

/** Suggested statuses; the backend accepts any non-empty text. */
export const SERVICE_STATUSES = ["Received", "In progress", "Waiting for parts", "Completed", "Delivered"] as const;

/** One serial per line (commas also split), trimmed and de-duplicated. */
export function parseSerials(text: string): string[] {
  return [...new Set(text.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean))];
}

/** "InService" → "In service". */
export const serialStatusLabel = (status: string) => (status === "InService" ? "In service" : status);

const servicesApi = api.injectEndpoints({
  endpoints: (build) => ({
    servicesList: build.query<ServiceTicket[], void>({
      query: () => "/service",
      providesTags: (rows) => [{ type: "Service" as const, id: "LIST" }, ...(rows ?? []).map((s) => ({ type: "Service" as const, id: s.id }))],
    }),
    serviceById: build.query<ServiceTicket, number>({
      query: (id) => `/service/${id}`,
      providesTags: (_r, _e, id) => [{ type: "Service", id }],
    }),
    serviceCreate: build.mutation<ServiceTicket, ServiceInput>({
      query: (body) => ({ url: "/service", method: "POST", body }),
      invalidatesTags: [{ type: "Service", id: "LIST" }, "Product", "DashboardMetrics"],
    }),
    serviceUpdate: build.mutation<ServiceTicket, { id: number; body: ServiceInput }>({
      query: ({ id, body }) => ({ url: `/service/${id}`, method: "PUT", body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: "Service", id }, { type: "Service", id: "LIST" }, "Product", "DashboardMetrics"],
    }),
    serviceDelete: build.mutation<{ message: string }, number>({
      query: (id) => ({ url: `/service/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Service", id: "LIST" }, "Product", "DashboardMetrics"],
    }),
    serviceCustomerSearch: build.query<CustomerHit[], string>({
      query: (query) => ({ url: "/customer/search", params: { query } }),
      providesTags: [{ type: "Customer", id: "LIST" }],
    }),
    /** Super Admin only (GET /users needs usersAdmin). */
    serviceStaff: build.query<StaffUser[], void>({
      query: () => ({ url: "/users", params: { limit: 200 } }),
      transformResponse: (res: { users?: StaffUser[] }) => res.users ?? [],
      providesTags: [{ type: "User", id: "LIST" }],
    }),
  }),
});

export const {
  useServicesListQuery,
  useServiceByIdQuery,
  useServiceCreateMutation,
  useServiceUpdateMutation,
  useServiceDeleteMutation,
  useServiceCustomerSearchQuery,
  useServiceStaffQuery,
} = servicesApi;
