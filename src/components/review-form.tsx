"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Loader2, Save, Star, X } from "lucide-react";
import { reviewsApi } from "@/lib/client-api";
import { toApiError } from "@/lib/api-errors";
import { logger } from "@/lib/logger";
import {
  COMMENT_SECTIONS,
  COMMENT_KEYS,
  RATING_PARAMETERS,
  RATING_KEYS,
  humanizeKey,
  numericRating,
} from "@/lib/evaluation-schema";
import { todayISO } from "@/lib/format";
import { Alert, btnPrimary, btnSecondary, Card, FieldError, FormErrorSummary, inputClass, labelClass } from "./ui";
import { useToast } from "./toast";
import { cn } from "@/lib/cn";
import { canScore, roleLabel, type CurrentUser, type StudentReview } from "@/lib/types";

const RATING_WORDS = ["", "Needs attention", "Developing", "Average", "Good", "Excellent"];

interface ReviewFormProps {
  mode: "create" | "edit";
  currentUser: CurrentUser;
  /** Create: when a student is preset, the selector is locked to them. */
  presetStudentId?: number;
  presetStudentName?: string;
  /** Create: available students for the selector (active first). */
  students?: Array<{ id: number; name: string; batch: string | null; technology: string | null; is_active: boolean }>;
  initialReview?: StudentReview;
  /** Viewing someone else's review: whole form disabled, no submit. */
  readOnly?: boolean;
}

function initialCanonicalRatings(review?: StudentReview): Record<string, number | null> {
  const out: Record<string, number | null> = {};
  for (const p of RATING_PARAMETERS) {
    out[p.key] = review?.ratings ? numericRating(review.ratings[p.key]) : null;
  }
  return out;
}

function initialExtraRatings(review?: StudentReview): Record<string, string> {
  const out: Record<string, string> = {};
  if (!review?.ratings) return out;
  for (const [key, value] of Object.entries(review.ratings)) {
    if (!RATING_KEYS.has(key)) out[key] = value == null ? "" : String(value);
  }
  return out;
}

function initialCanonicalComments(review?: StudentReview): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of COMMENT_SECTIONS) {
    const v = review?.comments?.[s.key];
    out[s.key] = typeof v === "string" ? v : "";
  }
  return out;
}

function initialExtraComments(review?: StudentReview): Record<string, string> {
  const out: Record<string, string> = {};
  if (!review?.comments) return out;
  for (const [key, value] of Object.entries(review.comments)) {
    if (!COMMENT_KEYS.has(key)) {
      out[key] = typeof value === "string" ? value : value == null ? "" : JSON.stringify(value);
    }
  }
  return out;
}

function StarInput({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-1" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => {
          const selected = value !== null && n <= value;
          const exact = value === n;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={exact}
              aria-label={`${n} — ${RATING_WORDS[n]}`}
              disabled={disabled}
              onClick={() => onChange(exact ? null : n)}
              className={cn(
                "rounded-lg p-1.5 transition focus-visible:outline-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-40",
                selected ? "text-amber-500" : "text-slate-300 hover:text-amber-400",
              )}
            >
              <Star className={cn("h-6 w-6", selected && "fill-amber-400")} aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <span className="min-w-32 text-sm font-medium text-slate-600">
        {value !== null ? `${value} — ${RATING_WORDS[value]}` : "Not rated"}
      </span>
      {value !== null && !disabled ? (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-rose-600"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" /> Clear
        </button>
      ) : null}
    </div>
  );
}

export function ReviewForm({ mode, currentUser, presetStudentId, presetStudentName, students = [], initialReview, readOnly = false }: ReviewFormProps) {
  const router = useRouter();
  const toast = useToast();
  const scoringAllowed = canScore(currentUser.role);

  const [studentId, setStudentId] = useState<number | null>(
    presetStudentId ?? initialReview?.student_id ?? (students[0]?.is_active ? students[0].id : students[0]?.id ?? null),
  );
  const [reviewDate, setReviewDate] = useState(initialReview?.review_date ?? todayISO());
  const [ratings, setRatings] = useState<Record<string, number | null>>(() => initialCanonicalRatings(initialReview));
  const [extraRatings, setExtraRatings] = useState<Record<string, string>>(() => initialExtraRatings(initialReview));
  const [comments, setComments] = useState<Record<string, string>>(() => initialCanonicalComments(initialReview));
  const [extraComments, setExtraComments] = useState<Record<string, string>>(() => initialExtraComments(initialReview));
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const sortedStudents = useMemo(
    () => [...students].sort((a, b) => Number(b.is_active) - Number(a.is_active) || a.name.localeCompare(b.name)),
    [students],
  );

  function buildPayloads() {
    const ratingsObj: Record<string, unknown> = {};
    if (scoringAllowed) {
      for (const p of RATING_PARAMETERS) {
        const v = ratings[p.key];
        if (v !== null && v !== undefined) ratingsObj[p.key] = v;
      }
      for (const [key, raw] of Object.entries(extraRatings)) {
        const trimmed = raw.trim();
        if (trimmed === "") continue;
        const n = Number(trimmed);
        ratingsObj[key] = Number.isFinite(n) ? n : trimmed;
      }
    }

    const commentsObj: Record<string, unknown> = {};
    for (const s of COMMENT_SECTIONS) {
      const v = comments[s.key]?.trim();
      if (v) commentsObj[s.key] = v;
    }
    for (const [key, raw] of Object.entries(extraComments)) {
      const v = raw.trim();
      if (v) commentsObj[key] = v;
    }

    return { ratingsObj, commentsObj };
  }

  function validateLocal(finalRatings: Record<string, unknown> | null, finalComments: Record<string, unknown> | null) {
    const errors: Record<string, string> = {};
    if (mode === "create" && !studentId) errors.student_id = "Please select a student";
    if (!reviewDate) errors.review_date = "Review date is required";
    else if (reviewDate > todayISO()) errors.review_date = "Review date cannot be in the future";
    const hasRatings = finalRatings !== null && Object.keys(finalRatings).length > 0;
    const hasComments = finalComments !== null && Object.keys(finalComments).length > 0;
    if (!hasRatings && !hasComments) {
      errors.content = scoringAllowed
        ? "Add at least one rating or write a comment — a review cannot be empty."
        : "Write at least one comment — your role submits feedback without ratings.";
    }
    return errors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (readOnly) return;
    setFormError(null);
    setFieldErrors({});

    const { ratingsObj, commentsObj } = buildPayloads();
    const ratingsPayload: Record<string, unknown> | null = Object.keys(ratingsObj).length > 0 ? ratingsObj : null;
    const commentsPayload: Record<string, unknown> | null = Object.keys(commentsObj).length > 0 ? commentsObj : null;

    // What the backend will see after the PATCH (omitted fields keep old values).
    const finalRatings =
      mode === "edit" && !scoringAllowed ? (initialReview?.ratings ?? null) : ratingsPayload;
    const finalComments = commentsPayload;

    const errors = validateLocal(finalRatings, finalComments);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError(errors.content ?? "Please fix the highlighted fields.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "create") {
        const created = await reviewsApi.create({
          student_id: studentId!,
          review_date: reviewDate || null,
          ratings: scoringAllowed ? ratingsPayload : null,
          comments: commentsPayload,
        });
        toast.success("Review submitted successfully.");
        router.push(`/reviews/${created.id}`);
      } else {
        const payload: { review_date?: string | null; ratings?: Record<string, unknown> | null; comments?: Record<string, unknown> | null } = {
          review_date: reviewDate || null,
          comments: commentsPayload,
        };
        // Only mentors may send ratings; omitting the field preserves any existing ratings.
        if (scoringAllowed) payload.ratings = ratingsPayload;
        const updated = await reviewsApi.update(initialReview!.id, payload);
        toast.success("Review updated successfully.");
        router.push(`/reviews/${updated.id}`);
      }
      router.refresh();
    } catch (error) {
      const apiError = toApiError(error);
      logger.warn("review-form", "Failed to save review", { mode, status: apiError.status, message: apiError.message });
      setFormError(apiError.message);
      // Map backend field names to our form field ids where possible.
      const mapped: Record<string, string> = {};
      for (const [k, v] of Object.entries(apiError.fieldErrors)) {
        mapped[k === "student_id" ? "student" : k] = v;
      }
      setFieldErrors(mapped);
    } finally {
      setBusy(false);
    }
  }

  const cancelHref =
    mode === "edit" && initialReview ? `/reviews/${initialReview.id}` : studentId ? `/students/${studentId}` : "/students";
  const ratingDisabled = !scoringAllowed || busy || readOnly;
  const extraRatingKeys = Object.keys(extraRatings);
  const extraCommentKeys = Object.keys(extraComments);

  return (
    <Card>
      <form onSubmit={handleSubmit} noValidate className="space-y-8 p-6 sm:p-8">
        <FormErrorSummary message={formError} fieldErrors={fieldErrors} />

        {!scoringAllowed ? (
          <Alert kind="info" title={`Comment-only role (${roleLabel(currentUser.role)})`}>
            Your role can submit written feedback but cannot add star ratings — only Main and Sub Mentors can score
            students. The rating section below is disabled for your account.
          </Alert>
        ) : null}

        {/* Student + date */}
        <fieldset disabled={readOnly} className="grid gap-5 sm:grid-cols-2">
          <legend className="sr-only">Student and date</legend>
          <div>
            <label htmlFor="review-student" className={labelClass}>
              Student <span className="text-rose-500" aria-hidden="true">*</span>
            </label>
            {mode === "edit" || presetStudentId ? (
              <input
                id="review-student"
                type="text"
                readOnly
                value={presetStudentName ?? (studentId ? `Student #${studentId}` : "—")}
                className={cn(inputClass, "bg-slate-50 text-slate-600")}
                aria-describedby="student-locked-hint"
              />
            ) : (
              <select
                id="review-student"
                value={studentId ?? ""}
                onChange={(e) => setStudentId(e.target.value ? Number(e.target.value) : null)}
                className={cn(inputClass, fieldErrors.student_id && "border-rose-400")}
                aria-invalid={!!fieldErrors.student_id}
                disabled={busy}
              >
                <option value="" disabled>
                  Select a student…
                </option>
                {sortedStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.batch ? ` — ${s.batch}` : ""}
                    {s.technology ? ` (${s.technology})` : ""}
                    {!s.is_active ? " [inactive]" : ""}
                  </option>
                ))}
              </select>
            )}
            <p id="student-locked-hint" className="mt-1.5 text-xs text-slate-400">
              {mode === "edit"
                ? "The student for an existing review cannot be changed."
                : presetStudentId
                  ? "This review is for the student you opened."
                  : "Reviews are attached to exactly one student."}
            </p>
            <FieldError message={fieldErrors.student ?? fieldErrors.student_id} />
          </div>

          <div>
            <label htmlFor="review-date" className={labelClass}>
              Review date <span className="text-rose-500" aria-hidden="true">*</span>
            </label>
            <input
              id="review-date"
              type="date"
              value={reviewDate}
              max={todayISO()}
              onChange={(e) => setReviewDate(e.target.value)}
              className={cn(inputClass, fieldErrors.review_date && "border-rose-400")}
              aria-invalid={!!fieldErrors.review_date}
              disabled={busy}
            />
            <FieldError message={fieldErrors.review_date} />
            <p className="mt-1.5 text-xs text-slate-400">The date this review was conducted (defaults to today).</p>
          </div>
        </fieldset>

        {/* Ratings */}
        <fieldset disabled={!scoringAllowed || readOnly} className={cn((!scoringAllowed || readOnly) && "opacity-60")}>
          <legend className="text-base font-semibold text-slate-900">
            Ratings <span className="ml-1 text-sm font-normal text-slate-400">(1–5, mentors only)</span>
          </legend>
          <div className="mt-4 space-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-5">
            {RATING_PARAMETERS.map((param) => (
              <div key={param.key} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div className="sm:max-w-xs">
                  <p className="text-sm font-medium text-slate-800">{param.label}</p>
                  <p className="text-xs text-slate-400">{param.description}</p>
                </div>
                <StarInput
                  label={param.label}
                  value={ratings[param.key] ?? null}
                  onChange={(v) => setRatings((prev) => ({ ...prev, [param.key]: v }))}
                  disabled={ratingDisabled}
                />
              </div>
            ))}
            {extraRatingKeys.length > 0 ? (
              <div className="space-y-3 border-t border-slate-200 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Additional ratings from existing data
                </p>
                {extraRatingKeys.map((key) => (
                  <div key={key} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <label htmlFor={`extra-rating-${key}`} className="text-sm font-medium text-slate-700">
                      {humanizeKey(key)}
                    </label>
                    <input
                      id={`extra-rating-${key}`}
                      type="text"
                      inputMode="decimal"
                      value={extraRatings[key]}
                      onChange={(e) => setExtraRatings((prev) => ({ ...prev, [key]: e.target.value }))}
                      className={cn(inputClass, "sm:w-44")}
                      disabled={ratingDisabled}
                      placeholder="0–5 or text"
                    />
                  </div>
                ))}
              </div>
            ) : null}
          </div>
          <FieldError message={fieldErrors.ratings} />
        </fieldset>

        {/* Comments */}
        <fieldset disabled={readOnly}>
          <legend className="text-base font-semibold text-slate-900">
            Feedback comments <span className="ml-1 text-sm font-normal text-slate-400">(for all reviewer roles)</span>
          </legend>
          <div className="mt-4 space-y-5">
            {COMMENT_SECTIONS.map((section) => (
              <div key={section.key}>
                <label htmlFor={`comment-${section.key}`} className={labelClass}>
                  {section.label}
                </label>
                <textarea
                  id={`comment-${section.key}`}
                  rows={3}
                  value={comments[section.key] ?? ""}
                  onChange={(e) => setComments((prev) => ({ ...prev, [section.key]: e.target.value }))}
                  placeholder={section.placeholder}
                  className={inputClass}
                  disabled={busy}
                />
              </div>
            ))}
            {extraCommentKeys.length > 0 ? (
              <div className="space-y-5 border-t border-slate-200 pt-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Additional sections from existing data
                </p>
                {extraCommentKeys.map((key) => (
                  <div key={key}>
                    <label htmlFor={`extra-comment-${key}`} className={labelClass}>
                      {humanizeKey(key)}
                    </label>
                    <textarea
                      id={`extra-comment-${key}`}
                      rows={3}
                      value={extraComments[key]}
                      onChange={(e) => setExtraComments((prev) => ({ ...prev, [key]: e.target.value }))}
                      className={inputClass}
                      disabled={busy}
                    />
                  </div>
                ))}
              </div>
            ) : null}
          </div>
          <FieldError message={fieldErrors.comments ?? fieldErrors.content} />
        </fieldset>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            A review must include at least one rating or one comment.
          </p>
          <div className="flex items-center gap-3">
            <Link href={cancelHref} className={btnSecondary} aria-disabled={busy}>
              {readOnly ? "Back" : "Cancel"}
            </Link>
            {readOnly ? null : (
            <button type="submit" disabled={busy} className={btnPrimary}>
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Saving…
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" aria-hidden="true" /> {mode === "create" ? "Submit review" : "Save changes"}
                </>
              )}
            </button>
            )}
          </div>
        </div>
      </form>
    </Card>
  );
}
