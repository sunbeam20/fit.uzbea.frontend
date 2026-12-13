import type { Metadata } from "next";
import { ServiceReport } from "@/features/reports/ServiceReport";

export const metadata: Metadata = { title: "Service report" };

export default function ServiceReportPage() {
  return <ServiceReport />;
}
