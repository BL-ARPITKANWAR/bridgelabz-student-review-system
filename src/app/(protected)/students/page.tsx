import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Plus, Star } from "lucide-react";
import { requireSession, throwIfUnexpected, isBackendUnavailable } from "@/lib/server-session";
import { getStudentsPage } from "@/lib/server-api";
import { formatDate } from "@/lib/format";
import { Avatar, Card, EmptyState, PageHeader, ServiceUnavailable, StatusBadge, btnPrimary } from "@/components/ui";
import { StudentSearch } from "@/components/student-search";
import { Pagination } from "@/components/pagination";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Students" };

const PAGE_SIZE = 10;

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { token } = await requireSession();
  const params = await searchParams;
  const query = (params.q ?? "").trim();
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  let students: Awaited<ReturnType<typeof getStudentsPage>>;
  try {
    // Fetch one extra row: the backend returns no total, so this is how we
    // know whether a "next" page exists.
    students = await getStudentsPage(token, {
      skip: (page - 1) * PAGE_SIZE,
      limit: PAGE_SIZE + 1,
      search: query || null,
    });
  } catch (error) {
    if (isBackendUnavailable(error)) {
      return (
        <>
          <PageHeader title="Students" description="Search and manage BridgeLabz student records." />
          <ServiceUnavailable />
        </>
      );
    }
    throwIfUnexpected(error);
    students = [];
  }

  const hasNext = students.length > PAGE_SIZE;
  const visible = students.slice(0, PAGE_SIZE);
  const hasPrev = page > 1;

  const hrefForPage = (nextPage: number) => {
    const p = new URLSearchParams();
    if (query) p.set("q", query);
    if (nextPage > 1) p.set("page", String(nextPage));
    const qs = p.toString();
    return qs ? `/students?${qs}` : "/students";
  };

  return (
    <>
      <PageHeader
        title="Students"
        description={
          query
            ? `Showing results for “${query}”. Search matches student names on the server.`
            : "All BridgeLabz students, newest first. Search by name or open a profile to see review history."
        }
        actions={
          <Link href="/students/new" className={btnPrimary}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Add student
          </Link>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Suspense fallback={<div className="h-10 w-full animate-pulse rounded-lg bg-slate-200/70 sm:max-w-sm" />}>
          <StudentSearch initialQuery={query} />
        </Suspense>
        {query ? (
          <Link href="/students" className="text-sm font-medium text-blue-700 hover:underline">
            Clear search
          </Link>
        ) : null}
      </div>

      <Card>
        {visible.length === 0 ? (
          <EmptyState
            title={query ? `No students match “${query}”` : "No students yet"}
            description={
              query
                ? "Try a different spelling, or clear the search to see every student."
                : "Add your first student to start recording mentor reviews for your batch."
            }
            action={
              query ? (
                <Link href="/students" className={btnPrimary}>
                  Clear search
                </Link>
              ) : (
                <Link href="/students/new" className={btnPrimary}>
                  <Plus className="h-4 w-4" aria-hidden="true" /> Add student
                </Link>
              )
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th scope="col" className="px-5 py-3.5">Student</th>
                    <th scope="col" className="px-5 py-3.5">Batch</th>
                    <th scope="col" className="px-5 py-3.5">Technology</th>
                    <th scope="col" className="px-5 py-3.5">Status</th>
                    <th scope="col" className="px-5 py-3.5">Added</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Reviews</th>
                    <th scope="col" className="relative px-5 py-3.5"><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visible.map((student) => (
                    <tr key={student.id} className="transition hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <Link href={`/students/${student.id}`} className="flex items-center gap-3">
                          <Avatar name={student.name} size="sm" />
                          <span className="font-semibold text-slate-900 hover:text-blue-800">{student.name}</span>
                        </Link>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{student.batch ?? "—"}</td>
                      <td className="px-5 py-3.5 text-slate-600">{student.technology ?? "—"}</td>
                      <td className="px-5 py-3.5"><StatusBadge isActive={student.is_active} /></td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-500">{formatDate(student.created_at)}</td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          href={`/students/${student.id}`}
                          className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline"
                          aria-label={`View reviews for ${student.name}`}
                        >
                          <Star className="h-3.5 w-3.5" aria-hidden="true" /> View
                        </Link>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link href={`/students/${student.id}`} aria-label={`Open ${student.name}`}>
                          <ChevronRight className="ml-auto h-4.5 w-4.5 text-slate-300" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-200 px-5 py-4">
              <Pagination page={page} hasPrev={hasPrev} hasNext={hasNext} hrefForPage={hrefForPage} busyLabel="Page" />
            </div>
          </>
        )}
      </Card>
    </>
  );
}
