import type { Metadata } from "next";
import { PosScreen } from "@/features/pos/PosScreen";

export const metadata: Metadata = { title: "POS" };

export default function PosPage() {
  return <PosScreen />;
}
