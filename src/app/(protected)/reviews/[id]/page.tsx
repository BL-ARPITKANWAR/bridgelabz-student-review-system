import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ChevronRight, Pencil, ShieldCheck, Star } from "lucide-react";
import { requireSession, throwIfUnexpected, isBackendUnavailable } from "@/lib/server-session";
import { getReview, getStudent } from "@/lib/server-api";
import { ApiError } from "@/lib/api-errors";
import { averageRatings, ratingBand } from "@/lib/evaluation-schema";
import { formatDate, formatDateTime } from "@/lib/format";
import { Alert, Avatar, btnSecondary, Card, PageHeader, ServiceUnavailable, StatusBadge } from "@/components/ui";
import { CommentsSection, RatingsSection, StarRating } from "@/components/rating-display";
import { DeleteReviewButton } from "@/components/delete-review-button";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: `Review #${id}` };
}

export default async function ReviewDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: idParam } = await params;
  const reviewId = Number.parseInt(idParam, 10);
  if (!Number.isInteger(reviewId) || reviewId <= 0) notFound();

  const { token, user } = await requireSession();

  let review;
  let student = null;
  try {
    review = await getReview(token, reviewId);
    try {
      student = await getStudent(token, review.student_id);
    } catch (studentError) {
      // A missing student shouldn't hide the review itself.
      if (!(studentError instanceof ApiError && studentError.isNotFound)) throw studentError;
    }
  } catch (error) {
    if (error instanceof ApiError && error.isNotFound) notFound();
    if (isBackendUnavailable(error)) {
      return (
        <>
          <PageHeader title="Review" />
          <ServiceUnavailable />
        </>
      );
    }
    throwIfUnexpected(error);
    notFound();
  }

  const isMine = review.reviewer_id === user.id;
  const avg = averageRatings(review.ratings);
  const studentName = student?.name ?? `Student #${review.student_id}`;

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-500">
        <Link href="/reviews" className="hover:text-blue-800">Reviews</Link>
        <ChevronRight className="mx-1 inline h-4 w-4 text-slate-300" aria-hidden="true" />
        <Link href={`/students/${review.student_id}`} className="hover:text-blue-800">{studentName}</Link>
        <ChevronRight className="mx-1 inline h-4 w-4 text-slate-300" aria-hidden="true" />
        <span className="font-medium text-slate-900" aria-current="page">Review #{review.id}</span>
      </nav>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Main review card */}
        <Card className="p-6 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Review for {studentName}
              </h1>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" /> {formatDate(review.review_date)}
                </span>
                <span>
                  {isMine ? (
                    <span className="font-medium text-blue-700">Submitted by you</span>
                  ) : (
                    <>Reviewer #{review.reviewer_id}</>
                  )}
                </span>
                <span className="text-xs text-slate-400">Last updated {formatDateTime(review.updated_at)}</span>
              </p>
            </div>
            {avg !== null ? (
              <div className="rounded-xl bg-amber-50 px-4 py-3 text-center ring-1 ring-amber-200">
                <StarRating value={avg} size={18} />
                <p className="mt-1 text-xs font-semibold text-amber-800">{ratingBand(avg)}</p>
              </div>
            ) : null}
          </div>

          {review.ratings && Object.keys(review.ratings).length > 0 ? (
            <section aria-label="Ratings" className="py-6">
              <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
                <Star className="h-4.5 w-4.5 text-amber-500" aria-hidden="true" /> Ratings
              </h2>
              <RatingsSection review={review} />
            </section>
          ) : (
            <p className="py-6 text-sm text-slate-400">
              No ratings in this review {isMine ? "(only the reviewer who submitted it can add ratings if their role allows)." : "— feedback only."}
            </p>
          )}

          <section aria-label="Comments" className="border-t border-slate-100 pt-6">
            <h2 className="mb-4 text-base font-semibold text-slate-900">Feedback comments</h2>
            <CommentsSection review={review} />
          </section>

          {isMine ? (
            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
              <Link href={`/reviews/${review.id}/edit`} className={btnSecondary}>
                <Pencil className="h-4 w-4" aria-hidden="true" /> Edit review
              </Link>
              <DeleteReviewButton reviewId={review.id} studentId={review.student_id} />
              <p className="text-xs text-slate-400">Only you (the original reviewer) can edit or delete this review.</p>
            </div>
          ) : (
            <Alert kind="info" title="Read-only review">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                This review was submitted by another BridgeLabz reviewer. Only its author can edit or delete it.
              </span>
            </Alert>
          )}
        </Card>

        {/* Student summary rail */}
        <div className="space-y-5">
          <Card className="p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Student</h2>
            <div className="mt-3 flex items-center gap-3">
              <Avatar name={studentName} />
              <div className="min-w-0">
                <Link href={`/students/${review.student_id}`} className="font-semibold text-slate-900 hover:text-blue-800">
                  {studentName}
                </Link>
                <p className="truncate text-sm text-slate-500">
                  {student?.batch ? `Batch ${student.batch}` : "No batch"}
                  {student?.technology ? ` · ${student.technology}` : ""}
                </p>
              </div>
            </div>
            {student ? (
              <div className="mt-3">
                <StatusBadge isActive={student.is_active} />
              </div>
            ) : null}
            <Link
              href={`/students/${review.student_id}`}
              className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:underline"
            >
              View full review history <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Card>

          <Card className="p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Review details</h2>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Review ID</dt>
                <dd className="font-medium text-slate-900">#{review.id}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Review date</dt>
                <dd className="font-medium text-slate-900">{formatDate(review.review_date)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Reviewer</dt>
                <dd className="font-medium text-slate-900">{isMine ? "You" : `#${review.reviewer_id}`}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Created</dt>
                <dd className="font-medium text-slate-900">{formatDateTime(review.created_at)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Last updated</dt>
                <dd className="font-medium text-slate-900">{formatDateTime(review.updated_at)}</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}
