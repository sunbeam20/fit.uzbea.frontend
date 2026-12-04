"use client";

import type { ReactNode } from "react";

/**
 * The admin shell now comes from app/(admin)/layout.tsx. Pages that still
 * wrap themselves in ProviderWrapper get their content as-is (no second
 * shell) until phase 5 rewrites them.
 */
export default function ProviderWrapper({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
