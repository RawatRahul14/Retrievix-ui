import type {
  ChatMessage,
  CitationSource,
  ContextInfo,
  DocumentSummary,
  MessageRole,
  PaginatedSessions,
  SendMessageResult,
  SessionSummary,
  UploadDocumentResult,
  UserSummary,
} from '../../types/domain';

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord {
  return value && typeof value === 'object' ? (value as UnknownRecord) : {};
}

function pickString(obj: UnknownRecord, ...keys: string[]): string | null {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === 'string' && value.length > 0) return value;
    if (typeof value === 'number') return String(value);
  }
  return null;
}

function pickNumber(obj: UnknownRecord, ...keys: string[]): number | null {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return null;
}

export function normalizeUser(raw: unknown): UserSummary {
  const obj = asRecord(raw);
  const metadata = asRecord(obj.metadata);

  const userId = pickString(obj, 'user_id', 'userId', 'id') ?? '';
  const createdAt =
    pickString(obj, 'created_at', 'createdAt') ??
    pickString(metadata, 'created_at', 'createdAt') ??
    null;
  const sessionCount =
    pickNumber(obj, 'session_count', 'sessionCount') ??
    pickNumber(metadata, 'session_count', 'sessionCount') ??
    null;

  return {
    userId,
    ...(pickString(obj, 'nickname') ? { nickname: pickString(obj, 'nickname') } : {}),
    createdAt,
    sessionCount,
    metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
  };
}

export function normalizeUsersResponse(raw: unknown): UserSummary[] {
  if (Array.isArray(raw)) {
    return raw.map(normalizeUser).filter((u) => u.userId.length > 0);
  }
  const obj = asRecord(raw);
  const list = obj.users ?? obj.items ?? obj.data;
  if (Array.isArray(list)) {
    return list.map(normalizeUser).filter((u) => u.userId.length > 0);
  }
  return [];
}

export function normalizeSession(raw: unknown, fallbackUserId = ''): SessionSummary {
  const obj = asRecord(raw);
  const metadata = asRecord(obj.metadata);

  const sessionId = pickString(obj, 'session_id', 'sessionId', 'id') ?? '';
  const userId = pickString(obj, 'user_id', 'userId') ?? fallbackUserId;
  const createdAt =
    pickString(obj, 'created_at', 'createdAt') ??
    pickString(metadata, 'created_at', 'createdAt') ??
    null;
  const updatedAt =
    pickString(obj, 'updated_at', 'updatedAt', 'last_activity_at', 'lastActivityAt') ??
    pickString(metadata, 'updated_at', 'updatedAt') ??
    createdAt;
  const title =
    pickString(obj, 'title', 'name', 'topic') ??
    pickString(metadata, 'title', 'topic') ??
    'Untitled Conversation';
  const messageCount =
    pickNumber(obj, 'message_count', 'messageCount') ??
    pickNumber(metadata, 'message_count', 'messageCount') ??
    null;
  const activeContextId = pickString(obj, 'active_context_id', 'activeContextId');
  const rawContextIds = obj.context_ids ?? obj.contextIds;
  const contextIds = Array.isArray(rawContextIds)
    ? rawContextIds.filter((id): id is string => typeof id === 'string')
    : undefined;

  return {
    sessionId,
    userId,
    title,
    createdAt,
    updatedAt,
    messageCount,
    activeContextId,
    contextIds,
    metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
  };
}

export function normalizePaginatedSessions(
  raw: unknown,
  fallbackUserId: string,
): PaginatedSessions {
  if (Array.isArray(raw)) {
    const sessions = raw
      .map((item) => normalizeSession(item, fallbackUserId))
      .filter((s) => s.sessionId.length > 0);
    return {
      sessions,
      nextCursor: null,
      hasMore: false,
      total: sessions.length,
    };
  }

  const obj = asRecord(raw);
  const list = obj.sessions ?? obj.items ?? obj.data ?? [];
  const sessions = Array.isArray(list)
    ? list
        .map((item) => normalizeSession(item, fallbackUserId))
        .filter((s) => s.sessionId.length > 0)
    : [];

  const nextCursor = pickString(obj, 'next_cursor', 'nextCursor');
  const hasMoreRaw = obj.has_more ?? obj.hasMore;
  const hasMore =
    typeof hasMoreRaw === 'boolean' ? hasMoreRaw : nextCursor !== null;
  const total = pickNumber(obj, 'total', 'total_count', 'totalCount');

  return {
    sessions,
    nextCursor,
    hasMore,
    total,
  };
}

export function normalizeCitationSource(raw: unknown, index: number): CitationSource {
  const obj = asRecord(raw);
  const rawPages = obj.page_numbers ?? obj.pageNumbers;
  const pageNumbers = Array.isArray(rawPages)
    ? rawPages.filter((p): p is number => typeof p === 'number' && Number.isFinite(p))
    : [];

  return {
    id: (obj.id as string | number | undefined) ?? `source-${index}`,
    documentId: (obj.document_id ?? obj.documentId) as string | number | undefined,
    filename: pickString(obj, 'filename', 'source', 'document_name', 'title') ?? 'Source Document',
    chunkIndex: pickNumber(obj, 'chunk_index', 'chunkIndex') ?? undefined,
    text: pickString(obj, 'text', 'content', 'excerpt', 'snippet') ?? '',
    pageNumbers,
    similarity: pickNumber(obj, 'similarity', 'score') ?? undefined,
    rerankerScore: pickNumber(obj, 'reranker_score', 'rerankerScore'),
  };
}

function normalizeContextInfo(raw: unknown): ContextInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = asRecord(raw);
  const contextId = pickString(obj, 'context_id', 'contextId', 'id');
  const topic = pickString(obj, 'topic', 'title');
  if (!contextId && !topic) return null;

  return {
    contextId: contextId ?? '',
    topic: topic ?? 'Active Context',
    summary: pickString(obj, 'summary') ?? undefined,
  };
}

function normalizeRole(rawRole: string | null): MessageRole {
  const lower = (rawRole ?? '').toLowerCase();
  if (lower === 'user' || lower === 'human') return 'user';
  if (lower === 'system') return 'system';
  return 'assistant';
}

export function normalizeMessage(raw: unknown, fallbackSessionId: string, index = 0): ChatMessage {
  const obj = asRecord(raw);
  const id = pickString(obj, 'message_id', 'messageId', 'id') ?? `msg-${fallbackSessionId}-${index}`;
  const sessionId = pickString(obj, 'session_id', 'sessionId') ?? fallbackSessionId;
  const role = normalizeRole(pickString(obj, 'role', 'sender', 'type'));
  const content = pickString(obj, 'content', 'answer', 'text', 'message') ?? '';
  const createdAt = pickString(obj, 'created_at', 'createdAt', 'timestamp');

  const rawSources = obj.sources;
  const sources = Array.isArray(rawSources)
    ? rawSources.map((s, idx) => normalizeCitationSource(s, idx))
    : undefined;

  const rawCitations = obj.citations;
  const citations = Array.isArray(rawCitations)
    ? rawCitations.filter((c): c is string => typeof c === 'string')
    : undefined;

  const activeContext = normalizeContextInfo(obj.active_context ?? obj.activeContext);

  return {
    id,
    sessionId,
    role,
    content,
    createdAt,
    sources,
    citations,
    activeContext,
    status: 'sent',
  };
}

export function normalizeMessagesResponse(raw: unknown, sessionId: string): ChatMessage[] {
  if (Array.isArray(raw)) {
    return raw.map((item, idx) => normalizeMessage(item, sessionId, idx));
  }
  const obj = asRecord(raw);
  const list = obj.messages ?? obj.conversation ?? obj.items ?? obj.data;
  if (Array.isArray(list)) {
    return list.map((item, idx) => normalizeMessage(item, sessionId, idx));
  }
  return [];
}

export function normalizeSendMessageResponse(
  raw: unknown,
  fallbackSessionId: string,
): SendMessageResult {
  const obj = asRecord(raw);

  const userMessageRaw = obj.user_message ?? obj.userMessage;
  const userMessage = userMessageRaw
    ? normalizeMessage(userMessageRaw, fallbackSessionId)
    : undefined;

  const assistantRaw = obj.assistant_message ?? obj.assistantMessage ?? obj.message;
  const assistantMessage = assistantRaw
    ? normalizeMessage(assistantRaw, fallbackSessionId)
    : normalizeMessage(
        {
          id: pickString(obj, 'message_id', 'id') ?? `assistant-${Date.now()}`,
          role: 'assistant',
          content: pickString(obj, 'answer', 'response', 'content', 'text') ?? '',
          created_at: pickString(obj, 'created_at', 'createdAt') ?? new Date().toISOString(),
          sources: obj.sources,
          citations: obj.citations,
          active_context: obj.active_context ?? obj.activeContext,
        },
        fallbackSessionId,
      );

  const sessionRaw = obj.session;
  const session = sessionRaw ? normalizeSession(sessionRaw) : undefined;

  return {
    userMessage,
    assistantMessage,
    session,
  };
}

function normalizeDocumentStatus(
  rawStatus: string | null,
): DocumentSummary['status'] {
  const lower = (rawStatus ?? '').toLowerCase();
  if (lower === 'processing' || lower === 'pending' || lower === 'indexing') {
    return 'processing';
  }
  if (lower === 'failed' || lower === 'error') {
    return 'failed';
  }
  if (lower === 'ready' || lower === 'completed' || lower === 'indexed') {
    return 'ready';
  }
  return undefined;
}

export function normalizeDocument(
  raw: unknown,
  fallbackUserId = '',
  index = 0,
): DocumentSummary {
  const obj = asRecord(raw);
  const filename =
    pickString(obj, 'filename', 'name', 'title') ?? 'Untitled Document.pdf';
  const id =
    pickString(obj, 'document_id', 'documentId', 'id') ??
    `doc-${fallbackUserId}-${index}`;
  const userId = pickString(obj, 'user_id', 'userId') ?? fallbackUserId;
  const fileType =
    pickString(obj, 'file_type', 'fileType', 'mime_type') ??
    (filename.split('.').pop()?.toLowerCase() || 'pdf');

  return {
    id,
    userId,
    filename,
    fileType,
    fileSize: pickNumber(obj, 'file_size', 'fileSize', 'size'),
    chunkCount: pickNumber(obj, 'chunk_count', 'chunkCount', 'chunks'),
    status: normalizeDocumentStatus(pickString(obj, 'status')),
    createdAt: pickString(obj, 'created_at', 'createdAt'),
  };
}

export function normalizeDocumentsResponse(
  raw: unknown,
  userId: string,
): DocumentSummary[] {
  if (Array.isArray(raw)) {
    return raw.map((item, idx) => normalizeDocument(item, userId, idx));
  }
  const obj = asRecord(raw);
  const list = obj.documents ?? obj.items ?? obj.data;
  if (Array.isArray(list)) {
    return list.map((item, idx) => normalizeDocument(item, userId, idx));
  }
  return [];
}

export function normalizeUploadDocumentResponse(
  raw: unknown,
  userId: string,
): UploadDocumentResult {
  const obj = asRecord(raw);
  const docPayload = obj.document ?? raw;
  const document = normalizeDocument(docPayload, userId);
  const message = pickString(obj, 'message', 'detail') ?? undefined;
  return { document, message };
}
