import type { ReactNode } from "react";
import { BrandLogo } from "./brand-logo";

/**
 * Shared public/auth page frame (login + signup): BridgeLabz branded panel
 * on desktop, logo header on mobile, centred white form card.
 */
export function AuthLayout({ children, panelBody }: { children: ReactNode; panelBody: ReactNode }) {
  return (
    <main className="flex min-h-screen bg-slate-50">
      {/* Brand panel (desktop) */}
      <aside className="relative hidden w-[44%] flex-col justify-between overflow-hidden bg-blue-900 px-10 py-10 text-white xl:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-blue-800/60" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-amber-500/20" aria-hidden="true" />
        <div className="relative flex items-center gap-3">
          <span className="inline-flex h-14 items-center rounded-xl bg-white px-3 py-1.5 shadow-sm">
            <BrandLogo className="h-full w-auto" />
          </span>
          <span>
            <span className="block text-lg font-bold leading-tight">BridgeLabz</span>
            <span className="block text-sm text-blue-200">Student Review System</span>
          </span>
        </div>

        <div className="relative max-w-md">{panelBody}</div>

        <p className="relative text-xs text-blue-300">For authorised BridgeLabz mentors and staff only.</p>
      </aside>

      {/* Form panel */}
      <section className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 xl:hidden">
            <span className="inline-flex h-12 items-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-sm">
              <BrandLogo className="h-full w-auto" />
            </span>
            <span>
              <span className="block font-bold leading-tight text-slate-900">BridgeLabz</span>
              <span className="block text-xs text-slate-500">Student Review System</span>
            </span>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">{children}</div>
          <p className="mt-5 text-center text-xs text-slate-400">
            Protected internal system · Sessions expire after 30 minutes
          </p>
        </div>
      </section>
    </main>
  );
}
