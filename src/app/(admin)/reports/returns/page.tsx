import type { Metadata } from "next";
import { ReturnsReport } from "@/features/reports/ReturnsReport";

export const metadata: Metadata = { title: "Returns and exchanges report" };

export default function ReturnsReportPage() {
  return <ReturnsReport />;
}
