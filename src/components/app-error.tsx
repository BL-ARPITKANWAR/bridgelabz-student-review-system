import Link from "next/link";
import { AlertOctagon, Home, LifeBuoy, RotateCcw } from "lucide-react";
import { btnPrimary, btnSecondary } from "./ui";

/**
 * Shared fallback UI for Next.js error boundaries. Deliberately shows no
 * stack traces or internal details to users — only a reference digest
 * (in production) that support can look up in server logs.
 */
export function AppError({
  title = "Something went wrong",
  digest,
  onRetry,
  showHome = true,
}: {
  title?: string;
  digest?: string;
  onRetry?: () => void;
  showHome?: boolean;
}) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center px-4 py-16 text-center">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50">
        <AlertOctagon className="h-7 w-7 text-rose-600" aria-hidden="true" />
      </div>
      <h1 className="text-xl font-bold text-slate-900">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-500">
        This BridgeLabz internal page hit an unexpected error. Your saved data is safe.
        Please retry — and if the problem continues, contact your BridgeLabz administrator
        {digest ? (
          <>
            {" "}
            with reference <span className="font-mono font-medium text-slate-700">{digest}</span>
          </>
        ) : null}
        .
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onRetry ? (
          <button type="button" onClick={onRetry} className={btnPrimary}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
        ) : null}
        {showHome ? (
          <Link href="/dashboard" className={btnSecondary}>
            <Home className="h-4 w-4" aria-hidden="true" />
            Go to Dashboard
          </Link>
        ) : null}
        <Link href="/profile" className={btnSecondary}>
          <LifeBuoy className="h-4 w-4" aria-hidden="true" />
          Service status
        </Link>
      </div>
    </div>
  );
}
