/**
 * Single source of truth for translating the clean paths the frontend uses
 * into the actual FastAPI paths.
 *
 * The bundled production backend (`backend/` in this repo) has the original
 * duplicated-prefix defect fixed: its reviews router is mounted once, so
 * the live path is `/api/v1/reviews/...`. This mapping therefore only adds
 * the `/api` segment. (Against the *old* unfixed backend, reviews lived at
 * `/api/v1/reviews/api/v1/reviews/...` — if you ever point BACKEND_URL at
 * such a deployment, re-add that translation here in this one function.)
 *
 * Frontend code always uses clean paths (`v1/reviews`, `v1/reviews/12`,
 * `v1/reviews/student/3`).
 */
export function toBackendPath(cleanPath: string): string {
  const path = cleanPath.replace(/^\/+/, "");
  // Clean `v1/reviews/...` -> `/api/v1/reviews/...` (fixed backend),
  // clean `v1/students/...` -> `/api/v1/students/...`.
  return `api/${path}`;
}

/** Clean frontend API paths (relative to the API base, no leading slash). */
export const apiPaths = {
  students: "v1/students",
  student: (id: number) => `v1/students/${id}`,
  studentStatus: (id: number) => `v1/students/${id}/status`,
  reviews: "v1/reviews",
  review: (id: number) => `v1/reviews/${id}`,
  reviewsByStudent: (studentId: number) => `v1/reviews/student/${studentId}`,
  me: "v1/auth/me",
} as const;
