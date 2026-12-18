import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { MessageSquareText, ShieldCheck, Star } from "lucide-react";
import { AUTH_COOKIE } from "@/lib/auth-cookie";
import { AuthLayout } from "@/components/auth-layout";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Create account" };

const PANEL_FEATURES = [
  {
    icon: Star,
    title: "Mentors rate students",
    text: "Main and Sub Mentors add 1–5 ratings on seven parameters plus detailed feedback.",
  },
  {
    icon: MessageSquareText,
    title: "PH & employees comment",
    text: "Practice Heads and other employees contribute written feedback on every student.",
  },
  {
    icon: ShieldCheck,
    title: "Your reviews stay yours",
    text: "Only the reviewer who wrote a review can edit or delete it.",
  },
];

export default async function SignupPage() {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (token) redirect("/dashboard");

  return (
    <AuthLayout
      panelBody={
        <>
          <h2 className="text-3xl font-bold leading-snug">Join as a BridgeLabz reviewer.</h2>
          <p className="mt-3 text-sm leading-relaxed text-blue-100">
            Create your account with the role that matches your designation, then start reviewing
            students from your very first sign-in.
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
      <SignupForm />
    </AuthLayout>
  );
}
