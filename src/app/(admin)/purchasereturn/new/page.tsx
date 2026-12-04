import type { Metadata } from "next";
import { PurchaseReturnForm } from "@/features/purchase-returns/PurchaseReturnForm";

export const metadata: Metadata = { title: "New purchase return" };

export default async function NewPurchaseReturnPage({ searchParams }: { searchParams: Promise<{ purchase?: string | string[] }> }) {
  const { purchase } = await searchParams;
  const id = Number(Array.isArray(purchase) ? purchase[0] : purchase);
  return <PurchaseReturnForm purchaseId={Number.isInteger(id) && id > 0 ? id : undefined} />;
}
