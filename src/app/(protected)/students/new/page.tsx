import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { StudentForm } from "@/components/student-form";

export const metadata: Metadata = { title: "Add student" };

export default function NewStudentPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Add student"
        description="Create a BridgeLabz student record. You can add reviews for them right after creating the profile."
      />
      <StudentForm mode="create" />
    </div>
  );
}
