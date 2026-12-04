import { api } from "@/state/api";
import type { Sale } from "@/features/sales/api";

/** Shapes from the API's POS-facing routes (backend modules/products, customers, sales, purchases). */

export type PosSerial = {
  id: number;
  serial: string;
  retailPrice: number;
  warranty?: "Yes" | "No";
  productType?: "New" | "PreOwned";
};

export type PosProduct = {
  id: number;
  productCode: string;
  name: string;
  specification?: string | null;
  quantity: number;
  retailPrice: number | null;
  useIndividualSerials: boolean;
  status: string;
  Categories: { id: number; name: string } | null;
  /** Available serials only (the POS routes filter them). */
  productSerials: PosSerial[];
};

export type PosCustomer = { id: number; custId?: string; name: string; phone: string; email?: string | null };

export type DueSale = Sale & { dueAmount: number };
export type DuePurchase = {
  id: number;
  purchaseNo: string;
  totalAmount: number;
  totalPaid: number;
  dueDate: string;
  note: string | null;
  createdAt: string;
  dueAmount: number;
  Suppliers: { id: number; name: string; phone?: string | null } | null;
};

export type SaleLineInput = { product_id: number; quantity: number; unitPrice: number; discount: number; serials?: string[] };
export type SaleCreateInput = {
  customer_id: number | null;
  items: SaleLineInput[];
  orderDiscount: number;
  totalPaid: number;
  payment_method: string;
  dueDate?: string | null;
  note?: string;
};

const posApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** Spec §6.2 POS catalog: Active products with stock (30 newest). */
    posCatalog: build.query<PosProduct[], void>({
      query: () => "/product/pos",
      providesTags: [{ type: "Product", id: "POS" }],
    }),
    posProductSearch: build.query<PosProduct[], string>({
      query: (query) => ({ url: "/product/search", params: { query } }),
      providesTags: [{ type: "Product", id: "POS" }],
    }),
    /** Exact serial (Available) or product code. 404 when nothing matches. */
    posBarcode: build.query<PosProduct, string>({
      query: (code) => `/product/barcode/${encodeURIComponent(code)}`,
    }),
    posCustomerSearch: build.query<PosCustomer[], string>({
      query: (query) => ({ url: "/customer/search", params: { query } }),
      providesTags: [{ type: "Customer", id: "LIST" }],
    }),
    posCustomerCreate: build.mutation<PosCustomer, { name: string; phone: string; email?: string | null; address?: string | null }>({
      query: (body) => ({ url: "/customer", method: "POST", body }),
      invalidatesTags: [{ type: "Customer", id: "LIST" }],
    }),
    posSaleCreate: build.mutation<Sale, SaleCreateInput>({
      query: (body) => ({ url: "/sale", method: "POST", body }),
      invalidatesTags: [{ type: "Sale", id: "LIST" }, { type: "Product", id: "POS" }, { type: "Product", id: "LIST" }, "Product", "DashboardMetrics"],
    }),
    posDueSales: build.query<DueSale[], void>({
      query: () => "/sale/due",
      providesTags: [{ type: "Sale", id: "LIST" }],
    }),
    posDuePurchases: build.query<DuePurchase[], void>({
      query: () => "/purchase/due",
      providesTags: [{ type: "Purchase", id: "LIST" }],
    }),
  }),
});

export const {
  usePosCatalogQuery,
  usePosProductSearchQuery,
  useLazyPosBarcodeQuery,
  usePosCustomerSearchQuery,
  usePosCustomerCreateMutation,
  usePosSaleCreateMutation,
  usePosDueSalesQuery,
  usePosDuePurchasesQuery,
} = posApi;
