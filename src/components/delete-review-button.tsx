"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { reviewsApi } from "@/lib/client-api";
import { toApiError } from "@/lib/api-errors";
import { logger } from "@/lib/logger";
import { Alert, btnSecondary } from "./ui";
import { ConfirmDialog } from "./confirm-dialog";
import { useToast } from "./toast";
import { cn } from "@/lib/cn";

/** Permanently deletes your own review (backend enforces owner-only deletes). */
export function DeleteReviewButton({ reviewId, studentId }: { reviewId: number; studentId: number }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleConfirm() {
    setBusy(true);
    setFormError(null);
    try {
      await reviewsApi.remove(reviewId);
      toast.success("Review deleted.");
      setOpen(false);
      router.push(`/students/${studentId}`);
      router.refresh();
    } catch (error) {
      const apiError = toApiError(error);
      logger.warn("delete-review", "Delete failed", { reviewId, status: apiError.status, message: apiError.message });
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
        className={cn(btnSecondary, "text-rose-700 hover:bg-rose-50 hover:text-rose-800")}
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete review
      </button>
      <ConfirmDialog
        open={open}
        title="Delete this review?"
        confirmLabel={busy ? "Deleting…" : "Delete review"}
        busy={busy}
        onCancel={() => setOpen(false)}
        onConfirm={handleConfirm}
        description={
          <div className="space-y-3">
            <p>
              This permanently removes the review and its ratings/comments. This action cannot be undone —
              if you only need minor corrections, edit the review instead.
            </p>
            {formError ? (
              <Alert kind="error" title="Could not delete review">
                {formError}
              </Alert>
            ) : null}
          </div>
        }
      />
    </>
  );
}
