import Link from "next/link";
import { Compass, Home } from "lucide-react";
import { btnPrimary, btnSecondary } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center px-4 py-20 text-center">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50">
        <Compass className="h-7 w-7 text-blue-800" aria-hidden="true" />
      </div>
      <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">404</p>
      <h1 className="mt-1 text-xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-500">
        This page doesn&apos;t exist in the BridgeLabz Student Review System. It may have been moved or the
        student/review may have been removed.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link href="/dashboard" className={btnPrimary}>
          <Home className="h-4 w-4" aria-hidden="true" />
          Go to Dashboard
        </Link>
        <Link href="/students" className={btnSecondary}>
          Browse students
        </Link>
      </div>
    </div>
  );
}
