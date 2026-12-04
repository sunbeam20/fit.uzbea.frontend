import type { Metadata } from "next";
import { Suspense } from "react";
import { SkeletonRows } from "@/components/ui";
import { SettingsPage } from "@/features/settings/SettingsPage";

export const metadata: Metadata = { title: "Settings" };

export default function Settings() {
  // The active tab lives in ?tab=, read with useSearchParams.
  return (
    <Suspense fallback={<SkeletonRows rows={8} />}>
      <SettingsPage />
    </Suspense>
  );
}
