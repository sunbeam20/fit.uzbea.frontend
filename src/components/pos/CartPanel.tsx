"use client";

import { ReactNode } from "react";
import { cn } from "@/components/ui";

export function CartPanel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "flex min-h-0 flex-col gap-2 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-2",
        className,
      )}
    >
      {children}
    </section>
  );
}
