import type { Metadata } from "next";
import { ProductCreate } from "@/features/products/ProductForm";

export const metadata: Metadata = { title: "Add product" };

export default function NewProductPage() {
  return <ProductCreate />;
}
