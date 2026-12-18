import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { AUTH_COOKIE, clearAuthCookie } from "@/lib/auth-cookie";
import { backendBaseUrl } from "@/lib/server-api";
import { parseApiErrorBody, defaultMessageForStatus } from "@/lib/api-errors";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ detail: "Not signed in." }, { status: 401 });
  }

  let backendResponse: Response;
  try {
    backendResponse = await fetch(`${backendBaseUrl()}/api/v1/auth/me`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
  } catch (error) {
    logger.error("auth/me", "Backend unreachable", {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ detail: defaultMessageForStatus(0) }, { status: 503 });
  }

  const text = await backendResponse.text();
  if (!backendResponse.ok) {
    const apiError = parseApiErrorBody(backendResponse.status, text);
    const res = NextResponse.json(
      { detail: apiError.message, fieldErrors: apiError.fieldErrors },
      { status: backendResponse.status },
    );
    if (backendResponse.status === 401) clearAuthCookie(res);
    return res;
  }

  return new NextResponse(text, {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
