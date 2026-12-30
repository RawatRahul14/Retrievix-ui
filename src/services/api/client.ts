import { env } from '../../config/env';
import { ApiError, extractErrorMessage, isAbortError } from './errors';

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined | null>;
  signal?: AbortSignal;
  timeoutMs?: number;
  contractHint?: string;
  treat404AsNotImplemented?: boolean;
}

function buildUrl(
  endpoint: string,
  query?: Record<string, string | number | undefined | null>,
): string {
  const url = new URL(`${env.apiBaseUrl}${endpoint}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

function combineSignals(
  externalSignal: AbortSignal | undefined,
  timeoutMs: number,
): { signal: AbortSignal; didTimeout: () => boolean; cleanup: () => void } {
  const controller = new AbortController();
  let timedOut = false;

  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => {
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      window.clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    },
  };
}

async function parseResponseBody(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    return response.json().catch(() => null);
  }
  const text = await response.text().catch(() => '');
  return text.length > 0 ? { detail: text } : null;
}

export async function apiRequest<T = unknown>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const method = options.method ?? 'GET';
  const url = buildUrl(endpoint, options.query);
  const timeoutMs = options.timeoutMs ?? env.apiTimeoutMs;
  const { signal, didTimeout, cleanup } = combineSignals(options.signal, timeoutMs);

  try {
    const isFormData =
      typeof FormData !== 'undefined' && options.body instanceof FormData;
    const response = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(!isFormData && options.body !== undefined
          ? { 'Content-Type': 'application/json' }
          : {}),
      },
      body:
        options.body === undefined
          ? undefined
          : isFormData
            ? (options.body as FormData)
            : JSON.stringify(options.body),
      signal,
    });

    if (!response.ok) {
      const payload = await parseResponseBody(response);
      const detail = extractErrorMessage(payload);

      throw mapHttpStatusToApiError({
        status: response.status,
        method,
        endpoint,
        detail,
        contractHint: options.contractHint,
        treat404AsNotImplemented: options.treat404AsNotImplemented ?? true,
      });
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (didTimeout()) {
      throw new ApiError(`Request timed out after ${timeoutMs}ms.`, {
        kind: 'timeout',
        endpoint,
        method,
        detail: `Timeout waiting for ${method} ${endpoint}`,
        contractHint: options.contractHint,
        cause: error,
      });
    }
    if (isAbortError(error)) {
      throw new ApiError('Request cancelled.', {
        kind: 'aborted',
        endpoint,
        method,
        cause: error,
      });
    }
    throw new ApiError('Unable to reach the Retrievix backend API.', {
      kind: 'network',
      endpoint,
      method,
      detail: error instanceof Error ? error.message : 'Network failure',
      contractHint: options.contractHint,
      cause: error,
    });
  } finally {
    cleanup();
  }
}

export async function apiFetchRaw(
  endpoint: string,
  options: RequestOptions = {},
): Promise<Response> {
  const method = options.method ?? 'POST';
  const url = buildUrl(endpoint, options.query);
  const timeoutMs = options.timeoutMs ?? env.apiTimeoutMs;
  const { signal, didTimeout, cleanup } = combineSignals(options.signal, timeoutMs);

  try {
    const response = await fetch(url, {
      method,
      headers: {
        Accept: 'text/event-stream, application/json',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal,
    });

    if (!response.ok) {
      const payload = await parseResponseBody(response);
      const detail = extractErrorMessage(payload);

      throw mapHttpStatusToApiError({
        status: response.status,
        method,
        endpoint,
        detail,
        contractHint: options.contractHint,
        treat404AsNotImplemented: options.treat404AsNotImplemented ?? true,
      });
    }

    return response;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (didTimeout()) {
      throw new ApiError(`Request timed out after ${timeoutMs}ms.`, {
        kind: 'timeout',
        endpoint,
        method,
        contractHint: options.contractHint,
        cause: error,
      });
    }
    if (isAbortError(error)) {
      throw new ApiError('Request cancelled.', {
        kind: 'aborted',
        endpoint,
        method,
        cause: error,
      });
    }
    throw new ApiError('Unable to reach the Retrievix backend API.', {
      kind: 'network',
      endpoint,
      method,
      detail: error instanceof Error ? error.message : 'Network failure',
      contractHint: options.contractHint,
      cause: error,
    });
  } finally {
    cleanup();
  }
}

function mapHttpStatusToApiError(params: {
  status: number;
  method: string;
  endpoint: string;
  detail?: string;
  contractHint?: string;
  treat404AsNotImplemented: boolean;
}): ApiError {
  const { status, method, endpoint, detail, contractHint, treat404AsNotImplemented } = params;

  const isGenericFastApiNotFound =
    status === 404 && (!detail || detail.toLowerCase() === 'not found');

  if (
    status === 405 ||
    status === 501 ||
    (status === 404 && treat404AsNotImplemented && isGenericFastApiNotFound)
  ) {
    return new ApiError(
      `Backend endpoint ${method} ${endpoint} is not implemented yet (HTTP ${status}).`,
      {
        kind: 'not_implemented',
        status,
        endpoint,
        method,
        detail: detail ?? 'Endpoint not registered on Retrievix FastAPI server.',
        contractHint,
      },
    );
  }

  if (status === 404) {
    return new ApiError(detail ?? `Resource not found at ${endpoint}.`, {
      kind: 'not_found',
      status,
      endpoint,
      method,
      detail,
      contractHint,
    });
  }

  if (status === 409) {
    return new ApiError(detail ?? 'Resource already exists.', {
      kind: 'conflict',
      status,
      endpoint,
      method,
      detail,
      contractHint,
    });
  }

  if (status === 400 || status === 422) {
    return new ApiError(detail ?? 'Invalid request payload.', {
      kind: 'validation',
      status,
      endpoint,
      method,
      detail,
      contractHint,
    });
  }

  if (status >= 500) {
    return new ApiError(detail ?? `Retrievix backend error (HTTP ${status}).`, {
      kind: 'server',
      status,
      endpoint,
      method,
      detail,
      contractHint,
    });
  }

  return new ApiError(detail ?? `Request failed with HTTP ${status}.`, {
    kind: 'unknown',
    status,
    endpoint,
    method,
    detail,
    contractHint,
  });
}
