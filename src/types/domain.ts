export interface SystemHealth {
  apiHealthy: boolean;
  application: string | null;
  databaseReady: boolean | null;
  checkedAt: string;
  error?: string;
}

export interface UserSummary {
  userId: string;
  nickname?: string | null;
  createdAt: string | null;
  sessionCount: number | null;
  metadata?: Record<string, unknown>;
}

export interface SessionSummary {
  sessionId: string;
  userId: string;
  title: string;
  createdAt: string | null;
  updatedAt: string | null;
  messageCount: number | null;
  activeContextId: string | null;
  contextIds?: string[];
  metadata?: Record<string, unknown>;
}

export interface PaginatedSessions {
  sessions: SessionSummary[];
  nextCursor: string | null;
  hasMore: boolean;
  total: number | null;
}

export interface CitationSource {
  id: string | number;
  documentId?: string | number;
  filename: string;
  chunkIndex?: number;
  text: string;
  pageNumbers: number[];
  similarity?: number;
  rerankerScore?: number | null;
}

export interface ContextInfo {
  contextId: string;
  topic: string;
  summary?: string;
}

export type MessageRole = 'user' | 'assistant' | 'system';

export interface ChatMessage {
  id: string;
  sessionId: string;
  role: MessageRole;
  content: string;
  createdAt: string | null;
  sources?: CitationSource[];
  citations?: string[];
  activeContext?: ContextInfo | null;
  status?: 'sent' | 'streaming' | 'error';
}

export interface SendMessageResult {
  userMessage?: ChatMessage;
  assistantMessage: ChatMessage;
  session?: Partial<SessionSummary>;
}

export interface DocumentSummary {
  id: string;
  userId: string;
  filename: string;
  fileType: string;
  fileSize?: number | null;
  chunkCount?: number | null;
  status?: 'ready' | 'processing' | 'failed';
  createdAt: string | null;
}

export interface UploadDocumentResult {
  document: DocumentSummary;
  message?: string;
}
