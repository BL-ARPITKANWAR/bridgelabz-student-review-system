import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { GraduationCap, ShieldCheck, Star } from "lucide-react";
import { AUTH_COOKIE } from "@/lib/auth-cookie";
import { AuthLayout } from "@/components/auth-layout";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

const PANEL_FEATURES = [
  {
    icon: GraduationCap,
    title: "Student directory",
    text: "Batch and technology tracking with searchable records.",
  },
  {
    icon: Star,
    title: "Structured evaluations",
    text: "Seven rating parameters plus detailed feedback sections.",
  },
  {
    icon: ShieldCheck,
    title: "Role-based access",
    text: "Only mentors score students; reviewers edit only their own reviews.",
  },
];

export default async function LoginPage() {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (token) redirect("/dashboard");

  return (
    <AuthLayout
      panelBody={
        <>
          <h2 className="text-3xl font-bold leading-snug">Mentor reviews, organised for every student.</h2>
          <p className="mt-3 text-sm leading-relaxed text-blue-100">
            Track student performance across batches — structured ratings from Main and Sub Mentors,
            detailed feedback from every reviewer, all in one internal workspace.
          </p>
          <ul className="mt-8 space-y-4 text-sm">
            {PANEL_FEATURES.map((feature) => (
              <li key={feature.title} className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <feature.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-semibold">{feature.title}</span>
                  <span className="text-blue-200">{feature.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      }
    >
      <LoginForm />
    </AuthLayout>
  );
}
