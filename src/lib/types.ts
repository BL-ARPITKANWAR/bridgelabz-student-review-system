// Mirrors the FastAPI schemas in student-review-system-api exactly.

export type Role = "MAIN_MENTOR" | "SUB_MENTOR" | "PH" | "OTHERS" | (string & {});

export interface CurrentUser {
  id: number;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
  role: string;
}

export interface Student {
  id: number;
  name: string;
  batch: string | null;
  technology: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudentCreatePayload {
  name: string;
  batch?: string | null;
  technology?: string | null;
}

export interface StudentUpdatePayload {
  name?: string | null;
  batch?: string | null;
  technology?: string | null;
}

/** Backend stores ratings/comments as free-form JSON dicts (dict[str, Any]). */
export type ReviewDict = Record<string, unknown>;

export interface StudentReview {
  id: number;
  student_id: number;
  reviewer_id: number;
  review_date: string; // YYYY-MM-DD
  ratings: ReviewDict | null;
  comments: ReviewDict | null;
  created_at: string;
  updated_at: string;
}

export interface StudentReviewCreatePayload {
  student_id: number;
  review_date?: string | null;
  ratings?: ReviewDict | null;
  comments?: ReviewDict | null;
}

export interface StudentReviewUpdatePayload {
  review_date?: string | null;
  ratings?: ReviewDict | null;
  comments?: ReviewDict | null;
}

export const SCORE_ALLOWED_ROLES = ["MAIN_MENTOR", "SUB_MENTOR"] as const;

export function canScore(role: string | null | undefined): boolean {
  return !!role && (SCORE_ALLOWED_ROLES as readonly string[]).includes(role);
}

export function roleLabel(role: string): string {
  switch (role) {
    case "MAIN_MENTOR":
      return "Main Mentor";
    case "SUB_MENTOR":
      return "Sub Mentor";
    case "PH":
      return "PH";
    case "OTHERS":
      return "Others";
    default:
      return role;
  }
}
