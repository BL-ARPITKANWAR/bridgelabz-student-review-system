import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { requireSession, throwIfUnexpected, isBackendUnavailable } from "@/lib/server-session";
import { getStudent } from "@/lib/server-api";
import { ApiError } from "@/lib/api-errors";
import { PageHeader, ServiceUnavailable } from "@/components/ui";
import { StudentForm } from "@/components/student-form";

export const metadata: Metadata = { title: "Edit student" };

export default async function EditStudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: idParam } = await params;
  const studentId = Number.parseInt(idParam, 10);
  if (!Number.isInteger(studentId) || studentId <= 0) notFound();

  const { token } = await requireSession();

  let student;
  try {
    student = await getStudent(token, studentId);
  } catch (error) {
    if (error instanceof ApiError && error.isNotFound) notFound();
    if (isBackendUnavailable(error)) {
      return (
        <>
          <PageHeader title="Edit student" />
          <ServiceUnavailable />
        </>
      );
    }
    throwIfUnexpected(error);
    notFound();
  }

  return (
    <div className="mx-auto max-w-2xl">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-500">
        <Link href="/students" className="hover:text-blue-800">Students</Link>
        <ChevronRight className="mx-1 inline h-4 w-4 text-slate-300" aria-hidden="true" />
        <Link href={`/students/${student.id}`} className="hover:text-blue-800">{student.name}</Link>
        <ChevronRight className="mx-1 inline h-4 w-4 text-slate-300" aria-hidden="true" />
        <span className="font-medium text-slate-900" aria-current="page">Edit</span>
      </nav>
      <PageHeader title={`Edit ${student.name}`} description="Update the student's name, batch or technology. Review history stays linked to this profile." />
      <StudentForm mode="edit" student={student} />
    </div>
  );
}
