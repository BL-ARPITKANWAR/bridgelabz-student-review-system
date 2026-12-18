import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requireSession, throwIfUnexpected, isBackendUnavailable } from "@/lib/server-session";
import { getAllStudents, getStudent } from "@/lib/server-api";
import { ApiError } from "@/lib/api-errors";
import { PageHeader, ServiceUnavailable, EmptyState, Card, btnPrimary } from "@/components/ui";
import { ReviewForm } from "@/components/review-form";
import { Plus } from "lucide-react";

export const metadata: Metadata = { title: "New review" };

export default async function NewReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ studentId?: string }>;
}) {
  const { token, user } = await requireSession();
  const params = await searchParams;
  const presetIdRaw = params.studentId ? Number.parseInt(params.studentId, 10) : NaN;

  let students: Awaited<ReturnType<typeof getAllStudents>> = [];
  let presetStudent: Awaited<ReturnType<typeof getStudent>> | null = null;
  try {
    if (Number.isInteger(presetIdRaw) && presetIdRaw > 0) {
      presetStudent = await getStudent(token, presetIdRaw);
    } else {
      students = await getAllStudents(token);
    }
  } catch (error) {
    if (error instanceof ApiError && error.isNotFound && Number.isInteger(presetIdRaw)) {
      return (
        <Card>
          <EmptyState
            title="Student not found"
            description={`Student #${presetIdRaw} does not exist. Choose a student from the directory instead.`}
            action={
              <Link href="/students" className={btnPrimary}>
                Browse students
              </Link>
            }
          />
        </Card>
      );
    }
    if (isBackendUnavailable(error)) {
      return (
        <>
          <PageHeader title="New review" />
          <ServiceUnavailable />
        </>
      );
    }
    throwIfUnexpected(error);
  }

  if (!presetStudent && students.length === 0) {
    return (
      <>
        <PageHeader
          title="New review"
          description="Reviews are recorded against a student profile. Add a student first, then come back to write their review."
        />
        <Card>
          <EmptyState
            title="No students to review yet"
            description="There are no student profiles in the system. Add a student first — reviews need a student to attach to."
            action={
              <Link href="/students/new" className={btnPrimary}>
                <Plus className="h-4 w-4" aria-hidden="true" /> Add student
              </Link>
            }
          />
        </Card>
      </>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-500">
        <Link href="/reviews" className="hover:text-blue-800">Reviews</Link>
        <ChevronRight className="mx-1 inline h-4 w-4 text-slate-300" aria-hidden="true" />
        {presetStudent ? (
          <>
            <Link href={`/students/${presetStudent.id}`} className="hover:text-blue-800">{presetStudent.name}</Link>
            <ChevronRight className="mx-1 inline h-4 w-4 text-slate-300" aria-hidden="true" />
          </>
        ) : null}
        <span className="font-medium text-slate-900" aria-current="page">New review</span>
      </nav>
      <PageHeader
        title={presetStudent ? `Review ${presetStudent.name}` : "New review"}
        description={
          presetStudent
            ? "Rate the six parameters (mentors) and add feedback sections. At least one rating or comment is required."
            : "Choose the student, rate the six parameters (mentors) and add feedback sections."
        }
      />
      <ReviewForm
        mode="create"
        currentUser={user}
        presetStudentId={presetStudent?.id}
        presetStudentName={presetStudent?.name}
        students={students.map((s) => ({ id: s.id, name: s.name, batch: s.batch, technology: s.technology, is_active: s.is_active }))}
      />
    </div>
  );
}
