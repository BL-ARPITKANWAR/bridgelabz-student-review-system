import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { requireSession, throwIfUnexpected, isBackendUnavailable } from "@/lib/server-session";
import { getReview, getStudent } from "@/lib/server-api";
import { ApiError } from "@/lib/api-errors";
import { PageHeader, ServiceUnavailable, Alert } from "@/components/ui";
import { ReviewForm } from "@/components/review-form";

export const metadata: Metadata = { title: "Edit review" };

export default async function EditReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: idParam } = await params;
  const reviewId = Number.parseInt(idParam, 10);
  if (!Number.isInteger(reviewId) || reviewId <= 0) notFound();

  const { token, user } = await requireSession();

  let review;
  let studentName: string | undefined;
  try {
    review = await getReview(token, reviewId);
    try {
      const student = await getStudent(token, review.student_id);
      studentName = student.name;
    } catch (studentError) {
      if (!(studentError instanceof ApiError && studentError.isNotFound)) throw studentError;
    }
  } catch (error) {
    if (error instanceof ApiError && error.isNotFound) notFound();
    if (isBackendUnavailable(error)) {
      return (
        <>
          <PageHeader title="Edit review" />
          <ServiceUnavailable />
        </>
      );
    }
    throwIfUnexpected(error);
    notFound();
  }

  const isMine = review.reviewer_id === user.id;

  return (
    <div className="mx-auto max-w-3xl">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-500">
        <Link href="/reviews" className="hover:text-blue-800">Reviews</Link>
        <ChevronRight className="mx-1 inline h-4 w-4 text-slate-300" aria-hidden="true" />
        <Link href={`/reviews/${review.id}`} className="hover:text-blue-800">Review #{review.id}</Link>
        <ChevronRight className="mx-1 inline h-4 w-4 text-slate-300" aria-hidden="true" />
        <span className="font-medium text-slate-900" aria-current="page">Edit</span>
      </nav>
      <PageHeader
        title={`Edit review #${review.id}`}
        description={`Update ratings (if your role allows) and feedback for ${studentName ?? `student #${review.student_id}`}.`}
      />

      {!isMine ? (
        <Alert kind="warning" title="You can view this review, but not edit it">
          Only the original reviewer can edit a review, so this form is read-only.{" "}
          <Link href={`/reviews/${review.id}`} className="font-semibold underline">
            Back to the review
          </Link>
        </Alert>
      ) : null}

      <ReviewForm
        mode="edit"
        currentUser={user}
        initialReview={review}
        presetStudentId={review.student_id}
        presetStudentName={studentName}
        readOnly={!isMine}
      />
    </div>
  );
}
