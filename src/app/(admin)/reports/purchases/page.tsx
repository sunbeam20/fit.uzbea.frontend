import type { Metadata } from "next";
import { PurchasesReport } from "@/features/reports/PurchasesReport";

export const metadata: Metadata = { title: "Purchases report" };

export default function PurchasesReportPage() {
  return <PurchasesReport />;
}
