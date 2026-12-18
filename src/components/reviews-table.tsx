"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Star } from "lucide-react";
import { averageRatings } from "@/lib/evaluation-schema";
import { formatDate } from "@/lib/format";
import { EmptyState } from "./ui";
import { AverageRatingBadge } from "./rating-display";
import type { StudentReview } from "@/lib/types";

export interface ReviewRow {
  review: StudentReview;
  studentName: string;
  studentBatch: string | null;
}

/** Client-side filter over the server-fetched review list (name / batch / id / reviewer). */
export function ReviewsTable({ rows, currentUserId }: { rows: ReviewRow[]; currentUserId: number }) {
  const [query, setQuery] = useState("");
  const [onlyMine, setOnlyMine] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (onlyMine && row.review.reviewer_id !== currentUserId) return false;
      if (!q) return true;
      const haystack = [
        row.studentName,
        row.studentBatch ?? "",
        String(row.review.student_id),
        String(row.review.id),
        String(row.review.reviewer_id),
      ]
        .join(" ")
        .toLowerCase();
      return q.split(/\s+/).every((token) => haystack.includes(token));
    });
  }, [rows, query, onlyMine, currentUserId]);

  const ratedRows = rows.filter((r) => averageRatings(r.review.ratings) !== null).length;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by student, batch or review #…"
            aria-label="Filter reviews"
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-11 pr-4 text-sm shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 [&::-webkit-search-cancel-button]:hidden"
          />
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={onlyMine}
            onChange={(e) => setOnlyMine(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-blue-700"
          />
          My reviews only
        </label>
        <p className="text-xs text-slate-400">
          {filtered.length} of {rows.length} reviews ({ratedRows} with mentor ratings)
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={rows.length === 0 ? "No reviews recorded yet" : "No reviews match your filter"}
          description={
            rows.length === 0
              ? "Reviews submitted by BridgeLabz mentors and reviewers will appear here."
              : "Try a different student name, or switch off “My reviews only”."
          }
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th scope="col" className="px-5 py-3.5">Student</th>
                <th scope="col" className="px-5 py-3.5">Review date</th>
                <th scope="col" className="px-5 py-3.5">Rating</th>
                <th scope="col" className="px-5 py-3.5">Feedback</th>
                <th scope="col" className="px-5 py-3.5">Reviewer</th>
                <th scope="col" className="px-5 py-3.5 text-right">Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(({ review, studentName, studentBatch }) => {
                const firstComment = review.comments
                  ? Object.values(review.comments).find((v) => typeof v === "string" && v.trim() !== "")
                  : undefined;
                const isMine = review.reviewer_id === currentUserId;
                return (
                  <tr key={review.id} className="transition hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <Link href={`/students/${review.student_id}`} className="font-semibold text-slate-900 hover:text-blue-800">
                        {studentName}
                      </Link>
                      <span className="block text-xs text-slate-400">
                        {studentBatch ? `Batch ${studentBatch} · ` : ""}Student #{review.student_id}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">{formatDate(review.review_date)}</td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <AverageRatingBadge review={review} />
                    </td>
                    <td className="max-w-xs px-5 py-3.5 text-slate-600">
                      {typeof firstComment === "string" ? (
                        <span className="line-clamp-1">“{firstComment}”</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <Star className="h-3.5 w-3.5" aria-hidden="true" /> Ratings only
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                      {isMine ? (
                        <span className="font-medium text-blue-700">You</span>
                      ) : (
                        <>Reviewer #{review.reviewer_id}</>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link href={`/reviews/${review.id}`} className="font-semibold text-blue-700 hover:underline">
                        View
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
