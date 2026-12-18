import { NextResponse } from "next/server";
import { setAuthCookie } from "@/lib/auth-cookie";
import { backendBaseUrl } from "@/lib/server-api";
import { parseApiErrorBody, defaultMessageForStatus } from "@/lib/api-errors";
import { logger } from "@/lib/logger";
import type { CurrentUser } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_ROLES = new Set(["MAIN_MENTOR", "SUB_MENTOR", "PH", "OTHERS"]);

/**
 * Creates an account via POST /api/v1/auth/signup, then signs the user in
 * immediately (form login -> httpOnly cookie) so signup lands on the
 * dashboard. If auto-login fails, the account still exists and the client
 * is sent to the login page.
 */
export async function POST(request: Request) {
  let name = "";
  let email = "";
  let password = "";
  let role = "OTHERS";
  try {
    const body = (await request.json()) as { name?: unknown; email?: unknown; password?: unknown; role?: unknown };
    name = typeof body.name === "string" ? body.name.trim() : "";
    email = typeof body.email === "string" ? body.email.trim() : "";
    password = typeof body.password === "string" ? body.password : "";
    role = typeof body.role === "string" && ALLOWED_ROLES.has(body.role) ? body.role : "OTHERS";
  } catch {
    return NextResponse.json({ detail: "Invalid signup request." }, { status: 400 });
  }

  if (!name || !email || !password) {
    return NextResponse.json({ detail: "Name, email and password are all required." }, { status: 400 });
  }

  let signupResponse: Response;
  try {
    signupResponse = await fetch(`${backendBaseUrl()}/api/v1/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ name, email, password, role }),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
  } catch (error) {
    logger.error("auth/signup", "Backend unreachable during signup", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ detail: defaultMessageForStatus(0) }, { status: 503 });
  }

  const signupText = await signupResponse.text();
  if (!signupResponse.ok) {
    const apiError = parseApiErrorBody(signupResponse.status, signupText);
    logger.warn("auth/signup", "Signup rejected", { status: signupResponse.status, message: apiError.message });
    return NextResponse.json(
      { detail: apiError.message, fieldErrors: apiError.fieldErrors },
      { status: signupResponse.status },
    );
  }

  // Account created — sign in right away.
  try {
    const form = new URLSearchParams({ username: email, password });
    const loginResponse = await fetch(`${backendBaseUrl()}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: form.toString(),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    if (loginResponse.ok) {
      const tokenData = (await loginResponse.json()) as { access_token?: string };
      if (tokenData.access_token) {
        let user: CurrentUser | null = null;
        try {
          const meResponse = await fetch(`${backendBaseUrl()}/api/v1/auth/me`, {
            headers: { Accept: "application/json", Authorization: `Bearer ${tokenData.access_token}` },
            signal: AbortSignal.timeout(15_000),
            cache: "no-store",
          });
          if (meResponse.ok) user = (await meResponse.json()) as CurrentUser;
        } catch {
          user = null;
        }
        const res = NextResponse.json({ user, accountCreated: true });
        setAuthCookie(res, tokenData.access_token);
        return res;
      }
    }
  } catch (error) {
    logger.warn("auth/signup", "Auto-login after signup failed", {
      error: error instanceof Error ? error.message : String(error),
    });
  }

  return NextResponse.json({ user: null, accountCreated: true }, { status: 201 });
}
