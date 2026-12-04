"use client";

import ProviderWrapper from "@/app/(components)/ProviderWrapper";
import POSPanel from "@/components/POSPanel";
import { PosLayout } from "@/components/pos/PosLayout";

export default function PosPage() {
  return (
    <ProviderWrapper>
      <PosLayout>
        <POSPanel mode="page" />
      </PosLayout>
    </ProviderWrapper>
  );
}
