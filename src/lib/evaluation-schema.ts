import type { ReviewDict } from "./types";

/**
 * The backend accepts free-form ratings/comments dicts, so the frontend owns
 * the canonical evaluation template. Keys already stored by other clients
 * that are not in this template are preserved and rendered generically.
 */

export interface RatingParameter {
  key: string;
  label: string;
  description: string;
}

export const RATING_PARAMETERS: RatingParameter[] = [
  { key: "technical_knowledge", label: "Technical Knowledge", description: "Conceptual understanding of the subject" },
  { key: "practical_coding", label: "Practical Coding", description: "Hands-on coding ability and fluency" },
  { key: "problem_solving", label: "Problem Solving", description: "Approach to breaking down and solving problems" },
  { key: "learning_ability", label: "Learning Ability", description: "Learning capability — speed of grasping new concepts" },
  { key: "code_quality", label: "Code Quality", description: "Readability, structure and best practices" },
  { key: "communication", label: "Communication", description: "Ability to explain thinking clearly" },
  { key: "confidence", label: "Confidence", description: "Confidence while presenting / answering" },
];

export interface CommentSection {
  key: string;
  label: string;
  placeholder: string;
}

export const COMMENT_SECTIONS: CommentSection[] = [
  { key: "technical_feedback", label: "Technical Feedback", placeholder: "Strengths and gaps in technical understanding…" },
  { key: "strengths", label: "Strengths", placeholder: "What the student does well…" },
  { key: "areas_for_improvement", label: "Areas for Improvement", placeholder: "Concrete areas to work on next…" },
  { key: "soft_skills_feedback", label: "Soft Skills Feedback", placeholder: "Communication, teamwork, attitude…" },
  { key: "additional_comments", label: "Additional Comments", placeholder: "Anything else worth recording…" },
];

export const RATING_KEYS = new Set(RATING_PARAMETERS.map((p) => p.key));
export const COMMENT_KEYS = new Set(COMMENT_SECTIONS.map((s) => s.key));

export function humanizeKey(key: string): string {
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function ratingLabelForKey(key: string): string {
  return RATING_PARAMETERS.find((p) => p.key === key)?.label ?? humanizeKey(key);
}

export function commentLabelForKey(key: string): string {
  return COMMENT_SECTIONS.find((s) => s.key === key)?.label ?? humanizeKey(key);
}

/** Coerce a stored JSON value to a 0–5 numeric rating, else null. */
export function numericRating(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.min(5, Math.max(0, value));
  }
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n)) return Math.min(5, Math.max(0, n));
  }
  return null;
}

export function averageRatings(ratings: ReviewDict | null | undefined): number | null {
  if (!ratings) return null;
  const values = Object.values(ratings)
    .map(numericRating)
    .filter((v): v is number => v !== null);
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export interface RatingEntry {
  key: string;
  label: string;
  value: number | null;
  raw: unknown;
  known: boolean;
}

/** Known parameters first (in template order), then any legacy/unknown keys. */
export function orderedRatingEntries(ratings: ReviewDict | null | undefined): RatingEntry[] {
  if (!ratings) return [];
  const entries: RatingEntry[] = [];
  for (const param of RATING_PARAMETERS) {
    if (param.key in ratings) {
      entries.push({ key: param.key, label: param.label, value: numericRating(ratings[param.key]), raw: ratings[param.key], known: true });
    }
  }
  for (const key of Object.keys(ratings)) {
    if (!RATING_KEYS.has(key)) {
      entries.push({ key, label: humanizeKey(key), value: numericRating(ratings[key]), raw: ratings[key], known: false });
    }
  }
  return entries;
}

export interface CommentEntry {
  key: string;
  label: string;
  text: string;
  known: boolean;
}

export function orderedCommentEntries(comments: ReviewDict | null | undefined): CommentEntry[] {
  if (!comments) return [];
  const entries: CommentEntry[] = [];
  for (const section of COMMENT_SECTIONS) {
    const v = comments[section.key];
    if (typeof v === "string" && v.trim() !== "") {
      entries.push({ key: section.key, label: section.label, text: v, known: true });
    }
  }
  for (const key of Object.keys(comments)) {
    if (!COMMENT_KEYS.has(key)) {
      const v = comments[key];
      const text = typeof v === "string" ? v : v == null ? "" : JSON.stringify(v);
      if (text.trim() !== "") entries.push({ key, label: humanizeKey(key), text, known: false });
    }
  }
  return entries;
}

export function ratingBand(avg: number | null): string {
  if (avg === null) return "Not rated";
  if (avg >= 4.5) return "Excellent";
  if (avg >= 3.5) return "Good";
  if (avg >= 2.5) return "Average";
  return "Needs attention";
}
