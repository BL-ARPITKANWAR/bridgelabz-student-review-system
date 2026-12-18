import { NextResponse } from "next/server";
import { AUTH_COOKIE, clearAuthCookie, setAuthCookie } from "@/lib/auth-cookie";
import { backendBaseUrl } from "@/lib/server-api";
import { parseApiErrorBody, defaultMessageForStatus } from "@/lib/api-errors";
import { logger } from "@/lib/logger";
import type { CurrentUser, TokenResponse } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Our login form posts JSON; FastAPI's OAuth2PasswordRequestForm expects
 * application/x-www-form-urlencoded with fields username (= email) + password.
 * On success the JWT is stored ONLY in an httpOnly cookie and the user
 * profile is returned to the client.
 */
export async function POST(request: Request) {
  let email = "";
  let password = "";
  try {
    const body = (await request.json()) as { email?: unknown; password?: unknown };
    email = typeof body.email === "string" ? body.email.trim() : "";
    password = typeof body.password === "string" ? body.password : "";
  } catch {
    return NextResponse.json({ detail: "Invalid login request." }, { status: 400 });
  }

  if (!email || !password) {
    return NextResponse.json({ detail: "Email and password are required." }, { status: 400 });
  }

  const form = new URLSearchParams({ username: email, password });

  let tokenResponse: Response;
  try {
    tokenResponse = await fetch(`${backendBaseUrl()}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: form.toString(),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
  } catch (error) {
    logger.error("auth/login", "Backend unreachable during login", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ detail: defaultMessageForStatus(0) }, { status: 503 });
  }

  const text = await tokenResponse.text();
  if (!tokenResponse.ok) {
    const apiError = parseApiErrorBody(tokenResponse.status, text);
    logger.warn("auth/login", "Login rejected", { status: tokenResponse.status, message: apiError.message });
    return NextResponse.json(
      { detail: apiError.message, fieldErrors: apiError.fieldErrors },
      { status: tokenResponse.status },
    );
  }

  let tokenData: TokenResponse;
  try {
    tokenData = JSON.parse(text) as TokenResponse;
  } catch {
    logger.error("auth/login", "Malformed token response from backend");
    return NextResponse.json({ detail: defaultMessageForStatus(502) }, { status: 502 });
  }

  // Fetch the profile so the client gets the user immediately after login.
  let user: CurrentUser | null = null;
  try {
    const meResponse = await fetch(`${backendBaseUrl()}/api/v1/auth/me`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${tokenData.access_token}` },
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    if (meResponse.ok) user = (await meResponse.json()) as CurrentUser;
  } catch (error) {
    logger.error("auth/login", "Failed to fetch profile after login", {
      error: error instanceof Error ? error.message : String(error),
    });
  }

  const res = NextResponse.json({ user });
  setAuthCookie(res, tokenData.access_token);
  return res;
}

export async function GET(request: Request) {
  // Helper for debugging the cookie state in local dev — never returns the token.
  const hasCookie = !!new Request(request.url).headers.get("cookie")?.includes(`${AUTH_COOKIE}=`);
  return NextResponse.json({ signedIn: hasCookie });
}

export function DELETE() {
  const res = NextResponse.json({ ok: true });
  clearAuthCookie(res);
  return res;
}
