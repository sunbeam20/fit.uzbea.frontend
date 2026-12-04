"use client";

import { Suspense } from "react";
import { PublicOnly } from "@/components/shell/guards";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <PublicOnly>{children}</PublicOnly>
    </Suspense>
  );
}
