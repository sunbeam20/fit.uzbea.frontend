"use client";

import { brand } from "@/lib/brand";
import { cn } from "@/components/ui";

type Size = "sm" | "md" | "lg";

const sizes: Record<Size, string> = {
  sm: "h-7 w-7 text-xs",
  md: "h-9 w-9 text-sm",
  lg: "h-14 w-14 text-xl",
};

/** Geometric “S” lettermark — template logo, no raster asset. */
export function BrandMark({
  size = "md",
  className,
  showWordmark = false,
  wordmarkClassName,
  inverted = false,
}: {
  size?: Size;
  className?: string;
  showWordmark?: boolean;
  wordmarkClassName?: string;
  inverted?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2 min-w-0", className)}>
      <span
        aria-hidden
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-[0.4rem] font-semibold tracking-tight",
          sizes[size],
          inverted
            ? "bg-teal-500 text-slate-950"
            : "bg-[var(--accent)] text-[var(--accent-fg)]",
        )}
      >
        {brand.shortName}
      </span>
      {showWordmark && (
        <span
          className={cn(
            "truncate font-semibold tracking-tight",
            inverted ? "text-white" : "text-[var(--text)]",
            size === "lg" ? "text-2xl sm:text-3xl" : "text-sm",
            wordmarkClassName,
          )}
        >
          {brand.name}
        </span>
      )}
    </span>
  );
}
