"use client";

import { ReactNode } from "react";
import { cn } from "@/components/ui";

export function ActionsBar({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap gap-2 border-t border-[var(--border)] bg-[var(--surface)] p-2 md:sticky md:bottom-0",
        className,
      )}
    >
      {children}
    </div>
  );
}
