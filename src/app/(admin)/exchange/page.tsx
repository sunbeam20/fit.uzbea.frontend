import type { Metadata } from "next";
import { ExchangesList } from "@/features/exchanges/ExchangesList";

export const metadata: Metadata = { title: "Exchanges" };

export default function ExchangesPage() {
  return <ExchangesList />;
}
