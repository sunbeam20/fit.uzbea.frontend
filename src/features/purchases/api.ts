import { api } from "@/state/api";

/** Shapes returned by the API's /purchase routes (backend modules/purchases). */

export type Supplier = {
  id: number;
  suppId: string;
  name: string;
  email: string | null;
  phone: string;
  address: string | null;
};

export type PurchaseProduct = {
  id: number;
  name: string;
  productCode: string;
  specification: string | null;
  quantity: number;
  retailPrice: number | null;
  useIndividualSerials: boolean;
  status: string;
};

export type PurchaseLine = {
  id: number;
  quantity: number;
  unitPrice: number;
  purchase_id: number;
  product_id: number;
  Products: PurchaseProduct | null;
  /** Serials received on this line (serialized products). */
  purchaseItemSerials?: { id: number; purchasedPrice: number; ProductSerials: { id: number; serial: string; status: string } | null }[];
};

export type Purchase = {
  id: number;
  purchaseNo: string;
  totalAmount: number;
  totalPaid: number;
  dueDate: string;
  note: string | null;
  supplier_id: number;
  user_id: number;
  createdAt: string;
  updatedAt: string;
  Suppliers: Supplier | null;
  Users: { id: number; name: string; email?: string } | null;
  PurchasesItems: PurchaseLine[];
};

/** Body of POST /purchase (backend purchases.schema `purchaseCreate`). */
export type PurchaseCreate = {
  supplier_id: number;
  dueDate: string;
  totalAmount?: number;
  totalPaid?: number;
  note?: string | null;
  items: {
    product_id: number;
    quantity: number;
    unitPrice: number;
    /** Serialized products only; empty means the server generates them. */
    serials?: string[];
    retailPrice?: number;
    wholesalePrice?: number;
    warranty?: "Yes" | "No";
  }[];
};

/** Header fields and payment append only; lines are never re-posted from the UI. */
export type PurchaseUpdate = {
  totalPaid?: number;
  dueDate?: string;
  note?: string | null;
  paymentAppend?: string;
};

export type SupplierCreate = { name: string; phone: string; email?: string | null; address?: string | null };

export type AvailableSerial = { id: number; serial: string; status: string; supplier_id: number | null; createdAt: string };

export const purchaseDue = (p: Pick<Purchase, "totalAmount" | "totalPaid">) => Math.max(0, Number(p.totalAmount) - Number(p.totalPaid));

type Wrapped<T> = { success: boolean; data: T };

const purchasesApi = api.injectEndpoints({
  endpoints: (build) => ({
    purchasesList: build.query<Purchase[], void>({
      query: () => "/purchase",
      transformResponse: (res: Wrapped<Purchase[]>) => res.data,
      providesTags: (rows) => [{ type: "Purchase" as const, id: "LIST" }, ...(rows ?? []).map((p) => ({ type: "Purchase" as const, id: p.id }))],
    }),
    purchaseById: build.query<Purchase, number>({
      query: (id) => `/purchase/${id}`,
      transformResponse: (res: Wrapped<Purchase>) => res.data,
      providesTags: (_r, _e, id) => [{ type: "Purchase", id }],
    }),
    purchaseCreate: build.mutation<{ purchase: Purchase }, PurchaseCreate>({
      query: (body) => ({ url: "/purchase", method: "POST", body }),
      transformResponse: (res: Wrapped<{ purchase: Purchase }>) => res.data,
      invalidatesTags: [{ type: "Purchase", id: "LIST" }, "Product", "DashboardMetrics"],
    }),
    purchaseUpdate: build.mutation<unknown, { id: number; body: PurchaseUpdate }>({
      query: ({ id, body }) => ({ url: `/purchase/${id}`, method: "PUT", body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: "Purchase", id }, { type: "Purchase", id: "LIST" }, "DashboardMetrics"],
    }),
    purchaseDelete: build.mutation<{ message: string }, number>({
      query: (id) => ({ url: `/purchase/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Purchase", id: "LIST" }, "Product", "DashboardMetrics"],
    }),

    // Pickers used by the purchase and purchase-return forms.
    purchaseSupplierOptions: build.query<Supplier[], void>({
      query: () => "/supplier",
      providesTags: [{ type: "Supplier", id: "LIST" }],
    }),
    purchaseSupplierCreate: build.mutation<Supplier, SupplierCreate>({
      query: (body) => ({ url: "/supplier", method: "POST", body }),
      invalidatesTags: [{ type: "Supplier", id: "LIST" }],
    }),
    purchaseProductSearch: build.query<PurchaseProduct[], string>({
      query: (query) => ({ url: "/product/search", params: { query } }),
      providesTags: ["Product"],
    }),
    purchaseAvailableSerials: build.query<AvailableSerial[], number>({
      query: (productId) => ({ url: `/product/${productId}/serials`, params: { status: "Available" } }),
      providesTags: ["Product"],
    }),
  }),
});

export const {
  usePurchasesListQuery,
  usePurchaseByIdQuery,
  usePurchaseCreateMutation,
  usePurchaseUpdateMutation,
  usePurchaseDeleteMutation,
  usePurchaseSupplierOptionsQuery,
  usePurchaseSupplierCreateMutation,
  usePurchaseProductSearchQuery,
  usePurchaseAvailableSerialsQuery,
} = purchasesApi;
