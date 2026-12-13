import type { Metadata } from "next";
import { StockReport } from "@/features/reports/StockReport";

export const metadata: Metadata = { title: "Stock report" };

export default function StockReportPage() {
  return <StockReport />;
}
