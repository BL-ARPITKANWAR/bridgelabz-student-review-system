import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { AUTH_COOKIE, clearAuthCookie } from "@/lib/auth-cookie";
import { backendBaseUrl } from "@/lib/server-api";
import { toBackendPath } from "@/lib/backend-paths";
import { defaultMessageForStatus } from "@/lib/api-errors";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * BFF proxy: /api/backend/v1/...  ->  FastAPI (with reviews-path translation).
 * Browser code only ever talks to this route, so:
 *  - the JWT comes from the httpOnly cookie, never from JS-readable storage
 *  - the backend needs no CORS configuration
 * Only students/reviews paths are proxied (no open proxy to arbitrary backend URLs).
 */
const ALLOWED_PREFIXES = ["v1/students", "v1/reviews"];

async function proxy(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const cleanPath = path.join("/");

  if (!ALLOWED_PREFIXES.some((p) => cleanPath === p || cleanPath.startsWith(`${p}/`))) {
    return NextResponse.json({ detail: "The requested record was not found." }, { status: 404 });
  }

  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ detail: defaultMessageForStatus(401) }, { status: 401 });
  }

  const backendPath = toBackendPath(cleanPath);
  const incomingUrl = new URL(request.url);
  const targetUrl = `${backendBaseUrl()}/${backendPath}${incomingUrl.search}`;

  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD" && method !== "DELETE";
  let bodyText: string | undefined;
  if (hasBody) {
    bodyText = await request.text();
  }

  let backendResponse: Response;
  try {
    backendResponse = await fetch(targetUrl, {
      method,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        ...(bodyText ? { "Content-Type": "application/json" } : {}),
      },
      body: bodyText || undefined,
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
  } catch (error) {
    logger.error("backend-proxy", "Backend unreachable", {
      path: backendPath,
      method,
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ detail: defaultMessageForStatus(0) }, { status: 503 });
  }

  const text = await backendResponse.text();
  const res = new NextResponse(text, {
    status: backendResponse.status,
    headers: {
      "Content-Type": backendResponse.headers.get("content-type") ?? "application/json",
      // Multi-user sync: API data is never cached by browsers/proxies, so
      // every user always sees the latest committed backend state.
      "Cache-Control": "no-store",
    },
  });

  if (backendResponse.status === 401) {
    logger.warn("backend-proxy", "Backend rejected token (401), clearing session cookie", { path: backendPath });
    clearAuthCookie(res);
  }
  return res;
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const PUT = proxy;
export const DELETE = proxy;
