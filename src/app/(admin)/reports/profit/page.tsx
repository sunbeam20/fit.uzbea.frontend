import type { Metadata } from "next";
import { ProfitReport } from "@/features/reports/ProfitReport";

export const metadata: Metadata = { title: "Profit and loss report" };

export default function ProfitReportPage() {
  return <ProfitReport />;
}
