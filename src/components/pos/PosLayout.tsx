"use client";

import { ReactNode } from "react";
import { cn } from "@/components/ui";

/**
 * Viewport-adaptive POS frame.
 * ≥lg: 3-pane ready · md: 2-pane · <md: tabbed (handled by POSPanel + POSMobileNav)
 */
export function PosLayout({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-screen w-full flex-col bg-[var(--bg)] text-[var(--text)]",
        className,
      )}
    >
      {children}
    </div>
  );
}
