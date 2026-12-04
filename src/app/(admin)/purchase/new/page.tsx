import type { Metadata } from "next";
import { PurchaseForm } from "@/features/purchases/PurchaseForm";

export const metadata: Metadata = { title: "New purchase" };

export default function NewPurchasePage() {
  return <PurchaseForm />;
}
