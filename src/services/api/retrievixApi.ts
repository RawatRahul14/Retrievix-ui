import { env } from '../../config/env';
import type {
  ChatMessage,
  DocumentSummary,
  PaginatedSessions,
  SendMessageResult,
  SessionSummary,
  SystemHealth,
  UploadDocumentResult,
  UserSummary,
} from '../../types/domain';
import {
  normalizeDocumentsResponse,
  normalizeMessage,
  normalizeMessagesResponse,
  normalizePaginatedSessions,
  normalizeSendMessageResponse,
  normalizeSession,
  normalizeUploadDocumentResponse,
  normalizeUser,
  normalizeUsersResponse,
} from './adapters';
import { apiFetchRaw, apiRequest } from './client';
import { API_ENDPOINTS } from './endpoints';

export interface GetUserSessionsParams {
  cursor?: string | null;
  limit?: number;
}

export interface SendMessageParams {
  userId: string;
  sessionId: string;
  content: string;
  onToken?: (partialText: string) => void;
  signal?: AbortSignal;
}

/**
 * Checks the existing Retrievix FastAPI health & readiness endpoints:
 * - GET /health
 * - GET /ready
 */
export async function checkSystemHealth(signal?: AbortSignal): Promise<SystemHealth> {
  const checkedAt = new Date().toISOString();

  try {
    const health = await apiRequest<{ status?: string; application?: string }>(
      API_ENDPOINTS.health,
      {
        method: 'GET',
        signal,
        timeoutMs: 5000,
        treat404AsNotImplemented: false,
      },
    );

    let databaseReady: boolean | null = null;
    try {
      const ready = await apiRequest<{ status?: string; database?: string }>(
        API_ENDPOINTS.ready,
        {
          method: 'GET',
          signal,
          timeoutMs: 5000,
          treat404AsNotImplemented: false,
        },
      );
      databaseReady = ready?.status === 'ready' || ready?.database === 'connected';
    } catch {
      databaseReady = false;
    }

    return {
      apiHealthy: health?.status === 'healthy',
      application: health?.application ?? 'Retrievix',
      databaseReady,
      checkedAt,
    };
  } catch (error) {
    return {
      apiHealthy: false,
      application: null,
      databaseReady: null,
      checkedAt,
      error: error instanceof Error ? error.message : 'Backend unreachable',
    };
  }
}

/**
 * Get Users — retrieves existing user summaries from MongoDB via backend API.
 * Does not retrieve user conversations.
 */
export async function getUsers(signal?: AbortSignal): Promise<UserSummary[]> {
  const raw = await apiRequest<unknown>(API_ENDPOINTS.users, {
    method: 'GET',
    signal,
    contractHint:
      'Expected GET /api/v1/users -> [{ user_id, created_at?, session_count? }] or { users: [...] }',
  });
  return normalizeUsersResponse(raw);
}

/**
 * Create User — registers a new user_id in MongoDB via backend API.
 */
export async function createUser(
  nickname: string,
  signal?: AbortSignal,
): Promise<UserSummary> {
  const raw = await apiRequest<unknown>(API_ENDPOINTS.users, {
    method: 'POST',
    body: { nickname: nickname.trim() },
    signal,
    contractHint:
      'Expected POST /api/v1/users with { nickname } -> 201 { user_id, nickname, created_at?, session_count? }',
  });
  return normalizeUser(raw);
}

/**
 * Get User Sessions — retrieves paginated session metadata ONLY for a single user.
 * Never fetches full message histories.
 */
export async function getUserSessions(
  userId: string,
  params: GetUserSessionsParams = {},
  signal?: AbortSignal,
): Promise<PaginatedSessions> {
  const raw = await apiRequest<unknown>(API_ENDPOINTS.userSessions(userId), {
    method: 'GET',
    query: {
      cursor: params.cursor ?? undefined,
      limit: params.limit ?? env.sessionsPageSize,
    },
    signal,
    contractHint:
      'Expected GET /api/v1/users/{userId}/sessions?cursor=&limit= -> { sessions: SessionSummary[], next_cursor?, has_more? }',
  });
  return normalizePaginatedSessions(raw, userId);
}

/**
 * Create Session — initializes a new conversation session for the given user.
 */
export async function createSession(
  userId: string,
  title?: string,
  signal?: AbortSignal,
): Promise<SessionSummary> {
  const raw = await apiRequest<unknown>(API_ENDPOINTS.userSessions(userId), {
    method: 'POST',
    body: title ? { title } : {},
    signal,
    contractHint:
      'Expected POST /api/v1/users/{userId}/sessions -> 201 { session_id, user_id, title?, created_at? }',
  });
  return normalizeSession(raw, userId);
}

/**
 * Get Session Details — retrieves metadata for one specific session.
 */
export async function getSessionDetails(
  userId: string,
  sessionId: string,
  signal?: AbortSignal,
): Promise<SessionSummary> {
  const raw = await apiRequest<unknown>(
    API_ENDPOINTS.sessionDetails(userId, sessionId),
    {
      method: 'GET',
      signal,
      contractHint:
        'Expected GET /api/v1/users/{userId}/sessions/{sessionId} -> { session_id, user_id, title, active_context_id?, context_ids? }',
    },
  );
  return normalizeSession(raw, userId);
}

/**
 * Get Session Messages — lazy-loads messages for a single selected session.
 */
export async function getSessionMessages(
  userId: string,
  sessionId: string,
  signal?: AbortSignal,
): Promise<ChatMessage[]> {
  const raw = await apiRequest<unknown>(
    API_ENDPOINTS.sessionMessages(userId, sessionId),
    {
      method: 'GET',
      signal,
      contractHint:
        'Expected GET /api/v1/users/{userId}/sessions/{sessionId}/messages -> { messages: [...] } or [...]',
    },
  );
  return normalizeMessagesResponse(raw, sessionId);
}

/**
 * Send Message — sends a user prompt to the Retrievix agent for a scoped user & session.
 * Supports both standard JSON responses and Server-Sent Events (text/event-stream).
 */
export async function sendMessage({
  userId,
  sessionId,
  content,
  onToken,
  signal,
}: SendMessageParams): Promise<SendMessageResult> {
  const endpoint = API_ENDPOINTS.sendMessage(userId, sessionId);
  const response = await apiFetchRaw(endpoint, {
    method: 'POST',
    body: { content, query: content },
    signal,
    timeoutMs: Math.max(env.apiTimeoutMs, 60000),
    contractHint:
      'Expected POST /api/v1/users/{userId}/sessions/{sessionId}/messages with { content } -> { assistant_message, sources?, citations?, session? } or SSE stream',
  });

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('text/event-stream') && response.body) {
    return readSseMessageStream(response.body, sessionId, onToken);
  }

  const raw = await response.json();
  return normalizeSendMessageResponse(raw, sessionId);
}

async function readSseMessageStream(
  body: ReadableStream<Uint8Array>,
  sessionId: string,
  onToken?: (partialText: string) => void,
): Promise<SendMessageResult> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let accumulatedText = '';
  let finalResult: SendMessageResult | null = null;

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (!data || data === '[DONE]') continue;

        try {
          const parsed = JSON.parse(data) as Record<string, unknown>;
          if (typeof parsed.token === 'string') {
            accumulatedText += parsed.token;
            onToken?.(accumulatedText);
          } else if (typeof parsed.delta === 'string') {
            accumulatedText += parsed.delta;
            onToken?.(accumulatedText);
          } else if (
            parsed.assistant_message ||
            parsed.assistantMessage ||
            parsed.answer ||
            parsed.message
          ) {
            finalResult = normalizeSendMessageResponse(parsed, sessionId);
          }
        } catch {
          accumulatedText += data;
          onToken?.(accumulatedText);
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  if (finalResult) {
    if (!finalResult.assistantMessage.content && accumulatedText) {
      finalResult.assistantMessage.content = accumulatedText;
    }
    return finalResult;
  }

  const assistantMessage = normalizeMessage(
    {
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content: accumulatedText,
      created_at: new Date().toISOString(),
    },
    sessionId,
  );

  return { assistantMessage };
}

/**
 * Get User Documents — retrieves documents scoped to a single user.
 */
export async function getUserDocuments(
  userId: string,
  signal?: AbortSignal,
): Promise<DocumentSummary[]> {
  const raw = await apiRequest<unknown>(API_ENDPOINTS.userDocuments(userId), {
    method: 'GET',
    signal,
    contractHint:
      'Expected GET /api/v1/users/{userId}/documents -> { documents: DocumentSummary[] } or DocumentSummary[]',
  });
  return normalizeDocumentsResponse(raw, userId);
}

/**
 * Upload User Document — uploads a PDF file scoped to a single user for ingestion.
 */
export async function uploadUserDocument(
  userId: string,
  file: File,
  signal?: AbortSignal,
): Promise<UploadDocumentResult> {
  const formData = new FormData();
  formData.append('file', file);

  const raw = await apiRequest<unknown>(API_ENDPOINTS.userDocuments(userId), {
    method: 'POST',
    body: formData,
    signal,
    timeoutMs: Math.max(env.apiTimeoutMs, 120000),
    contractHint:
      'Expected POST /api/v1/users/{userId}/documents (multipart/form-data with field "file") -> 201 { document_id, user_id, filename, file_type, chunk_count?, created_at? }',
  });
  return normalizeUploadDocumentResponse(raw, userId);
}
