"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, CheckCircle2 } from "lucide-react";
import { studentsApi } from "@/lib/client-api";
import { toApiError } from "@/lib/api-errors";
import { logger } from "@/lib/logger";
import { Alert, btnSecondary } from "./ui";
import { ConfirmDialog } from "./confirm-dialog";
import { useToast } from "./toast";
import { cn } from "@/lib/cn";
import type { Student } from "@/lib/types";

/** Activate / deactivate a student (PATCH /students/{id}/status) with confirmation. */
export function StudentStatusToggle({ student, variant = "button" }: { student: Student; variant?: "button" | "menu" }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const nextActive = !student.is_active;

  async function handleConfirm() {
    setBusy(true);
    setFormError(null);
    try {
      const updated = await studentsApi.setStatus(student.id, nextActive);
      toast.success(
        nextActive
          ? `“${updated.name}” is now active.`
          : `“${updated.name}” has been deactivated. Their review history is kept.`,
      );
      setOpen(false);
      router.refresh();
    } catch (error) {
      const apiError = toApiError(error);
      logger.warn("student-status-toggle", "Status update failed", { id: student.id, status: apiError.status, message: apiError.message });
      setFormError(apiError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setFormError(null);
          setOpen(true);
        }}
        className={cn(
          variant === "button"
            ? cn(btnSecondary, student.is_active ? "text-rose-700 hover:bg-rose-50 hover:text-rose-800" : "text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800")
            : "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-100",
        )}
      >
        {student.is_active ? (
          <>
            <Ban className="h-4 w-4" aria-hidden="true" /> Deactivate student
          </>
        ) : (
          <>
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Reactivate student
          </>
        )}
      </button>

      <ConfirmDialog
        open={open}
        title={student.is_active ? "Deactivate this student?" : "Reactivate this student?"}
        tone={student.is_active ? "danger" : "primary"}
        confirmLabel={busy ? "Updating…" : student.is_active ? "Deactivate" : "Reactivate"}
        busy={busy}
        onCancel={() => setOpen(false)}
        onConfirm={handleConfirm}
        description={
          <div className="space-y-3">
            <p>
              {student.is_active ? (
                <>
                  <span className="font-semibold text-slate-800">{student.name}</span> will be marked inactive.
                  Their existing reviews are preserved and remain visible, but they should be treated as having
                  left the batch.
                </>
              ) : (
                <>
                  <span className="font-semibold text-slate-800">{student.name}</span> will be marked active again
                  and will appear as an active student in lists and reports.
                </>
              )}
            </p>
            {formError ? (
              <Alert kind="error" title="Could not update status">
                {formError}
              </Alert>
            ) : null}
          </div>
        }
      />
    </>
  );
}
