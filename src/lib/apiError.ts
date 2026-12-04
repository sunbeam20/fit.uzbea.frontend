/** The user-facing message from an RTK Query error (the API sends { message }). */
export function apiErrorMessage(err: unknown, fallback = "Something went wrong. Try again."): string {
  if (err && typeof err === "object") {
    if ("data" in err) {
      const data = (err as { data?: { message?: unknown; error?: unknown } }).data;
      if (typeof data?.message === "string" && data.message) return data.message;
      if (typeof data?.error === "string" && data.error) return data.error;
    }
    if ("status" in err && (err as { status: unknown }).status === "FETCH_ERROR") {
      return "Can't reach the server. Check your connection and try again.";
    }
  }
  return fallback;
}
