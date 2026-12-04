import type { Metadata } from "next";
import { PurchasesList } from "@/features/purchases/PurchasesList";

export const metadata: Metadata = { title: "Purchases" };

export default function PurchasesPage() {
  return <PurchasesList />;
}
