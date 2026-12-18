"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { authApi } from "@/lib/client-api";
import { toApiError } from "@/lib/api-errors";
import { useToast } from "./toast";
import { cn } from "@/lib/cn";
import { logger } from "@/lib/logger";

export function LogoutButton({ className, showLabel = true }: { className?: string; showLabel?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function handleLogout() {
    setBusy(true);
    try {
      await authApi.logout();
    } catch (error) {
      // Even if the cookie-clear call hiccups, send the user to the login
      // screen — the protected layout will re-check and bounce if needed.
      logger.warn("logout", "Logout request failed", { message: toApiError(error).message });
      toast.info("Signing out locally. If you are redirected back, please clear your browser cookies.");
    }
    router.push("/login?reason=logged-out");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={busy}
      className={cn(
        "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-60",
        className,
      )}
    >
      <LogOut className="h-4.5 w-4.5" aria-hidden="true" />
      {showLabel ? (busy ? "Signing out…" : "Sign out") : null}
    </button>
  );
}
