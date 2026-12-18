/**
 * Normalises every failure shape the FastAPI backend (and the BFF proxy) can
 * produce into one typed error the UI can render consistently.
 *
 * FastAPI shapes handled:
 *  - { "detail": "Student not found." }
 *  - { "detail": [ { "loc": ["body","name"], "msg": "String should have at least 2 characters", "type": "string_too_short" } ] }  (422)
 *  - plain text / empty body / network failure / timeout (status 0)
 */

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;

  constructor(message: string, status: number, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  /** status 0 = could not reach the backend at all (offline / down / timeout). */
  get isUnavailable(): boolean {
    return this.status === 0 || this.status === 502 || this.status === 503;
  }
}

interface FastApiValidationItem {
  loc?: unknown;
  msg?: unknown;
}

function friendlyValidationMessage(field: string, msg: string): string {
  const f = field || "This field";
  return `${f.charAt(0).toUpperCase()}${f.slice(1)}: ${msg}`;
}

export function parseApiErrorBody(status: number, bodyText: string): ApiError {
  const fallback = defaultMessageForStatus(status);
  if (!bodyText) return new ApiError(fallback, status);

  let parsed: unknown;
  try {
    parsed = JSON.parse(bodyText);
  } catch {
    return new ApiError(fallback, status);
  }

  if (parsed && typeof parsed === "object" && "detail" in parsed) {
    const detail = (parsed as { detail: unknown }).detail;

    if (typeof detail === "string" && detail.trim() !== "") {
      return new ApiError(detail, status);
    }

    if (Array.isArray(detail) && detail.length > 0) {
      const fieldErrors: Record<string, string> = {};
      const messages: string[] = [];
      for (const item of detail as FastApiValidationItem[]) {
        const loc = Array.isArray(item.loc) ? item.loc.filter((p) => p !== "body") : [];
        const field = loc.length > 0 ? String(loc[loc.length - 1]) : "";
        const msg = typeof item.msg === "string" ? item.msg : "Invalid value";
        if (field && !fieldErrors[field]) fieldErrors[field] = msg;
        messages.push(friendlyValidationMessage(field, msg));
      }
      return new ApiError(messages[0] ?? fallback, status, fieldErrors);
    }
  }

  if (parsed && typeof parsed === "object" && "message" in parsed) {
    const m = (parsed as { message: unknown }).message;
    if (typeof m === "string" && m.trim() !== "") return new ApiError(m, status);
  }

  return new ApiError(fallback, status);
}

export function defaultMessageForStatus(status: number): string {
  switch (status) {
    case 0:
      return "Could not reach the BridgeLabz review service. Check that the backend is running, then try again.";
    case 400:
      return "The request could not be completed. Please review the details and try again.";
    case 401:
      return "Your session has expired. Please sign in again.";
    case 403:
      return "You do not have permission to perform this action.";
    case 404:
      return "The requested record was not found.";
    case 409:
      return "This record already exists or was changed by someone else. Refresh and try again.";
    case 422:
      return "Some details are invalid. Please check the highlighted fields.";
    case 500:
      return "Something went wrong on the server. Please try again in a moment.";
    case 502:
    case 503:
      return "The BridgeLabz review service is temporarily unavailable. Please try again shortly.";
    default:
      return "Something went wrong. Please try again.";
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  return new ApiError(defaultMessageForStatus(0), 0);
}
