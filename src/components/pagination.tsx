import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Server-rendered prev/next pagination. The backend returns a bare array
 * (no total), so callers fetch pageSize+1 rows to know whether a next
 * page exists — this component only needs hasPrev/hasNext flags.
 */
export function Pagination({
  page,
  hasPrev,
  hasNext,
  hrefForPage,
  busyLabel = "Page",
}: {
  page: number;
  hasPrev: boolean;
  hasNext: boolean;
  hrefForPage: (page: number) => string;
  busyLabel?: string;
}) {
  const base =
    "inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50";
  const disabled = "pointer-events-none cursor-not-allowed border-slate-200 text-slate-300 shadow-none hover:bg-white";

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
      <p className="text-sm text-slate-500">
        {busyLabel} <span className="font-semibold text-slate-900">{page}</span>
      </p>
      <div className="flex items-center gap-2">
        {hasPrev ? (
          <Link href={hrefForPage(page - 1)} className={base} rel="prev">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Previous
          </Link>
        ) : (
          <span className={cn(base, disabled)} aria-disabled="true">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Previous
          </span>
        )}
        {hasNext ? (
          <Link href={hrefForPage(page + 1)} className={base} rel="next">
            Next <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : (
          <span className={cn(base, disabled)} aria-disabled="true">
            Next <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>
    </nav>
  );
}
