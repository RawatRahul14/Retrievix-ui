export type ApiErrorKind =
  | 'network'
  | 'timeout'
  | 'not_implemented'
  | 'validation'
  | 'conflict'
  | 'not_found'
  | 'server'
  | 'aborted'
  | 'unknown';

export interface ApiErrorOptions {
  kind: ApiErrorKind;
  status?: number | null;
  endpoint: string;
  method: string;
  detail?: string;
  contractHint?: string;
  cause?: unknown;
}

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly endpoint: string;
  readonly method: string;
  readonly detail?: string;
  readonly contractHint?: string;

  constructor(message: string, options: ApiErrorOptions) {
    super(message, { cause: options.cause });
    this.name = 'ApiError';
    this.kind = options.kind;
    this.status = options.status ?? null;
    this.endpoint = options.endpoint;
    this.method = options.method;
    this.detail = options.detail;
    this.contractHint = options.contractHint;
  }
}

export function isAbortError(error: unknown): boolean {
  return (
    (error instanceof ApiError && error.kind === 'aborted') ||
    (error instanceof DOMException && error.name === 'AbortError') ||
    (error instanceof Error && error.name === 'AbortError')
  );
}

export function extractErrorMessage(payload: unknown): string | undefined {
  if (!payload || typeof payload !== 'object') return undefined;
  const record = payload as Record<string, unknown>;

  if (typeof record.detail === 'string') return record.detail;
  if (record.detail && typeof record.detail === 'object') {
    const detailObj = record.detail as Record<string, unknown>;
    if (typeof detailObj.message === 'string') return detailObj.message;
    if (typeof detailObj.error === 'string') return detailObj.error;
  }
  if (typeof record.message === 'string') return record.message;
  if (typeof record.error === 'string') return record.error;

  return undefined;
}
