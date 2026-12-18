"use client";

import { ApiError, parseApiErrorBody, defaultMessageForStatus } from "./api-errors";
import { logger } from "./logger";
import type {
  CurrentUser,
  Student,
  StudentCreatePayload,
  StudentReview,
  StudentReviewCreatePayload,
  StudentReviewUpdatePayload,
  StudentUpdatePayload,
} from "./types";

/**
 * Browser-side data access. Everything goes through the Next.js BFF proxy
 * (`/api/backend/...`, `/api/auth/...`) so the JWT stays in an httpOnly
 * cookie and the browser never talks to FastAPI directly (no CORS needed).
 */

const REQUEST_TIMEOUT_MS = 20_000;

function redirectToLoginOn401(error: ApiError): void {
  if (error.isUnauthorized && typeof window !== "undefined") {
    const path = window.location.pathname;
    if (path !== "/login") {
      // Hard navigation is intentional here: the module-level API helper has
      // no router instance, and a full reload guarantees no stale
      // authenticated UI remains after the backend rejects the session.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = `/login?reason=session-expired&next=${encodeURIComponent(path + window.location.search)}`;
    }
  }
}

async function clientFetch<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { Accept: "application/json", ...(init?.body ? { "Content-Type": "application/json" } : {}), ...(init?.headers ?? {}) },
    });
  } catch (error) {
    logger.error("client-api", "Request failed before response", {
      url,
      error: error instanceof Error ? error.message : String(error),
    });
    throw new ApiError(defaultMessageForStatus(0), 0);
  }

  const text = await response.text();
  if (!response.ok) {
    const apiError = parseApiErrorBody(response.status, text);
    logger.warn("client-api", "Request failed", { url, status: response.status, message: apiError.message });
    redirectToLoginOn401(apiError);
    throw apiError;
  }
  if (response.status === 204 || text === "") return undefined as T;
  return JSON.parse(text) as T;
}

const backend = (path: string) => `/api/backend/${path.replace(/^\/+/, "")}`;
const qs = (params: Record<string, string | number | undefined | null>) => {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
};

export const authApi = {
  login: (email: string, password: string) =>
    clientFetch<{ user: CurrentUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  signup: (payload: { name: string; email: string; password: string; role: string }) =>
    clientFetch<{ user: CurrentUser | null; accountCreated: boolean }>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  logout: () =>
    clientFetch<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
  me: () => clientFetch<CurrentUser>("/api/auth/me"),
};

export const studentsApi = {
  list: (params: { skip?: number; limit?: number; search?: string | null } = {}) =>
    clientFetch<Student[]>(`${backend("v1/students")}${qs({ skip: params.skip ?? 0, limit: params.limit ?? 20, search: params.search })}`),
  get: (id: number) => clientFetch<Student>(backend(`v1/students/${id}`)),
  create: (payload: StudentCreatePayload) =>
    clientFetch<Student>(backend("v1/students"), { method: "POST", body: JSON.stringify(payload) }),
  update: (id: number, payload: StudentUpdatePayload) =>
    clientFetch<Student>(backend(`v1/students/${id}`), { method: "PATCH", body: JSON.stringify(payload) }),
  setStatus: (id: number, isActive: boolean) =>
    clientFetch<Student>(backend(`v1/students/${id}/status`), {
      method: "PATCH",
      body: JSON.stringify({ is_active: isActive }),
    }),
};

export const reviewsApi = {
  list: () => clientFetch<StudentReview[]>(backend("v1/reviews")),
  byStudent: (studentId: number) => clientFetch<StudentReview[]>(backend(`v1/reviews/student/${studentId}`)),
  get: (id: number) => clientFetch<StudentReview>(backend(`v1/reviews/${id}`)),
  create: (payload: StudentReviewCreatePayload) =>
    clientFetch<StudentReview>(backend("v1/reviews"), { method: "POST", body: JSON.stringify(payload) }),
  update: (id: number, payload: StudentReviewUpdatePayload) =>
    clientFetch<StudentReview>(backend(`v1/reviews/${id}`), { method: "PATCH", body: JSON.stringify(payload) }),
  remove: (id: number) => clientFetch<void>(backend(`v1/reviews/${id}`), { method: "DELETE" }),
};
