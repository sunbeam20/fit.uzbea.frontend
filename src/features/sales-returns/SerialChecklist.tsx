"use client";

import { cn } from "@/components/ui";

/** Tick serial numbers (labelled checkboxes in a fieldset); at most `max` can be ticked. */
export function SerialChecklist({
  legend,
  serials,
  selected,
  onChange,
  max,
  disabled = [],
  error,
  hint,
  empty,
}: {
  legend: string;
  serials: string[];
  selected: string[];
  onChange: (selected: string[]) => void;
  max?: number;
  /** Serials picked elsewhere in the same form. */
  disabled?: string[];
  error?: string | null;
  hint?: string;
  empty: string;
}) {
  const full = max !== undefined && selected.length >= max;
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium text-[var(--text)]">
        {legend}
        {max !== undefined ? <span className="ml-1 font-normal text-[var(--text-muted)]">({selected.length} of up to {max})</span> : null}
      </legend>
      {serials.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)]">{empty}</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {serials.map((serial) => {
            const checked = selected.includes(serial);
            const blocked = !checked && (full || disabled.includes(serial));
            return (
              <label
                key={serial}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2 rounded-[var(--radius)] border px-2.5 py-1.5 font-mono text-xs",
                  checked ? "border-[var(--accent)] bg-[var(--accent-muted)] text-[var(--text)]" : "border-[var(--border)] text-[var(--text-muted)]",
                  blocked && "cursor-not-allowed opacity-50",
                )}
              >
                <input
                  type="checkbox"
                  className="accent-[var(--accent)]"
                  checked={checked}
                  disabled={blocked}
                  onChange={() => onChange(checked ? selected.filter((s) => s !== serial) : [...selected, serial])}
                />
                {serial}
                {disabled.includes(serial) && !checked ? <span className="font-sans">(in another pair)</span> : null}
              </label>
            );
          })}
        </div>
      )}
      {error ? <p className="text-xs text-[var(--danger)]">{error}</p> : hint ? <p className="text-xs text-[var(--text-muted)]">{hint}</p> : null}
    </fieldset>
  );
}
