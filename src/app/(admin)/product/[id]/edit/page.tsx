import type { Metadata } from "next";
import { ProductEdit } from "@/features/products/ProductForm";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductEdit id={Number(id)} />;
}
