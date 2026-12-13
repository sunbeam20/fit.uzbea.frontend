import type { Metadata } from "next";
import { SalesReport } from "@/features/reports/SalesReport";

export const metadata: Metadata = { title: "Sales report" };

export default function SalesReportPage() {
  return <SalesReport />;
}
