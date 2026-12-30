import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { env } from '../config/env';
import {
  createSession,
  getSessionMessages,
  getUserDocuments,
  getUserSessions,
  isAbortError,
  sendMessage,
  uploadUserDocument,
} from '../services/api';
import type {
  ChatMessage,
  DocumentSummary,
  SessionSummary,
} from '../types/domain';
import { validateDocumentFile } from '../utils/validation';

function makeCacheKey(userId: string, sessionId: string): string {
  return `${userId}::${sessionId}`;
}

function deriveSessionTitle(prompt: string): string {
  const cleaned = prompt.trim().replace(/\s+/g, ' ');
  if (cleaned.length <= 56) return cleaned;
  return `${cleaned.slice(0, 53)}...`;
}

export interface UseUserWorkspaceResult {
  sessions: SessionSummary[];
  loadingSessions: boolean;
  loadingMoreSessions: boolean;
  hasMoreSessions: boolean;
  sessionsError: unknown;

  activeSessionId: string | null;
  activeSession: SessionSummary | null;

  messages: ChatMessage[];
  loadingMessages: boolean;
  messagesError: unknown;

  isSending: boolean;
  sendError: unknown;

  documents: DocumentSummary[];
  documentsLoaded: boolean;
  loadingDocuments: boolean;
  documentsError: unknown;
  isUploadingDocument: boolean;
  uploadingFilename: string | null;
  uploadError: unknown;
  lastUploadedDocument: DocumentSummary | null;

  refreshSessions: () => Promise<void>;
  loadMoreSessions: () => Promise<void>;
  selectSession: (sessionId: string) => Promise<void>;
  startNewChat: () => void;
  sendPrompt: (content: string) => Promise<boolean>;
  retryLoadMessages: () => Promise<void>;
  clearSendError: () => void;
  loadDocuments: (forceRefresh?: boolean) => Promise<void>;
  uploadDocument: (file: File) => Promise<DocumentSummary | null>;
  clearUploadStatus: () => void;
}

export function useUserWorkspace(
  userId: string,
  initialSessionId: string | null = null,
  onActiveSessionChange?: (sessionId: string | null) => void,
): UseUserWorkspaceResult {
  const [trackedUserId, setTrackedUserId] = useState(userId);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [loadingMoreSessions, setLoadingMoreSessions] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMoreSessions, setHasMoreSessions] = useState(false);
  const [sessionsError, setSessionsError] = useState<unknown>(null);

  const [activeSessionId, setActiveSessionId] = useState<string | null>(
    initialSessionId,
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(
    Boolean(initialSessionId),
  );
  const [messagesError, setMessagesError] = useState<unknown>(null);

  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<unknown>(null);

  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [documentsLoaded, setDocumentsLoaded] = useState(false);
  const [loadingDocuments, setLoadingDocuments] = useState(false);
  const [documentsError, setDocumentsError] = useState<unknown>(null);
  const [isUploadingDocument, setIsUploadingDocument] = useState(false);
  const [uploadingFilename, setUploadingFilename] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<unknown>(null);
  const [lastUploadedDocument, setLastUploadedDocument] =
    useState<DocumentSummary | null>(null);

  // Per-user, per-session cache to avoid redundant message fetches
  const messageCacheRef = useRef<Map<string, ChatMessage[]>>(new Map());
  const sessionsAbortRef = useRef<AbortController | null>(null);
  const messagesAbortRef = useRef<AbortController | null>(null);
  const sendAbortRef = useRef<AbortController | null>(null);
  const documentsAbortRef = useRef<AbortController | null>(null);
  const uploadAbortRef = useRef<AbortController | null>(null);
  const mountedUserRef = useRef(userId);

  // Strict user isolation reset when userId prop changes without remount
  if (trackedUserId !== userId) {
    setTrackedUserId(userId);
    setSessions([]);
    setLoadingSessions(true);
    setNextCursor(null);
    setHasMoreSessions(false);
    setSessionsError(null);
    setActiveSessionId(initialSessionId);
    setMessages([]);
    setLoadingMessages(Boolean(initialSessionId));
    setMessagesError(null);
    setIsSending(false);
    setSendError(null);
    setDocuments([]);
    setDocumentsLoaded(false);
    setLoadingDocuments(false);
    setDocumentsError(null);
    setIsUploadingDocument(false);
    setUploadingFilename(null);
    setUploadError(null);
    setLastUploadedDocument(null);
  }

  const updateActiveSession = useCallback(
    (nextSessionId: string | null) => {
      setActiveSessionId(nextSessionId);
      onActiveSessionChange?.(nextSessionId);
    },
    [onActiveSessionChange],
  );

  // Fetch ONLY session metadata when entering a user's workspace
  const fetchInitialSessions = useCallback(async () => {
    sessionsAbortRef.current?.abort();
    const controller = new AbortController();
    sessionsAbortRef.current = controller;

    setLoadingSessions(true);
    setSessionsError(null);

    try {
      const page = await getUserSessions(
        userId,
        { limit: env.sessionsPageSize },
        controller.signal,
      );
      if (controller.signal.aborted || mountedUserRef.current !== userId) {
        return;
      }
      setSessions(page.sessions);
      setNextCursor(page.nextCursor);
      setHasMoreSessions(page.hasMore);
    } catch (error) {
      if (!isAbortError(error) && mountedUserRef.current === userId) {
        setSessionsError(error);
      }
    } finally {
      if (!controller.signal.aborted && mountedUserRef.current === userId) {
        setLoadingSessions(false);
      }
    }
  }, [userId]);

  const loadMoreSessions = useCallback(async () => {
    if (!hasMoreSessions || loadingMoreSessions || !nextCursor) return;

    setLoadingMoreSessions(true);
    try {
      const page = await getUserSessions(userId, {
        cursor: nextCursor,
        limit: env.sessionsPageSize,
      });
      if (mountedUserRef.current !== userId) return;

      setSessions((prev) => {
        const existingIds = new Set(prev.map((s) => s.sessionId));
        const uniqueNew = page.sessions.filter(
          (s) => !existingIds.has(s.sessionId),
        );
        return [...prev, ...uniqueNew];
      });
      setNextCursor(page.nextCursor);
      setHasMoreSessions(page.hasMore);
    } catch (error) {
      if (!isAbortError(error) && mountedUserRef.current === userId) {
        setSessionsError(error);
      }
    } finally {
      if (mountedUserRef.current === userId) {
        setLoadingMoreSessions(false);
      }
    }
  }, [hasMoreSessions, loadingMoreSessions, nextCursor, userId]);

  // Lazy-load messages for a specific session on selection
  const loadSessionMessages = useCallback(
    async (sessionId: string, forceRefresh = false) => {
      const key = makeCacheKey(userId, sessionId);
      if (!forceRefresh) {
        const cached = messageCacheRef.current.get(key);
        if (cached) {
          setMessages(cached);
          setMessagesError(null);
          setLoadingMessages(false);
          return;
        }
      }

      messagesAbortRef.current?.abort();
      const controller = new AbortController();
      messagesAbortRef.current = controller;

      setMessages([]);
      setMessagesError(null);
      setLoadingMessages(true);

      try {
        const loaded = await getSessionMessages(
          userId,
          sessionId,
          controller.signal,
        );
        if (controller.signal.aborted || mountedUserRef.current !== userId) {
          return;
        }
        messageCacheRef.current.set(key, loaded);
        setMessages(loaded);
      } catch (error) {
        if (!isAbortError(error) && mountedUserRef.current === userId) {
          setMessagesError(error);
        }
      } finally {
        if (!controller.signal.aborted && mountedUserRef.current === userId) {
          setLoadingMessages(false);
        }
      }
    },
    [userId],
  );

  // Fetch initial session metadata when userId changes
  useEffect(() => {
    mountedUserRef.current = userId;
    sessionsAbortRef.current?.abort();
    messagesAbortRef.current?.abort();
    sendAbortRef.current?.abort();
    documentsAbortRef.current?.abort();
    uploadAbortRef.current?.abort();

    const sessionsController = new AbortController();
    sessionsAbortRef.current = sessionsController;

    void getUserSessions(
      userId,
      { limit: env.sessionsPageSize },
      sessionsController.signal,
    )
      .then((page) => {
        if (sessionsController.signal.aborted || mountedUserRef.current !== userId) {
          return;
        }
        setSessions(page.sessions);
        setNextCursor(page.nextCursor);
        setHasMoreSessions(page.hasMore);
        setSessionsError(null);
        setLoadingSessions(false);
      })
      .catch((error: unknown) => {
        if (!isAbortError(error) && !sessionsController.signal.aborted) {
          setSessionsError(error);
          setLoadingSessions(false);
        }
      });

    if (initialSessionId) {
      const messagesController = new AbortController();
      messagesAbortRef.current = messagesController;
      const cacheKey = makeCacheKey(userId, initialSessionId);
      const cached = messageCacheRef.current.get(cacheKey);
      if (cached) {
        queueMicrotask(() => {
          if (!messagesController.signal.aborted) {
            setMessages(cached);
            setMessagesError(null);
            setLoadingMessages(false);
          }
        });
      } else {
        void getSessionMessages(
          userId,
          initialSessionId,
          messagesController.signal,
        )
          .then((loaded) => {
            if (messagesController.signal.aborted || mountedUserRef.current !== userId) {
              return;
            }
            messageCacheRef.current.set(cacheKey, loaded);
            setMessages(loaded);
            setMessagesError(null);
            setLoadingMessages(false);
          })
          .catch((error: unknown) => {
            if (!isAbortError(error) && !messagesController.signal.aborted) {
              setMessagesError(error);
              setLoadingMessages(false);
            }
          });
      }
    }

    return () => {
      sessionsController.abort();
      messagesAbortRef.current?.abort();
      sendAbortRef.current?.abort();
      documentsAbortRef.current?.abort();
      uploadAbortRef.current?.abort();
    };
    // Intentionally scoped to userId transitions
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const selectSession = useCallback(
    async (sessionId: string) => {
      if (isSending) return;
      setSendError(null);
      updateActiveSession(sessionId);
      await loadSessionMessages(sessionId);
    },
    [isSending, loadSessionMessages, updateActiveSession],
  );

  const retryLoadMessages = useCallback(async () => {
    if (!activeSessionId) return;
    await loadSessionMessages(activeSessionId, true);
  }, [activeSessionId, loadSessionMessages]);

  const startNewChat = useCallback(() => {
    if (isSending) return;
    messagesAbortRef.current?.abort();
    setMessages([]);
    setMessagesError(null);
    setSendError(null);
    setLoadingMessages(false);
    updateActiveSession(null);
  }, [isSending, updateActiveSession]);

  const sendPrompt = useCallback(
    async (rawContent: string): Promise<boolean> => {
      const content = rawContent.trim();
      if (!content || isSending) return false;

      sendAbortRef.current?.abort();
      const controller = new AbortController();
      sendAbortRef.current = controller;

      setIsSending(true);
      setSendError(null);

      let targetSessionId = activeSessionId;
      const nowIso = new Date().toISOString();
      const optimisticUserId = `local-user-${Date.now()}`;
      const streamingAssistantId = `local-assistant-${Date.now()}`;

      try {
        // Initialize session on backend when starting from a blank New Chat
        if (!targetSessionId) {
          const created = await createSession(
            userId,
            deriveSessionTitle(content),
            controller.signal,
          );
          if (controller.signal.aborted || mountedUserRef.current !== userId) {
            return false;
          }
          targetSessionId = created.sessionId;
          setSessions((prev) => [
            created,
            ...prev.filter((s) => s.sessionId !== created.sessionId),
          ]);
          updateActiveSession(targetSessionId);
        }

        const optimisticUserMsg: ChatMessage = {
          id: optimisticUserId,
          sessionId: targetSessionId,
          role: 'user',
          content,
          createdAt: nowIso,
          status: 'sent',
        };

        const streamingPlaceholder: ChatMessage = {
          id: streamingAssistantId,
          sessionId: targetSessionId,
          role: 'assistant',
          content: '',
          createdAt: nowIso,
          status: 'streaming',
        };

        setMessages((prev) => [...prev, optimisticUserMsg, streamingPlaceholder]);

        const result = await sendMessage({
          userId,
          sessionId: targetSessionId,
          content,
          signal: controller.signal,
          onToken: (partial) => {
            if (mountedUserRef.current !== userId) return;
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === streamingAssistantId
                  ? { ...msg, content: partial, status: 'streaming' }
                  : msg,
              ),
            );
          },
        });

        if (controller.signal.aborted || mountedUserRef.current !== userId) {
          return false;
        }

        const finalUserMsg = result.userMessage ?? optimisticUserMsg;
        const finalAssistantMsg: ChatMessage = {
          ...result.assistantMessage,
          status: 'sent',
        };

        setMessages((prev) => {
          const updated = prev.map((msg) => {
            if (msg.id === optimisticUserId) return finalUserMsg;
            if (msg.id === streamingAssistantId) return finalAssistantMsg;
            return msg;
          });
          messageCacheRef.current.set(
            makeCacheKey(userId, targetSessionId!),
            updated,
          );
          return updated;
        });

        // Update session metadata in sidebar
        setSessions((prev) =>
          prev.map((s) => {
            if (s.sessionId !== targetSessionId) return s;
            return {
              ...s,
              ...result.session,
              updatedAt: result.session?.updatedAt ?? new Date().toISOString(),
              messageCount:
                result.session?.messageCount ??
                (typeof s.messageCount === 'number' ? s.messageCount + 2 : null),
            };
          }),
        );

        return true;
      } catch (error) {
        if (isAbortError(error) || mountedUserRef.current !== userId) {
          return false;
        }
        setSendError(error);
        // Clean up uncommitted optimistic messages so the preserved draft can be retried cleanly
        setMessages((prev) =>
          prev.filter(
            (msg) =>
              msg.id !== optimisticUserId &&
              !(msg.id === streamingAssistantId && msg.content.length === 0),
          ),
        );
        return false;
      } finally {
        if (mountedUserRef.current === userId) {
          setIsSending(false);
        }
      }
    },
    [activeSessionId, isSending, updateActiveSession, userId],
  );

  const loadDocuments = useCallback(
    async (forceRefresh = false) => {
      if (loadingDocuments) return;
      if (documentsLoaded && !forceRefresh && documentsError === null) return;

      documentsAbortRef.current?.abort();
      const controller = new AbortController();
      documentsAbortRef.current = controller;

      setLoadingDocuments(true);
      setDocumentsError(null);

      try {
        const list = await getUserDocuments(userId, controller.signal);
        if (controller.signal.aborted || mountedUserRef.current !== userId) {
          return;
        }
        setDocuments(list);
        setDocumentsLoaded(true);
      } catch (error) {
        if (!isAbortError(error) && mountedUserRef.current === userId) {
          setDocumentsError(error);
        }
      } finally {
        if (!controller.signal.aborted && mountedUserRef.current === userId) {
          setLoadingDocuments(false);
        }
      }
    },
    [documentsError, documentsLoaded, loadingDocuments, userId],
  );

  const uploadDocument = useCallback(
    async (file: File): Promise<DocumentSummary | null> => {
      if (isUploadingDocument) return null;

      const validation = validateDocumentFile(file);
      if (!validation.valid) {
        setUploadError(new Error(validation.error ?? 'Invalid document file.'));
        setLastUploadedDocument(null);
        return null;
      }

      uploadAbortRef.current?.abort();
      const controller = new AbortController();
      uploadAbortRef.current = controller;

      setIsUploadingDocument(true);
      setUploadingFilename(file.name);
      setUploadError(null);
      setLastUploadedDocument(null);

      try {
        const result = await uploadUserDocument(userId, file, controller.signal);
        if (controller.signal.aborted || mountedUserRef.current !== userId) {
          return null;
        }
        setDocuments((prev) => [
          result.document,
          ...prev.filter((doc) => doc.id !== result.document.id),
        ]);
        setDocumentsLoaded(true);
        setLastUploadedDocument(result.document);
        return result.document;
      } catch (error) {
        if (!isAbortError(error) && mountedUserRef.current === userId) {
          setUploadError(error);
        }
        return null;
      } finally {
        if (!controller.signal.aborted && mountedUserRef.current === userId) {
          setIsUploadingDocument(false);
          setUploadingFilename(null);
        }
      }
    },
    [isUploadingDocument, userId],
  );

  const clearUploadStatus = useCallback(() => {
    setUploadError(null);
    setLastUploadedDocument(null);
  }, []);

  const activeSession = useMemo(
    () => sessions.find((s) => s.sessionId === activeSessionId) ?? null,
    [sessions, activeSessionId],
  );

  return {
    sessions,
    loadingSessions,
    loadingMoreSessions,
    hasMoreSessions,
    sessionsError,
    activeSessionId,
    activeSession,
    messages,
    loadingMessages,
    messagesError,
    isSending,
    sendError,
    documents,
    documentsLoaded,
    loadingDocuments,
    documentsError,
    isUploadingDocument,
    uploadingFilename,
    uploadError,
    lastUploadedDocument,
    refreshSessions: fetchInitialSessions,
    loadMoreSessions,
    selectSession,
    startNewChat,
    sendPrompt,
    retryLoadMessages,
    clearSendError: () => setSendError(null),
    loadDocuments,
    uploadDocument,
    clearUploadStatus,
  };
}
