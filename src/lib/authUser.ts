/** Normalize /auth/me and local auth payloads into a user with numeric id. */

export type AuthUserLike = {
  id?: number;
  user?: { id?: number } | null;
  success?: boolean;
} | null
  | undefined;

export function unwrapAuthUser<T extends { id?: number } = { id: number }>(
  payload: AuthUserLike,
): T | null {
  if (!payload || typeof payload !== "object") return null;
  if (typeof (payload as { id?: number }).id === "number") {
    return payload as T;
  }
  const nested = (payload as { user?: { id?: number } }).user;
  if (nested && typeof nested.id === "number") {
    return nested as T;
  }
  return null;
}

export function getAuthUserId(...candidates: AuthUserLike[]): number | null {
  for (const candidate of candidates) {
    const user = unwrapAuthUser(candidate);
    if (user?.id != null) return user.id;
  }
  return null;
}
