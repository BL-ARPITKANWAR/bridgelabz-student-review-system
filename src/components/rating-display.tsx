import { Star, StarHalf } from "lucide-react";
import {
  averageRatings,
  orderedCommentEntries,
  orderedRatingEntries,
  ratingBand,
  type RatingEntry,
} from "@/lib/evaluation-schema";
import { cn } from "@/lib/cn";
import type { StudentReview } from "@/lib/types";

export function StarRating({ value, size = 16 }: { value: number | null; size?: number }) {
  if (value === null) {
    return <span className="text-sm text-slate-400">Not rated</span>;
  }
  const full = Math.floor(value);
  const half = value - full >= 0.5;
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`Rated ${value.toFixed(1)} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => {
        if (i < full) return <Star key={i} style={{ width: size, height: size }} className="fill-amber-400 text-amber-400" aria-hidden="true" />;
        if (i === full && half) {
          return (
            <span key={i} className="relative inline-flex" style={{ width: size, height: size }} aria-hidden="true">
              <Star style={{ width: size, height: size }} className="absolute inset-0 text-slate-300" />
              <StarHalf style={{ width: size, height: size }} className="absolute inset-0 fill-amber-400 text-amber-400" />
            </span>
          );
        }
        return <Star key={i} style={{ width: size, height: size }} className="text-slate-300" aria-hidden="true" />;
      })}
      <span className="ml-1.5 text-sm font-semibold text-slate-700">{value.toFixed(1)}</span>
    </span>
  );
}

export function AverageRatingBadge({ review }: { review: StudentReview }) {
  const avg = averageRatings(review.ratings);
  if (avg === null) {
    return <span className="text-xs font-medium text-slate-400">No ratings</span>;
  }
  return (
    <span className="inline-flex items-center gap-2">
      <StarRating value={avg} />
      <span className="hidden text-xs font-medium text-slate-500 sm:inline">{ratingBand(avg)}</span>
    </span>
  );
}

function RatingBar({ entry }: { entry: RatingEntry }) {
  const pct = entry.value === null ? 0 : (entry.value / 5) * 100;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3">
        <span className="text-sm text-slate-700">
          {entry.label}
          {!entry.known ? <span className="ml-2 text-xs text-slate-400">(from existing data)</span> : null}
        </span>
        {entry.value !== null ? (
          <StarRating value={entry.value} size={14} />
        ) : (
          <span className="text-sm font-medium text-slate-600">{entry.raw == null ? "—" : String(entry.raw)}</span>
        )}
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="presentation">
        <div className="h-full rounded-full bg-blue-700 transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function RatingsSection({ review }: { review: StudentReview }) {
  const entries = orderedRatingEntries(review.ratings);
  if (entries.length === 0) return null;
  return (
    <div className="space-y-4">
      {entries.map((entry) => (
        <RatingBar key={entry.key} entry={entry} />
      ))}
    </div>
  );
}

export function CommentsSection({ review }: { review: StudentReview }) {
  const entries = orderedCommentEntries(review.comments);
  if (entries.length === 0) {
    return <p className="text-sm text-slate-400">No comments recorded for this review.</p>;
  }
  return (
    <div className="space-y-5">
      {entries.map((entry) => (
        <div key={entry.key}>
          <h4 className="text-sm font-semibold text-slate-900">
            {entry.label}
            {!entry.known ? <span className="ml-2 font-normal text-slate-400">(from existing data)</span> : null}
          </h4>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{entry.text}</p>
        </div>
      ))}
    </div>
  );
}

export function averageBarTone(avg: number | null): string {
  if (avg === null) return "bg-slate-200 text-slate-500";
  if (avg >= 4.5) return "bg-emerald-50 text-emerald-800 ring-emerald-200";
  if (avg >= 3.5) return "bg-blue-50 text-blue-800 ring-blue-200";
  if (avg >= 2.5) return "bg-amber-50 text-amber-800 ring-amber-200";
  return "bg-rose-50 text-rose-700 ring-rose-200";
}

export function cnAverage(avg: number | null): string {
  return cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset", averageBarTone(avg));
}
