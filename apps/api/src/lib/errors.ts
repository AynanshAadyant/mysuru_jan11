import type { ApiErrorResponse, ErrorCode } from '@mysuru/shared';
import type { ZodError } from 'zod';

/**
 * Typed application error mapped to the canonical API error envelope.
 */
export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly status: number;
  public readonly fieldErrors?: Record<string, string>;

  /**
   * Creates a structured application error.
   *
   * @param code Standard error code from `docs/error_codes.md`
   * @param status HTTP status code
   * @param message Human-readable error summary
   * @param fieldErrors Optional map of invalid field names to messages
   */
  constructor(
    code: ErrorCode,
    status: number,
    message: string,
    fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }

  /**
   * Serializes the error into the canonical JSON response body.
   *
   * @returns Standard `ApiErrorResponse` object
   */
  public toJSON(): ApiErrorResponse {
    return {
      error: {
        code: this.code,
        message: this.message,
        ...(this.fieldErrors ? { fieldErrors: this.fieldErrors } : {}),
      },
    };
  }
}

/**
 * Converts a Zod validation error into a `400 VALIDATION_ERROR` `AppError` with `fieldErrors`.
 *
 * @param zodError ZodError produced by `.safeParse()`
 * @returns Formatted `AppError` instance
 */
export function fromZodError(zodError: ZodError): AppError {
  const fieldErrors: Record<string, string> = {};
  for (const issue of zodError.issues) {
    const path = issue.path.join('.') || 'body';
    if (!fieldErrors[path]) {
      fieldErrors[path] = issue.message;
    }
  }
  return new AppError('VALIDATION_ERROR', 400, 'Invalid request payload.', fieldErrors);
}
