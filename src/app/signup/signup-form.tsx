"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck, UserRound } from "lucide-react";
import { authApi } from "@/lib/client-api";
import { toApiError } from "@/lib/api-errors";
import { safeNextPath } from "@/lib/auth-cookie";
import { RoleBadge, Alert, btnPrimary, FieldError, FormErrorSummary, inputClass, labelClass } from "@/components/ui";
import { useToast } from "@/components/toast";
import { cn } from "@/lib/cn";
import { logger } from "@/lib/logger";

const ROLE_OPTIONS = [
  { value: "MAIN_MENTOR", label: "Main Mentor", description: "Can add star ratings and comments. Can also remove other users' accounts." },
  { value: "SUB_MENTOR", label: "Sub Mentor", description: "Can add star ratings and comments for students." },
  { value: "PH", label: "PH (Practice Head)", description: "Comments only — star ratings are reserved for mentors." },
  { value: "OTHERS", label: "Other Employee", description: "Comments only — star ratings are reserved for mentors." },
] as const;

function SignupFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const next = searchParams.get("next");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<(typeof ROLE_OPTIONS)[number]["value"]>("MAIN_MENTOR");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const selectedRole = ROLE_OPTIONS.find((r) => r.value === role) ?? ROLE_OPTIONS[0];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const errors: Record<string, string> = {};
    if (!name.trim()) errors.name = "Full name is required";
    else if (name.trim().length < 2) errors.name = "Name must be at least 2 characters";
    if (!email.trim()) errors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = "Enter a valid email address";
    if (!password) errors.password = "Password is required";
    else if (password.length < 12) errors.password = "Password must be at least 12 characters";
    if (confirmPassword !== password) errors.confirmPassword = "Passwords do not match";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setBusy(true);
    try {
      const result = await authApi.signup({ name: name.trim(), email: email.trim(), password, role });
      if (result.user) {
        toast.success(`Account created — welcome, ${result.user.name.split(" ")[0]}!`);
        router.push(safeNextPath(next));
      } else {
        toast.success("Account created. Please sign in.");
        router.push("/login?reason=account-created");
      }
      router.refresh();
    } catch (error) {
      const apiError = toApiError(error);
      logger.warn("signup-form", "Signup failed", { status: apiError.status, message: apiError.message });
      setFormError(apiError.message);
      setFieldErrors(apiError.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  const field = (hasError: boolean) =>
    cn(inputClass, hasError && "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20");

  const loginHref = next ? `/login?next=${encodeURIComponent(next)}` : "/login";

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Create your account</h1>
      <p className="mt-1.5 text-sm text-slate-500">
        For BridgeLabz mentors, Practice Heads and employees. Choose the role that matches your designation.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <FormErrorSummary message={formError} fieldErrors={fieldErrors} />

        <div>
          <label htmlFor="signup-name" className={labelClass}>
            Full name <span className="text-rose-500" aria-hidden="true">*</span>
          </label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              placeholder="e.g. Priya Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={cn(field(!!fieldErrors.name), "pl-11")}
              aria-invalid={!!fieldErrors.name}
              disabled={busy}
              autoFocus
            />
          </div>
          <FieldError message={fieldErrors.name} />
        </div>

        <div>
          <label htmlFor="signup-email" className={labelClass}>
            Email address <span className="text-rose-500" aria-hidden="true">*</span>
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@bridgelabz.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={cn(field(!!fieldErrors.email), "pl-11")}
              aria-invalid={!!fieldErrors.email}
              disabled={busy}
            />
          </div>
          <FieldError message={fieldErrors.email} />
        </div>

        <div>
          <label htmlFor="signup-role" className={labelClass}>
            Your role at BridgeLabz <span className="text-rose-500" aria-hidden="true">*</span>
          </label>
          <select
            id="signup-role"
            value={role}
            onChange={(e) => setRole(e.target.value as (typeof ROLE_OPTIONS)[number]["value"])}
            className={inputClass}
            disabled={busy}
            aria-describedby="role-help"
          >
            {ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <p id="role-help" className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-slate-500">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700" aria-hidden="true" />
            <span>
              <RoleBadge role={role} /> {selectedRole.description}
            </span>
          </p>
        </div>

        <div>
          <label htmlFor="signup-password" className={labelClass}>
            Password <span className="text-rose-500" aria-hidden="true">*</span>
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="At least 12 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={cn(field(!!fieldErrors.password), "pl-11 pr-11")}
              aria-invalid={!!fieldErrors.password}
              disabled={busy}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide passwords" : "Show passwords"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 transition hover:text-slate-600"
              disabled={busy}
            >
              {showPassword ? <EyeOff className="h-4.5 w-4.5" aria-hidden="true" /> : <Eye className="h-4.5 w-4.5" aria-hidden="true" />}
            </button>
          </div>
          <FieldError message={fieldErrors.password} />
        </div>

        <div>
          <label htmlFor="signup-confirm" className={labelClass}>
            Confirm password <span className="text-rose-500" aria-hidden="true">*</span>
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              id="signup-confirm"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={cn(field(!!fieldErrors.confirmPassword), "pl-11")}
              aria-invalid={!!fieldErrors.confirmPassword}
              disabled={busy}
            />
          </div>
          <FieldError message={fieldErrors.confirmPassword} />
        </div>

        <Alert kind="info">
          Pick the role matching your actual BridgeLabz designation — Main Mentors can rate students and manage
          accounts; PH and Other employees submit comments only.
        </Alert>

        <button type="submit" disabled={busy} className={cn(btnPrimary, "w-full py-3 text-[15px]")}>
          {busy ? (
            <>
              <Loader2 className="h-4.5 w-4.5 animate-spin" aria-hidden="true" /> Creating account…
            </>
          ) : (
            "Create account"
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link href={loginHref} className="font-semibold text-blue-700 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}

export function SignupForm() {
  return (
    <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-slate-100" aria-busy="true" />}>
      <SignupFormInner />
    </Suspense>
  );
}
