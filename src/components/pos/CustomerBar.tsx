"use client";

import { forwardRef } from "react";
import { Loader2, UserPlus, X } from "lucide-react";
import { Badge, Button, cn } from "@/components/ui";
import type { Customer } from "@/state/api";

export type CustomerBarProps = {
  selected: Customer | null;
  loading?: boolean;
  onClear: () => void;
  onAddNew: () => void;
  onSearchChange: (value: string) => void;
  onSearchFocus: () => void;
  className?: string;
  placeholder?: string;
};

/** Compact customer peer control for the cart/checkout column. */
export const CustomerBar = forwardRef<HTMLDivElement, CustomerBarProps>(
  function CustomerBar(
    {
      selected,
      loading = false,
      onClear,
      onAddNew,
      onSearchChange,
      onSearchFocus,
      className,
      placeholder = "Customer name / phone / email…",
    },
    ref,
  ) {
    return (
      <div
        ref={ref}
        className={cn(
          "rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-2",
          className,
        )}
      >
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <input
              type="text"
              onChange={(e) => onSearchChange(e.target.value)}
              onFocus={onSearchFocus}
              className={cn(
                "h-9 w-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)]",
                "placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none",
              )}
              placeholder={placeholder}
              aria-label="Search customer"
            />
            {loading && (
              <Loader2 className="absolute right-2.5 top-2 h-4 w-4 animate-spin text-[var(--accent)]" />
            )}
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onAddNew}
            aria-label="Add customer"
            className="shrink-0"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Add</span>
          </Button>
        </div>

        <div className="mt-2 flex items-center gap-2">
          {selected ? (
            <>
              <Badge tone="accent" className="max-w-full truncate">
                {selected.name}
                {selected.phone ? ` · ${selected.phone}` : ""}
              </Badge>
              <button
                type="button"
                onClick={onClear}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--danger-muted)] hover:text-[var(--danger)] cursor-pointer"
                title="Clear customer"
                aria-label="Clear customer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <span className="text-xs text-[var(--text-muted)]">
              Walk-in · optional customer
            </span>
          )}
        </div>
      </div>
    );
  },
);
