import { cache } from "react";
import { ApiError, parseApiErrorBody, defaultMessageForStatus } from "./api-errors";
import { apiPaths, toBackendPath } from "./backend-paths";
import { logger } from "./logger";
import type { CurrentUser, Student, StudentReview } from "./types";

/**
 * Server-side-only data access. Server Components call the FastAPI backend
 * directly (no browser CORS involvement) using the httpOnly cookie token.
 * BACKEND_URL is a server-only env var — never expose it to the client.
 */

const REQUEST_TIMEOUT_MS = 15_000;

const PRODUCTION_BACKEND_URL = "https://student-review-api.onrender.com";

export function backendBaseUrl(): string {
  // Explicit env always wins (Vercel/Render/local override). In production
  // builds without the env var, fall back to the deployed Render backend so
  // a missing dashboard setting can never silently point at localhost.
  const configured = process.env.BACKEND_URL?.trim();
  const url = configured || (process.env.NODE_ENV === "production" ? PRODUCTION_BACKEND_URL : "http://127.0.0.1:8000");
  return url.replace(/\/+$/, "");
}

async function serverFetch<T>(
  cleanPath: string,
  options: {
    token?: string | null;
    method?: string;
    body?: unknown;
    query?: Record<string, string | number | undefined | null>;
  } = {},
): Promise<T> {
  const backendPath = toBackendPath(cleanPath);
  const url = new URL(`${backendBaseUrl()}/${backendPath}`);
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  const hasBody = options.body !== undefined;
  if (hasBody) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body: hasBody ? JSON.stringify(options.body) : undefined,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    logger.error("server-api", "Backend unreachable", {
      path: backendPath,
      error: error instanceof Error ? error.message : String(error),
    });
    throw new ApiError(defaultMessageForStatus(0), 0);
  }

  const text = await response.text();
  if (!response.ok) {
    const apiError = parseApiErrorBody(response.status, text);
    logger.warn("server-api", "Backend returned error", { path: backendPath, status: response.status, message: apiError.message });
    throw apiError;
  }
  if (response.status === 204 || text === "") return undefined as T;
  return JSON.parse(text) as T;
}

/** Cached per-request so layout + page don't both call /auth/me. */
export const getCurrentUser = cache(async (token: string | null): Promise<CurrentUser> => {
  if (!token) throw new ApiError("Not signed in.", 401);
  return serverFetch<CurrentUser>(apiPaths.me, { token });
});

export async function getStudentsPage(
  token: string | null,
  params: { skip: number; limit: number; search?: string | null },
): Promise<Student[]> {
  return serverFetch<Student[]>(apiPaths.students, {
    token,
    query: { skip: params.skip, limit: params.limit, search: params.search ?? undefined },
  });
}

/**
 * The backend list endpoint returns a bare array with no total, max limit 100.
 * Loop pages until a short page arrives (capped) for dashboard/name-join use.
 */
export async function getAllStudents(token: string | null): Promise<Student[]> {
  const pageSize = 100;
  const maxPages = 20; // 2,000 students cap for this internal tool
  const all: Student[] = [];
  for (let page = 0; page < maxPages; page += 1) {
    const batch = await getStudentsPage(token, { skip: page * pageSize, limit: pageSize });
    all.push(...batch);
    if (batch.length < pageSize) break;
  }
  return all;
}

export async function getStudent(token: string | null, id: number): Promise<Student> {
  return serverFetch<Student>(apiPaths.student(id), { token });
}

export async function getAllReviews(token: string): Promise<StudentReview[]> {
  return serverFetch<StudentReview[]>(apiPaths.reviews, { token });
}

export async function getReviewsByStudent(token: string, studentId: number): Promise<StudentReview[]> {
  return serverFetch<StudentReview[]>(apiPaths.reviewsByStudent(studentId), { token });
}

export async function getReview(token: string, id: number): Promise<StudentReview> {
  return serverFetch<StudentReview>(apiPaths.review(id), { token });
}

export async function getBackendHealth(): Promise<{ up: boolean; detail: string }> {
  try {
    const res = await fetch(`${backendBaseUrl()}/health`, {
      signal: AbortSignal.timeout(5_000),
      cache: "no-store",
    });
    if (!res.ok) return { up: false, detail: `Health endpoint responded ${res.status}` };
    return { up: true, detail: "Backend API is reachable" };
  } catch (error) {
    return {
      up: false,
      detail: error instanceof Error ? error.message : "Backend unreachable",
    };
  }
}
