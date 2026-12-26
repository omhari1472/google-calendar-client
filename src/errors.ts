/**
 * Thrown for every failed call. It is still an `Error`, so existing `catch`
 * blocks keep working, and it adds what Google actually said.
 */
export class GoogleCalendarError extends Error {
  /** HTTP status from Google, when the failure was an API response. */
  readonly status?: number;
  /** Google's own reason, such as `notFound`, `rateLimitExceeded` or `invalid_grant`. */
  readonly reason?: string;
  /** The parsed error body from Google, when there was one. */
  readonly details?: unknown;

  constructor(message: string, options: { status?: number; reason?: string; details?: unknown } = {}) {
    super(message);
    this.name = 'GoogleCalendarError';
    this.status = options.status;
    this.reason = options.reason;
    this.details = options.details;
    Object.setPrototypeOf(this, GoogleCalendarError.prototype);
  }

  /** True when signing in again is the only fix (the refresh token is no longer valid). */
  get needsReauth(): boolean {
    return this.reason === 'invalid_grant' || this.reason === 'missing_refresh_token';
  }
}

/** Adds context to a failure without losing Google's status and reason. */
export function withContext(context: string, error: unknown): GoogleCalendarError {
  const message = `${context}: ${error instanceof Error ? error.message : 'Unknown error'}`;
  if (error instanceof GoogleCalendarError) {
    return new GoogleCalendarError(message, { status: error.status, reason: error.reason, details: error.details });
  }
  return new GoogleCalendarError(message);
}
