"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Save } from "lucide-react";
import { studentsApi } from "@/lib/client-api";
import { toApiError } from "@/lib/api-errors";
import { logger } from "@/lib/logger";
import { btnPrimary, btnSecondary, FieldError, FormErrorSummary, inputClass, labelClass, Card } from "./ui";
import { useToast } from "./toast";
import { cn } from "@/lib/cn";
import type { Student } from "@/lib/types";

interface StudentFormProps {
  mode: "create" | "edit";
  student?: Student;
}

/** Validation mirrors the backend StudentCreate/StudentUpdate schemas. */
function validate(values: { name: string; batch: string; technology: string }): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = values.name.trim();
  if (!name) errors.name = "Student name is required";
  else if (name.length < 2) errors.name = "Name must be at least 2 characters";
  else if (name.length > 100) errors.name = "Name must be at most 100 characters";
  if (values.batch.trim().length > 50) errors.batch = "Batch must be at most 50 characters";
  if (values.technology.trim().length > 100) errors.technology = "Technology must be at most 100 characters";
  return errors;
}

export function StudentForm({ mode, student }: StudentFormProps) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(student?.name ?? "");
  const [batch, setBatch] = useState(student?.batch ?? "");
  const [technology, setTechnology] = useState(student?.technology ?? "");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const values = { name: name.trim(), batch: batch.trim(), technology: technology.trim() };
    const errors = validate(values);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload = {
      name: values.name,
      batch: values.batch === "" ? null : values.batch,
      technology: values.technology === "" ? null : values.technology,
    };

    setBusy(true);
    try {
      if (mode === "create") {
        const created = await studentsApi.create(payload);
        toast.success(`Student “${created.name}” added successfully.`);
        router.push(`/students/${created.id}`);
      } else {
        // Backend rejects empty PATCH bodies — only send changed fields.
        const patch: Record<string, string | null> = {};
        if (student) {
          if (payload.name !== student.name) patch.name = payload.name;
          if ((payload.batch ?? null) !== (student.batch ?? null)) patch.batch = payload.batch;
          if ((payload.technology ?? null) !== (student.technology ?? null)) patch.technology = payload.technology;
        }
        if (Object.keys(patch).length === 0) {
          toast.info("No changes to save.");
          router.push(`/students/${student!.id}`);
          return;
        }
        const updated = await studentsApi.update(student!.id, patch);
        toast.success(`Student “${updated.name}” updated successfully.`);
        router.push(`/students/${updated.id}`);
      }
      router.refresh();
    } catch (error) {
      const apiError = toApiError(error);
      logger.warn("student-form", "Failed to save student", { mode, status: apiError.status, message: apiError.message });
      setFormError(apiError.message);
      setFieldErrors(apiError.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  const cancelHref = student ? `/students/${student.id}` : "/students";
  const field = (hasError: boolean) =>
    cn(inputClass, hasError && "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20");

  return (
    <Card className="p-6 sm:p-8">
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <FormErrorSummary message={formError} fieldErrors={fieldErrors} />

        <div>
          <label htmlFor="student-name" className={labelClass}>
            Student name <span className="text-rose-500" aria-hidden="true">*</span>
          </label>
          <input
            id="student-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Priya Sharma"
            maxLength={100}
            className={field(!!fieldErrors.name)}
            aria-invalid={!!fieldErrors.name}
            disabled={busy}
            autoFocus
          />
          <FieldError message={fieldErrors.name} />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="student-batch" className={labelClass}>
              Batch <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="student-batch"
              type="text"
              value={batch}
              onChange={(e) => setBatch(e.target.value)}
              placeholder="e.g. Mar-2026-A"
              maxLength={50}
              className={field(!!fieldErrors.batch)}
              aria-invalid={!!fieldErrors.batch}
              disabled={busy}
            />
            <FieldError message={fieldErrors.batch} />
            <p className="mt-1 text-xs text-slate-400">BridgeLabz batch identifier this student belongs to.</p>
          </div>
          <div>
            <label htmlFor="student-technology" className={labelClass}>
              Technology <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="student-technology"
              type="text"
              value={technology}
              onChange={(e) => setTechnology(e.target.value)}
              placeholder="e.g. Java Full Stack"
              maxLength={100}
              className={field(!!fieldErrors.technology)}
              aria-invalid={!!fieldErrors.technology}
              disabled={busy}
            />
            <FieldError message={fieldErrors.technology} />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
          <Link href={cancelHref} className={btnSecondary} aria-disabled={busy}>
            Cancel
          </Link>
          <button type="submit" disabled={busy} className={btnPrimary}>
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Saving…
              </>
            ) : (
              <>
                <Save className="h-4 w-4" aria-hidden="true" /> {mode === "create" ? "Add student" : "Save changes"}
              </>
            )}
          </button>
        </div>
      </form>
    </Card>
  );
}
