import { statusTone } from "@/lib/statusTone";
import { isCompletedStatus } from "./api";

type Tone = ReturnType<typeof statusTone>;

/**
 * Service status is free text (spec §4.1). Completed-like → success; a ticket
 * that has just come in → info; anything still being worked on → warning.
 */
export function serviceTone(status: string | null | undefined): Tone {
  if (isCompletedStatus(status)) return "success";
  const s = String(status ?? "").trim().toLowerCase();
  if (["received", "new", "open"].includes(s)) return "info";
  const shared = statusTone(status);
  return shared === "neutral" ? "warning" : shared;
}

/** Serial status (ProductSerials.status) → tone. */
export function serialTone(status: string): Tone {
  if (status === "InService") return "warning";
  if (status === "Available") return "success";
  if (status === "Unavailable") return "danger";
  return "neutral";
}
