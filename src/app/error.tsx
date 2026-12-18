"use client";

import { useEffect } from "react";
import { AppError } from "@/components/app-error";
import { logger } from "@/lib/logger";

export default function RootErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    logger.error("route-error-boundary", "Route error boundary caught an error", {
      message: error.message,
      digest: error.digest,
    });
  }, [error]);

  return <AppError digest={error.digest} onRetry={reset} />;
}
