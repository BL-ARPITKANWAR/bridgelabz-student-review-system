import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ChevronRight, Pencil, Plus, Star } from "lucide-react";
import { requireSession, throwIfUnexpected, isBackendUnavailable } from "@/lib/server-session";
import { getReviewsByStudent, getStudent } from "@/lib/server-api";
import { ApiError } from "@/lib/api-errors";
import {
  RATING_PARAMETERS,
  averageRatings,
  numericRating,
  ratingBand,
  ratingLabelForKey,
} from "@/lib/evaluation-schema";
import { formatAverage, formatDate } from "@/lib/format";
import { Alert, Avatar, btnPrimary, btnSecondary, Card, EmptyState, PageHeader, ServiceUnavailable, StatusBadge } from "@/components/ui";
import { AverageRatingBadge, cnAverage } from "@/components/rating-display";
import { StudentStatusToggle } from "@/components/student-status-toggle";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: `Student #${id}` };
}

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: idParam } = await params;
  const studentId = Number.parseInt(idParam, 10);
  if (!Number.isInteger(studentId) || studentId <= 0) notFound();

  const { token, user } = await requireSession();

  let student;
  let reviews;
  try {
    // Independent calls — fetching in parallel saves a full backend
    // round-trip (noticeable on the Render free tier). A missing student
    // 404s from both endpoints, so the notFound handling is unchanged.
    [student, reviews] = await Promise.all([
      getStudent(token, studentId),
      getReviewsByStudent(token, studentId),
    ]);
  } catch (error) {
    if (error instanceof ApiError && error.isNotFound) notFound();
    if (isBackendUnavailable(error)) {
      return (
        <>
          <PageHeader title="Student profile" />
          <ServiceUnavailable />
        </>
      );
    }
    throwIfUnexpected(error);
    notFound();
  }

  const rated = reviews.map((r) => averageRatings(r.ratings)).filter((v): v is number => v !== null);
  const overallAvg = rated.length > 0 ? rated.reduce((a, b) => a + b, 0) / rated.length : null;
  const mentorReviews = reviews.filter((r) => r.ratings && Object.keys(r.ratings).length > 0).length;

  // Consolidated multi-reviewer analysis: average each parameter across
  // every review by every reviewer (the consolidation Excel made painful).
  const paramValues = new Map<string, number[]>();
  for (const review of reviews) {
    if (!review.ratings) continue;
    for (const [key, raw] of Object.entries(review.ratings)) {
      const value = numericRating(raw);
      if (value === null) continue;
      const list = paramValues.get(key) ?? [];
      list.push(value);
      paramValues.set(key, list);
    }
  }
  const paramAverages = [
    ...RATING_PARAMETERS.map((p) => p.key).filter((k) => paramValues.has(k)),
    ...[...paramValues.keys()].filter((k) => !RATING_PARAMETERS.some((p) => p.key === k)),
  ].map((key) => {
    const values = paramValues.get(key)!;
    return { key, label: ratingLabelForKey(key), avg: values.reduce((a, b) => a + b, 0) / values.length, count: values.length };
  });

  // Performance progression: overall (average) rating per reviewed date,
  // oldest -> newest, for trend visibility.
  const progression = [...reviews]
    .reverse()
    .map((r) => ({ date: r.review_date, avg: averageRatings(r.ratings), id: r.id }))
    .filter((p): p is { date: string; avg: number; id: number } => p.avg !== null);

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-500">
        <Link href="/students" className="hover:text-blue-800">Students</Link>
        <ChevronRight className="mx-1 inline h-4 w-4 text-slate-300" aria-hidden="true" />
        <span className="font-medium text-slate-900" aria-current="page">{student.name}</span>
      </nav>

      <Card className="mb-5 p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex items-center gap-4">
            <Avatar name={student.name} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">{student.name}</h1>
                <StatusBadge isActive={student.is_active} />
              </div>
              <p className="mt-1 text-sm text-slate-500">
                {student.batch ? <>Batch {student.batch}</> : "No batch assigned"}
                {student.technology ? <> · {student.technology}</> : ""}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                Added {formatDate(student.created_at)} · Student ID #{student.id}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/reviews/new?studentId=${student.id}`} className={btnPrimary}>
              <Plus className="h-4 w-4" aria-hidden="true" /> New review
            </Link>
            <Link href={`/students/${student.id}/edit`} className={btnSecondary}>
              <Pencil className="h-4 w-4" aria-hidden="true" /> Edit
            </Link>
            <StudentStatusToggle student={student} />
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 px-4 py-3">
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Total reviews</dt>
            <dd className="mt-1 text-xl font-bold text-slate-900">{reviews.length}</dd>
          </div>
          <div className="rounded-xl bg-slate-50 px-4 py-3">
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Rated reviews</dt>
            <dd className="mt-1 text-xl font-bold text-slate-900">{mentorReviews}</dd>
          </div>
          <div className="rounded-xl bg-slate-50 px-4 py-3">
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Average rating</dt>
            <dd className="mt-1 flex items-center gap-2 text-xl font-bold text-slate-900">
              {formatAverage(overallAvg)}
              {overallAvg !== null ? <span className={cnAverage(overallAvg)}>/ 5</span> : null}
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 px-4 py-3">
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">Last reviewed</dt>
            <dd className="mt-1 text-lg font-bold text-slate-900">
              {reviews.length > 0 ? formatDate(reviews[0].review_date) : "—"}
            </dd>
          </div>
        </dl>
      </Card>

      {!student.is_active ? (
        <div className="mb-5">
          <Alert kind="warning" title="This student is inactive">
            Reviews can still be recorded, but inactive students are treated as having left their batch. Reactivate
            the student from the actions above if they have rejoined.
          </Alert>
        </div>
      ) : null}

      {paramAverages.length > 0 || progression.length > 0 ? (
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          {paramAverages.length > 0 ? (
            <Card className="p-6">
              <h2 className="text-base font-semibold text-slate-900">Consolidated analysis</h2>
              <p className="mt-1 text-sm text-slate-500">
                Averages across all reviewers and reviews — strengths and weak areas at a glance.
              </p>
              <div className="mt-5 space-y-4">
                {paramAverages.map((param) => (
                  <div key={param.key}>
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <span className="text-sm text-slate-700">{param.label}</span>
                      <span className="text-sm font-semibold text-slate-900">
                        {param.avg.toFixed(1)}
                        <span className="ml-1 font-normal text-slate-400">
                          ({param.count} rating{param.count === 1 ? "" : "s"})
                        </span>
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={
                          param.avg >= 3.5 ? "h-full rounded-full bg-emerald-600" : param.avg >= 2.5 ? "h-full rounded-full bg-blue-700" : "h-full rounded-full bg-rose-500"
                        }
                        style={{ width: `${(param.avg / 5) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-400">
                Overall performance (mean of parameter averages):{" "}
                <span className="font-semibold text-slate-700">{formatAverage(overallAvg)}</span>
                {overallAvg !== null ? <> · {ratingBand(overallAvg)}</> : null}
              </p>
            </Card>
          ) : null}

          {progression.length > 0 ? (
            <Card className="p-6">
              <h2 className="text-base font-semibold text-slate-900">Performance progression</h2>
              <p className="mt-1 text-sm text-slate-500">Overall rating per review, oldest to newest.</p>
              <ol className="mt-5 space-y-3.5">
                {progression.map((point, idx) => (
                  <li key={point.id}>
                    <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                      <Link href={`/reviews/${point.id}`} className="font-medium text-slate-700 hover:text-blue-800">
                        {formatDate(point.date)}
                      </Link>
                      <span className="font-semibold text-slate-900">
                        {point.avg.toFixed(1)}
                        <span className="ml-1.5 font-normal text-slate-400">{ratingBand(point.avg)}</span>
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={
                          idx % 2 === 0 ? "h-full rounded-full bg-blue-700" : "h-full rounded-full bg-blue-500"
                        }
                        style={{ width: `${(point.avg / 5) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ol>
              {progression.length === 1 ? (
                <p className="mt-4 text-xs text-slate-400">Only one rated review so far — progression will appear as more reviews are added.</p>
              ) : null}
            </Card>
          ) : null}
        </div>
      ) : null}

      <h2 className="mb-4 mt-8 text-lg font-semibold text-slate-900">Review history</h2>
      {reviews.length === 0 ? (
        <Card>
          <EmptyState
            title="No reviews yet"
            description={`No mentor or reviewer feedback has been recorded for ${student.name} yet. Add the first review to start tracking progress.`}
            action={
              <Link href={`/reviews/new?studentId=${student.id}`} className={btnPrimary}>
                <Plus className="h-4 w-4" aria-hidden="true" /> Add first review
              </Link>
            }
          />
        </Card>
      ) : (
        <ol className="relative space-y-4 border-l-2 border-slate-200 pl-6 sm:pl-8">
          {reviews.map((review) => {
            const isMine = review.reviewer_id === user.id;
            const firstComment = review.comments
              ? Object.values(review.comments).find((v) => typeof v === "string" && v.trim() !== "")
              : undefined;
            return (
              <li key={review.id} className="relative">
                <span className="absolute -left-[31px] top-5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-blue-700 shadow sm:-left-[39px]" aria-hidden="true" />
                <Card className="p-5 transition hover:border-blue-200 hover:shadow">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <Link href={`/reviews/${review.id}`} className="font-semibold text-slate-900 hover:text-blue-800">
                        Review · {formatDate(review.review_date)}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {isMine ? (
                          <span className="font-medium text-blue-700">Submitted by you</span>
                        ) : (
                          <>Reviewer #{review.reviewer_id}</>
                        )}
                      </p>
                    </div>
                    <AverageRatingBadge review={review} />
                  </div>
                  {typeof firstComment === "string" ? (
                    <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-600">“{firstComment}”</p>
                  ) : (
                    <p className="mt-3 flex items-center gap-1.5 text-sm text-slate-400">
                      <Star className="h-4 w-4" aria-hidden="true" /> Ratings only — no written comments.
                    </p>
                  )}
                  <Link
                    href={`/reviews/${review.id}`}
                    className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:underline"
                  >
                    View full review <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Card>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}
