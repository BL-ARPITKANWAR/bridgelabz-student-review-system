import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { requireSession, throwIfUnexpected, isBackendUnavailable } from "@/lib/server-session";
import { getAllReviews, getAllStudents } from "@/lib/server-api";
import { PageHeader, ServiceUnavailable, Card, btnPrimary } from "@/components/ui";
import { ReviewsTable, type ReviewRow } from "@/components/reviews-table";

export const metadata: Metadata = { title: "Reviews" };

export default async function ReviewsPage() {
  const { token, user } = await requireSession();

  let rows: ReviewRow[];
  try {
    const [reviews, students] = await Promise.all([getAllReviews(token), getAllStudents(token)]);
    const byId = new Map(students.map((s) => [s.id, s]));
    rows = reviews.map((review) => ({
      review,
      studentName: byId.get(review.student_id)?.name ?? `Student #${review.student_id}`,
      studentBatch: byId.get(review.student_id)?.batch ?? null,
    }));
  } catch (error) {
    if (isBackendUnavailable(error)) {
      return (
        <>
          <PageHeader title="Reviews" description="Every review submitted in the BridgeLabz Student Review System." />
          <ServiceUnavailable />
        </>
      );
    }
    throwIfUnexpected(error);
    rows = [];
  }

  return (
    <>
      <PageHeader
        title="Reviews"
        description="Every review submitted by BridgeLabz mentors and reviewers, newest first. Filter by student or batch, or show only your own reviews."
        actions={
          <Link href="/reviews/new" className={btnPrimary}>
            <Plus className="h-4 w-4" aria-hidden="true" /> New review
          </Link>
        }
      />
      <Card className="p-5 sm:p-6">
        <ReviewsTable rows={rows} currentUserId={user.id} />
      </Card>
    </>
  );
}
