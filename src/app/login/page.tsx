import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ClipboardList, GraduationCap, ShieldCheck, Star } from "lucide-react";
import { AUTH_COOKIE } from "@/lib/auth-cookie";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (token) redirect("/dashboard");

  return (
    <main className="flex min-h-screen bg-slate-50">
      {/* Brand panel (desktop) */}
      <aside className="relative hidden w-[44%] flex-col justify-between overflow-hidden bg-blue-900 px-10 py-10 text-white xl:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-blue-800/60" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-amber-500/20" aria-hidden="true" />
        <div className="relative flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
            <ClipboardList className="h-6 w-6" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-lg font-bold leading-tight">BridgeLabz</span>
            <span className="block text-sm text-blue-200">Student Review System</span>
          </span>
        </div>

        <div className="relative max-w-md">
          <h2 className="text-3xl font-bold leading-snug">Mentor reviews, organised for every student.</h2>
          <p className="mt-3 text-sm leading-relaxed text-blue-100">
            Track student performance across batches — structured ratings from Main and Sub Mentors,
            detailed feedback from every reviewer, all in one internal workspace.
          </p>
          <ul className="mt-8 space-y-4 text-sm">
            <li className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10">
                <GraduationCap className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-semibold">Student directory</span>
                <span className="text-blue-200">Batch and technology tracking with searchable records.</span>
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10">
                <Star className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-semibold">Structured evaluations</span>
                <span className="text-blue-200">Six rating parameters plus detailed feedback sections.</span>
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-semibold">Role-based access</span>
                <span className="text-blue-200">Only mentors score students; reviewers edit only their own reviews.</span>
              </span>
            </li>
          </ul>
        </div>

        <p className="relative text-xs text-blue-300">For authorised BridgeLabz mentors and staff only.</p>
      </aside>

      {/* Form panel */}
      <section className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 xl:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-800 text-white">
              <ClipboardList className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-bold leading-tight text-slate-900">BridgeLabz</span>
              <span className="block text-xs text-slate-500">Student Review System</span>
            </span>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <LoginForm />
          </div>
          <p className="mt-5 text-center text-xs text-slate-400">
            Protected internal system · Sessions expire after 30 minutes
          </p>
        </div>
      </section>
    </main>
  );
}
