import type { Metadata } from "next";
import { PurchaseReturnsList } from "@/features/purchase-returns/PurchaseReturnsList";

export const metadata: Metadata = { title: "Purchase returns" };

export default function PurchaseReturnsPage() {
  return <PurchaseReturnsList />;
}
