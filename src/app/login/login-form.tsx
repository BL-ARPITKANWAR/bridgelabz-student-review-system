"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { authApi } from "@/lib/client-api";
import { toApiError } from "@/lib/api-errors";
import { safeNextPath } from "@/lib/auth-cookie";
import { logger } from "@/lib/logger";
import { Alert, btnPrimary, FieldError, inputClass, labelClass } from "@/components/ui";
import { useToast } from "@/components/toast";
import { cn } from "@/lib/cn";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const reason = searchParams.get("reason");
  const next = searchParams.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const trimmedEmail = email.trim();
    const errors: Record<string, string> = {};
    if (!trimmedEmail) errors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) errors.email = "Enter a valid email address";
    if (!password) errors.password = "Password is required";
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setBusy(true);
    try {
      const result = await authApi.login(trimmedEmail, password);
      toast.success(`Welcome${result.user?.name ? `, ${result.user.name.split(" ")[0]}` : ""}! Signed in successfully.`);
      router.push(safeNextPath(next));
      router.refresh();
    } catch (error) {
      const apiError = toApiError(error);
      logger.warn("login-form", "Sign-in failed", { status: apiError.status, message: apiError.message });
      setFormError(apiError.message);
      setFieldErrors(apiError.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {reason === "session-expired" ? (
        <div className="mb-5">
          <Alert kind="warning" title="Session expired">
            Your sign-in expired (sessions last 30 minutes). Please sign in again to continue.
          </Alert>
        </div>
      ) : null}
      {reason === "auth-required" ? (
        <div className="mb-5">
          <Alert kind="info" title="Sign-in required">
            Please sign in with your BridgeLabz account to continue.
          </Alert>
        </div>
      ) : null}
      {reason === "logged-out" ? (
        <div className="mb-5">
          <Alert kind="success" title="Signed out">
            You have been signed out. See you soon.
          </Alert>
        </div>
      ) : null}
      {reason === "account-created" ? (
        <div className="mb-5">
          <Alert kind="success" title="Account created">
            Your BridgeLabz account is ready. Please sign in to continue.
          </Alert>
        </div>
      ) : null}

      <h1 className="text-2xl font-bold text-slate-900">Sign in</h1>
      <p className="mt-1.5 text-sm text-slate-500">
        Sign in with your BridgeLabz reviewer account.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        {formError ? (
          <Alert kind="error" title="Sign-in failed">
            {formError}
          </Alert>
        ) : null}

        <div>
          <label htmlFor="email" className={labelClass}>
            Email address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              inputMode="email"
              placeholder="you@bridgelabz.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={cn(inputClass, "pl-11", fieldErrors.email && "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20")}
              aria-invalid={!!fieldErrors.email}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
              disabled={busy}
            />
          </div>
          <div id="email-error">
            <FieldError message={fieldErrors.email} />
          </div>
        </div>

        <div>
          <label htmlFor="password" className={labelClass}>
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={cn(inputClass, "pl-11 pr-11", fieldErrors.password && "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20")}
              aria-invalid={!!fieldErrors.password}
              aria-describedby={fieldErrors.password ? "password-error" : undefined}
              disabled={busy}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 transition hover:text-slate-600"
              disabled={busy}
            >
              {showPassword ? <EyeOff className="h-4.5 w-4.5" aria-hidden="true" /> : <Eye className="h-4.5 w-4.5" aria-hidden="true" />}
            </button>
          </div>
          <div id="password-error">
            <FieldError message={fieldErrors.password} />
          </div>
        </div>

        <button type="submit" disabled={busy} className={cn(btnPrimary, "w-full py-3 text-[15px]")}>
          {busy ? (
            <>
              <Loader2 className="h-4.5 w-4.5 animate-spin" aria-hidden="true" /> Signing in…
            </>
          ) : (
            "Sign in"
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        No account yet?{" "}
        <Link href={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"} className="font-semibold text-blue-700 hover:underline">
          Create your account
        </Link>
      </p>
      <p className="mt-4 rounded-lg bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-500 ring-1 ring-slate-200">
        Choose the role matching your BridgeLabz designation when you sign up — Main Mentors and Sub Mentors can
        rate students; PH and other employees submit comments. If you cannot sign in, contact your BridgeLabz
        coordinator.
      </p>
    </div>
  );
}

export function LoginForm() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-slate-100" aria-busy="true" />}>
      <LoginFormInner />
    </Suspense>
  );
}
