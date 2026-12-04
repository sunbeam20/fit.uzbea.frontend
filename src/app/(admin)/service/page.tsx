import type { Metadata } from "next";
import { ServicesList } from "@/features/services/ServicesList";

export const metadata: Metadata = { title: "Service" };

export default function ServicePage() {
  return <ServicesList />;
}
