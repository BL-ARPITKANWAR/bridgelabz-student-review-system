import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { AUTH_COOKIE } from "@/lib/auth-cookie";
import { getCurrentUser } from "@/lib/server-api";
import { ApiError } from "@/lib/api-errors";
import { isBackendUnavailable } from "@/lib/server-session";
import { AppShell } from "@/components/app-shell";
import { ErrorBoundary } from "@/components/error-boundary";
import { LogoutButton } from "@/components/logout-button";
import { ServiceUnavailable, btnSecondary } from "@/components/ui";
import { logger } from "@/lib/logger";
import type { CurrentUser } from "@/lib/types";

/**
 * Gate for every signed-in page: validates the httpOnly session cookie
 * against GET /api/v1/auth/me on the server before rendering anything.
 *  - no cookie / 401  -> /login
 *  - 403 (inactive)   -> explanatory screen (backend blocks inactive accounts)
 *  - backend down     -> graceful unavailable screen (no redirect loop)
 *  - anything else    -> thrown to the root error boundary
 */
export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (!token) redirect("/login?reason=auth-required");

  let user: CurrentUser | null = null;
  let forbiddenError: ApiError | null = null;
  let unavailableError: ApiError | null = null;

  try {
    user = await getCurrentUser(token);
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) {
      redirect("/login?reason=session-expired");
    }
    if (error instanceof ApiError && error.isForbidden) {
      logger.warn("protected-layout", "Account blocked by backend (403)", { message: error.message });
      forbiddenError = error;
    } else if (isBackendUnavailable(error)) {
      unavailableError = error instanceof ApiError ? error : new ApiError("Service unavailable", 503);
    } else {
      throw error;
    }
  }

  if (forbiddenError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50">
            <ShieldAlert className="h-6 w-6 text-rose-600" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-semibold text-slate-900">Account inactive</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            {forbiddenError.message} Please contact a BridgeLabz administrator to restore access.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <LogoutButton className="border border-slate-300 bg-white px-4 py-2.5 font-semibold" />
            <Link href="/profile" className={btnSecondary}>
              Service status
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (unavailableError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
        <div className="w-full max-w-2xl">
          <ServiceUnavailable detail={unavailableError.message} />
          <div className="mt-4 flex justify-center">
            <LogoutButton className="border border-slate-300 bg-white px-4 py-2.5 font-semibold" />
          </div>
        </div>
      </main>
    );
  }

  if (!user) {
    // Unreachable given the branches above; fail loudly into error.tsx.
    throw new Error("Protected layout: session could not be established");
  }

  return (
    <AppShell user={user}>
      <ErrorBoundary scope="protected-content">{children}</ErrorBoundary>
    </AppShell>
  );
}
