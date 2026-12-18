"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { AppError } from "./app-error";
import { logger } from "@/lib/logger";

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Label used in logs, e.g. "students-list". */
  scope?: string;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * Client-side last-resort boundary for the protected app shell.
 * Next.js `error.tsx` files catch server/route errors; this class boundary
 * catches render errors in client subtrees so a broken widget never blanks
 * the whole internal tool.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error(this.props.scope ?? "error-boundary", "UI error boundary caught an error", {
      message: error.message,
      componentStack: info.componentStack ?? undefined,
    });
  }

  private handleRetry = () => {
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) {
      return <AppError onRetry={this.handleRetry} />;
    }
    return this.props.children;
  }
}
