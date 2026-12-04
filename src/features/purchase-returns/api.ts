import { api } from "@/state/api";

/**
 * Shapes returned by the API's /purchasereturn routes (backend
 * modules/purchases/purchaseReturns.service `toPurchaseReturnDto`): bare
 * objects with snake_case fields. `total_amount` is the refund (credit)
 * from the supplier, not the value of the goods.
 */

export type PurchaseReturnLine = {
  id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  price: number;
  return_reason: string;
  /** Only on GET /purchasereturn/:id. */
  serials?: string[];
};

export type PurchaseReturn = {
  id: number;
  return_number: string;
  original_invoice: string;
  purchase_id: number;
  supplier_id: number;
  supplier_name: string;
  supplier_phone: string;
  supplier_address: string;
  date: string;
  total_amount: number;
  reason: string | null;
  status: string;
  refund_method: string;
  items: PurchaseReturnLine[];
  created_at: string;
  updated_at: string;
};

/** Body of POST /purchasereturn (backend purchases.schema `purchaseReturnCreate`). */
export type PurchaseReturnCreate = {
  purchase_id: number;
  supplier_id?: number;
  totalPaid: number;
  note?: string | null;
  items: { product_id: number; quantity: number; price: number; serials?: string[] }[];
};

export type PurchaseReturnUpdate = { note?: string; totalPaid?: number };

export const returnGoodsValue = (r: Pick<PurchaseReturn, "items">) => r.items.reduce((sum, i) => sum + i.quantity * Number(i.price), 0);

const purchaseReturnsApi = api.injectEndpoints({
  endpoints: (build) => ({
    purchaseReturnsList: build.query<PurchaseReturn[], void>({
      query: () => "/purchasereturn",
      providesTags: (rows) => [
        { type: "PurchaseReturn" as const, id: "LIST" },
        ...(rows ?? []).map((r) => ({ type: "PurchaseReturn" as const, id: r.id })),
      ],
    }),
    purchaseReturnById: build.query<PurchaseReturn, number>({
      query: (id) => `/purchasereturn/${id}`,
      providesTags: (_r, _e, id) => [{ type: "PurchaseReturn", id }],
    }),
    purchaseReturnCreate: build.mutation<PurchaseReturn, PurchaseReturnCreate>({
      query: (body) => ({ url: "/purchasereturn", method: "POST", body }),
      invalidatesTags: [{ type: "PurchaseReturn", id: "LIST" }, "Product", "DashboardMetrics"],
    }),
    purchaseReturnUpdate: build.mutation<PurchaseReturn, { id: number; body: PurchaseReturnUpdate }>({
      query: ({ id, body }) => ({ url: `/purchasereturn/${id}`, method: "PUT", body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: "PurchaseReturn", id }, { type: "PurchaseReturn", id: "LIST" }, "DashboardMetrics"],
    }),
    purchaseReturnDelete: build.mutation<{ message: string }, number>({
      query: (id) => ({ url: `/purchasereturn/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "PurchaseReturn", id: "LIST" }, "Product", "DashboardMetrics"],
    }),
  }),
});

export const {
  usePurchaseReturnsListQuery,
  usePurchaseReturnByIdQuery,
  usePurchaseReturnCreateMutation,
  usePurchaseReturnUpdateMutation,
  usePurchaseReturnDeleteMutation,
} = purchaseReturnsApi;
