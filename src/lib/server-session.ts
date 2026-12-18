import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE } from "./auth-cookie";
import { ApiError } from "./api-errors";
import { getCurrentUser } from "./server-api";
import { logger } from "./logger";
import type { CurrentUser } from "./types";

/**
 * Server-only helpers for protected pages. The protected layout validates
 * the session first; pages reuse the request-cached /auth/me call.
 */
export interface Session {
  token: string;
  user: CurrentUser;
}

export async function requireSession(): Promise<Session> {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (!token) redirect("/login?reason=auth-required");
  try {
    const user = await getCurrentUser(token);
    return { token: token!, user };
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) {
      redirect("/login?reason=session-expired");
    }
    throw error;
  }
}

/**
 * Returns true when the error means "backend unreachable" (render the
 * graceful ServiceUnavailable panel instead of crashing into error.tsx).
 * Unexpected errors are rethrown to the route error boundary by callers.
 */
export function isBackendUnavailable(error: unknown): boolean {
  return error instanceof ApiError && error.isUnavailable;
}

export function throwIfUnexpected(error: unknown): void {
  if (isBackendUnavailable(error)) return;
  logger.error("server-page", "Unexpected error while loading page data", {
    message: error instanceof Error ? error.message : String(error),
  });
  throw error;
}
