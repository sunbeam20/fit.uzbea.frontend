"use client";

import { ReactNode } from "react";
import { cn } from "./cn";

/** Content column only — shell already pads. Do not nest padding here. */
export function ModulePage({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 w-full flex-col gap-4", className)}>
      {children}
    </div>
  );
}
