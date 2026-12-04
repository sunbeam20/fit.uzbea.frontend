import { api } from "@/state/api";

/** GET /api/dashboard (backend modules/dashboard). */
export type DashboardMetrics = {
  popularProducts: { id: number; name: string; quantity: number; productCode: string }[];
  saleSummary: { id: number; saleNo: string; totalAmount: number; totalPaid: number; status: string; createdAt: string }[];
  purchaseSummary: { id: number; purchaseNo: string; totalAmount: number; totalPaid: number; createdAt: string }[];
  exchangeSummary: { id: number; exchangeNo: string; totalPaid: number; totalPayback: number; createdAt: string }[];
  serviceSummary: { id: number; serviceNo: string; serviceProductName: string; serviceStatus: string; serviceCost: number; createdAt: string }[];
  totals: {
    salesAmount: number;
    salesPaid: number;
    salesCount: number;
    purchasesAmount: number;
    purchasesCount: number;
    exchangesPaid: number;
    exchangesPayback: number;
    exchangesCount: number;
    servicesAmount: number;
    servicesCount: number;
  };
};

const dashboardApi = api.injectEndpoints({
  endpoints: (build) => ({
    dashboardMetrics: build.query<DashboardMetrics, void>({
      query: () => "/dashboard",
      providesTags: ["DashboardMetrics"],
    }),
  }),
});

export const { useDashboardMetricsQuery } = dashboardApi;
