/**
 * Minimal structured logging for this internal BridgeLabz tool.
 * Never log tokens, passwords, or Authorization headers.
 */
type LogContext = Record<string, unknown>;

function emit(level: "error" | "warn" | "info", scope: string, message: string, context?: LogContext) {
  const entry = { level, scope, message, at: new Date().toISOString(), ...(context ?? {}) };
  if (level === "error") console.error(entry);
  else if (level === "warn") console.warn(entry);
  else console.info(entry);
}

export const logger = {
  error: (scope: string, message: string, context?: LogContext) => emit("error", scope, message, context),
  warn: (scope: string, message: string, context?: LogContext) => emit("warn", scope, message, context),
  info: (scope: string, message: string, context?: LogContext) => emit("info", scope, message, context),
};
