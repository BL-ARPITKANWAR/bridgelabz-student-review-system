import type { Metadata } from "next";
import { CheckCircle2, KeyRound, ShieldCheck, XCircle } from "lucide-react";
import { requireSession } from "@/lib/server-session";
import { getBackendHealth } from "@/lib/server-api";
import { canScore, roleLabel } from "@/lib/types";
import { Avatar, Card, PageHeader, RoleBadge, StatusBadge } from "@/components/ui";
import { LogoutButton } from "@/components/logout-button";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "My profile" };

const PERMISSIONS: Array<{ label: string; mentor: boolean; reviewer: boolean }> = [
  { label: "Sign in and view students & reviews", mentor: true, reviewer: true },
  { label: "Add star ratings (1–5)", mentor: true, reviewer: false },
  { label: "Submit written feedback comments", mentor: true, reviewer: true },
  { label: "Edit / delete reviews you submitted", mentor: true, reviewer: true },
  { label: "Edit / delete other reviewers' reviews", mentor: false, reviewer: false },
  { label: "Add students and update batch / technology", mentor: true, reviewer: true },
];

export default async function ProfilePage() {
  const { user } = await requireSession();
  const health = await getBackendHealth();
  const scoring = canScore(user.role);

  return (
    <>
      <PageHeader
        title="My profile"
        description="Your BridgeLabz reviewer account, role permissions and review-service status."
      />

      <div className="grid gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
        <Card className="p-6 text-center">
          <div className="flex justify-center">
            <Avatar name={user.name} size="lg" />
          </div>
          <h2 className="mt-3 text-lg font-bold text-slate-900">{user.name}</h2>
          <p className="text-sm text-slate-500">{user.email}</p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <RoleBadge role={user.role} />
            <StatusBadge isActive={user.is_active} />
          </div>

          <dl className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-left text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">User ID</dt>
              <dd className="font-medium text-slate-900">#{user.id}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Role</dt>
              <dd className="font-medium text-slate-900">{roleLabel(user.role)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Can submit ratings</dt>
              <dd className="font-medium text-slate-900">{scoring ? "Yes — mentor scoring" : "No — comments only"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="flex items-center gap-1.5 text-slate-500">
                <KeyRound className="h-4 w-4" aria-hidden="true" /> Session
              </dt>
              <dd className="font-medium text-slate-900">Expires after 30 min</dd>
            </div>
          </dl>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <LogoutButton className="w-full justify-center border border-slate-300 bg-white px-4 py-2.5 font-semibold" />
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <ShieldCheck className="h-5 w-5 text-blue-700" aria-hidden="true" /> What your role can do
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Permissions are enforced by the BridgeLabz backend. The interface mirrors them so you only see
              actions that will succeed.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-400">
                    <th scope="col" className="py-2.5 pr-4">Action</th>
                    <th scope="col" className="px-3 py-2.5 text-center">Main / Sub Mentor</th>
                    <th scope="col" className="px-3 py-2.5 text-center">PH / Others</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {PERMISSIONS.map((row) => (
                    <tr key={row.label}>
                      <td className="py-3 pr-4 text-slate-700">{row.label}</td>
                      <td className="px-3 py-3 text-center">
                        {row.mentor ? (
                          <CheckCircle2 className="mx-auto h-5 w-5 text-emerald-600" aria-label="Allowed" />
                        ) : (
                          <XCircle className="mx-auto h-5 w-5 text-slate-300" aria-label="Not allowed" />
                        )}
                      </td>
                      <td className="px-3 py-3 text-center">
                        {row.reviewer ? (
                          <CheckCircle2 className="mx-auto h-5 w-5 text-emerald-600" aria-label="Allowed" />
                        ) : (
                          <XCircle className="mx-auto h-5 w-5 text-slate-300" aria-label="Not allowed" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className={cn("mt-4 rounded-lg px-4 py-3 text-sm", scoring ? "bg-blue-50 text-blue-800" : "bg-amber-50 text-amber-800")}>
              {scoring
                ? "As a mentor, your reviews can include star ratings on all six parameters — these feed the dashboard averages."
                : "As a non-mentor reviewer, submit detailed written feedback. Star ratings are reserved for Main and Sub Mentors."}
            </p>
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-semibold text-slate-900">Review service status</h2>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {health.up ? (
                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" /> Backend reachable
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1 text-sm font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
                  <span className="h-2 w-2 rounded-full bg-rose-500" aria-hidden="true" /> Backend unreachable
                </span>
              )}
              <span className="text-sm text-slate-500">{health.detail}</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              If the service is unreachable, data pages show a recovery panel instead of an error. Ask a BridgeLabz
              administrator to restart the Student Review System API service, then reload this page.
            </p>
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-semibold text-slate-900">Application user guide</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              Step-by-step instructions for every portal — sign-up, students, reviews, ratings, roles and
              troubleshooting.
            </p>
            <a
              href="https://github.com/BL-ARPITKANWAR/bridgelabz-student-review-system/blob/main/USER_GUIDE.md"
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              Open the user guide
            </a>
          </Card>
        </div>
      </div>
    </>
  );
}
