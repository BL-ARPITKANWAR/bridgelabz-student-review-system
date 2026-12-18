import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarCheck2, GraduationCap, Plus, Star, Users } from "lucide-react";
import { requireSession, throwIfUnexpected, isBackendUnavailable } from "@/lib/server-session";
import { getAllReviews, getAllStudents } from "@/lib/server-api";
import { RATING_PARAMETERS, averageRatings, numericRating } from "@/lib/evaluation-schema";
import { formatDate } from "@/lib/format";
import { Avatar, btnPrimary, Card, EmptyState, PageHeader, ServiceUnavailable, StatusBadge } from "@/components/ui";
import { AverageRatingBadge, StarRating } from "@/components/rating-display";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const { token, user } = await requireSession();

  let students: Awaited<ReturnType<typeof getAllStudents>>;
  let reviews: Awaited<ReturnType<typeof getAllReviews>>;
  try {
    [students, reviews] = await Promise.all([getAllStudents(token), getAllReviews(token)]);
  } catch (error) {
    if (isBackendUnavailable(error)) {
      return (
        <>
          <PageHeader title={`Welcome back, ${user.name.split(" ")[0]}`} />
          <ServiceUnavailable />
        </>
      );
    }
    throwIfUnexpected(error);
    students = [];
    reviews = [];
  }

  const studentById = new Map(students.map((s) => [s.id, s]));
  const activeStudents = students.filter((s) => s.is_active);
  const now = new Date();
  const reviewsThisMonth = reviews.filter((r) => {
    const d = new Date(r.review_date);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }).length;

  const allRatings = reviews.map((r) => averageRatings(r.ratings)).filter((v): v is number => v !== null);
  const overallAvg = allRatings.length > 0 ? allRatings.reduce((a, b) => a + b, 0) / allRatings.length : null;

  const parameterAverages = RATING_PARAMETERS.map((param) => {
    const values = reviews
      .map((r) => (r.ratings ? numericRating(r.ratings[param.key]) : null))
      .filter((v): v is number => v !== null);
    const avg = values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : null;
    return { ...param, avg, count: values.length };
  }).filter((p) => p.avg !== null || p.count > 0);

  const recentReviews = reviews.slice(0, 5);
  const reviewedStudentIds = new Set(reviews.map((r) => r.student_id));
  const studentsWithoutReviews = activeStudents.filter((s) => !reviewedStudentIds.has(s.id)).slice(0, 5);

  const stats = [
    { label: "Total students", value: students.length, sub: `${activeStudents.length} active`, icon: Users, tone: "bg-blue-50 text-blue-700" },
    { label: "Reviews recorded", value: reviews.length, sub: `${reviewsThisMonth} this month`, icon: Star, tone: "bg-amber-50 text-amber-600" },
    { label: "Overall average", value: overallAvg !== null ? overallAvg.toFixed(1) : "—", sub: overallAvg !== null ? "out of 5 · mentor ratings" : "no mentor ratings yet", icon: GraduationCap, tone: "bg-emerald-50 text-emerald-700" },
    { label: "Active students pending review", value: activeStudents.filter((s) => !reviewedStudentIds.has(s.id)).length, sub: "active, never reviewed", icon: CalendarCheck2, tone: "bg-violet-50 text-violet-700" },
  ];

  return (
    <>
      <PageHeader
        title={`Welcome back, ${user.name.split(" ")[0]}`}
        description="An overview of BridgeLabz student reviews — recent activity, rating trends and students still awaiting their first review."
        actions={
          <>
            <Link href="/students/new" className={btnPrimary}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Add student
            </Link>
            <Link href="/reviews/new" className={btnPrimary}>
              <Star className="h-4 w-4" aria-hidden="true" /> New review
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{stat.label}</p>
                  <p className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900">{stat.value}</p>
                  <p className="mt-1 text-xs text-slate-500">{stat.sub}</p>
                </div>
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${stat.tone}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">Recent reviews</h2>
            <Link href="/reviews" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:underline">
              View all <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          {recentReviews.length === 0 ? (
            <EmptyState
              title="No reviews yet"
              description="Once mentors and reviewers start submitting feedback, the latest reviews will appear here."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentReviews.map((review) => {
                const student = studentById.get(review.student_id);
                return (
                  <li key={review.id} className="flex items-center gap-3 py-3.5">
                    <Avatar name={student?.name ?? "S"} size="sm" />
                    <div className="min-w-0 flex-1">
                      <Link href={`/reviews/${review.id}`} className="truncate font-semibold text-slate-900 hover:text-blue-800">
                        {student?.name ?? `Student #${review.student_id}`}
                      </Link>
                      <p className="text-xs text-slate-400">
                        {formatDate(review.review_date)} ·{" "}
                        {review.reviewer_id === user.id ? "Submitted by you" : `Reviewer #${review.reviewer_id}`}
                        {student?.batch ? ` · Batch ${student.batch}` : ""}
                      </p>
                    </div>
                    <AverageRatingBadge review={review} />
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="space-y-5">
          <Card className="p-6">
            <h2 className="mb-4 text-base font-semibold text-slate-900">Average by parameter</h2>
            {parameterAverages.length === 0 ? (
              <p className="text-sm text-slate-400">Mentor ratings will be summarised here by parameter.</p>
            ) : (
              <div className="space-y-4">
                {parameterAverages.map((param) => (
                  <div key={param.key}>
                    <div className="mb-1 flex items-center justify-between gap-3">
                      <span className="text-sm text-slate-700">{param.label}</span>
                      <span className="text-sm font-semibold text-slate-900">
                        {param.avg !== null ? param.avg.toFixed(1) : "—"}
                        <span className="ml-1 font-normal text-slate-400">({param.count})</span>
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-blue-700"
                        style={{ width: `${param.avg !== null ? (param.avg / 5) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {overallAvg !== null ? (
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="text-sm font-medium text-slate-600">Overall mentor average</span>
                <StarRating value={overallAvg} size={15} />
              </div>
            ) : null}
          </Card>

          <Card className="p-6">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">Awaiting first review</h2>
              <Link href="/students" className="text-sm font-semibold text-blue-700 hover:underline">
                All students
              </Link>
            </div>
            {studentsWithoutReviews.length === 0 ? (
              <p className="text-sm text-slate-400">
                {activeStudents.length === 0 ? "No active students yet." : "Every active student has at least one review. Great coverage!"}
              </p>
            ) : (
              <ul className="space-y-2.5">
                {studentsWithoutReviews.map((student) => (
                  <li key={student.id} className="flex items-center gap-3">
                    <Avatar name={student.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <Link href={`/students/${student.id}`} className="block truncate text-sm font-semibold text-slate-900 hover:text-blue-800">
                        {student.name}
                      </Link>
                      <p className="truncate text-xs text-slate-400">
                        {student.batch ? `Batch ${student.batch}` : "No batch"}
                        {student.technology ? ` · ${student.technology}` : ""}
                      </p>
                    </div>
                    <StatusBadge isActive={student.is_active} />
                    <Link
                      href={`/reviews/new?studentId=${student.id}`}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                      aria-label={`Add review for ${student.name}`}
                    >
                      Review
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
