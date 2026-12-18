"use client";

import "./globals.css";

/**
 * Last-resort boundary: only rendered when the root layout itself fails,
 * so it must provide its own <html> and <body>. Uses inline/Tailwind
 * utility classes only (no app providers are available here).
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
        <main className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
          <h1 className="text-2xl font-bold">BridgeLabz Review System</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-500">
            The application failed to start correctly. Please reload the page — if the problem continues,
            contact your BridgeLabz administrator
            {error.digest ? (
              <>
                {" "}
                with reference <span className="font-mono font-medium text-slate-700">{error.digest}</span>
              </>
            ) : null}
            .
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800"
          >
            Reload
          </button>
          <a href="/login" className="mt-3 text-sm font-medium text-blue-700 hover:underline">
            Go to sign-in
          </a>
        </main>
      </body>
    </html>
  );
}
