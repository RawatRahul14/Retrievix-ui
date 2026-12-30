import { describe, expect, it } from 'vitest';
import {
  normalizeDocumentsResponse,
  normalizeMessagesResponse,
  normalizePaginatedSessions,
  normalizeSendMessageResponse,
  normalizeUploadDocumentResponse,
  normalizeUsersResponse,
} from '../services/api/adapters';

describe('API adapters', () => {
  it('normalizes user summaries from snake_case FastAPI payloads', () => {
    const users = normalizeUsersResponse({
      users: [
        {
          user_id: 'rahul',
          created_at: '2026-12-10T10:00:00Z',
          session_count: 14,
        },
      ],
    });

    expect(users).toEqual([
      {
        userId: 'rahul',
        createdAt: '2026-12-10T10:00:00Z',
        sessionCount: 14,
        metadata: undefined,
      },
    ]);
  });

  it('normalizes paginated session metadata without requiring messages', () => {
    const page = normalizePaginatedSessions(
      {
        sessions: [
          {
            session_id: 'sess-25',
            user_id: 'user-a',
            title: 'Hybrid retrieval notes',
            created_at: '2026-12-14T10:00:00Z',
            updated_at: '2026-12-15T09:00:00Z',
            message_count: 8,
            active_context_id: 'ctx-1',
          },
        ],
        next_cursor: 'cursor-2',
        has_more: true,
      },
      'user-a',
    );

    expect(page.nextCursor).toBe('cursor-2');
    expect(page.hasMore).toBe(true);
    expect(page.sessions[0]).toMatchObject({
      sessionId: 'sess-25',
      userId: 'user-a',
      title: 'Hybrid retrieval notes',
      messageCount: 8,
      activeContextId: 'ctx-1',
    });
  });

  it('normalizes messages and RetrievalResult sources', () => {
    const messages = normalizeMessagesResponse(
      {
        messages: [
          {
            id: 'm1',
            role: 'assistant',
            content: 'Grounded answer',
            sources: [
              {
                id: 7,
                document_id: 3,
                filename: 'rag-paper.pdf',
                chunk_index: 4,
                text: 'Reranking improves precision@5.',
                page_numbers: [12, 13],
                similarity: 0.91,
                reranker_score: 0.98,
              },
            ],
          },
        ],
      },
      'sess-1',
    );

    expect(messages[0].sources?.[0]).toEqual({
      id: 7,
      documentId: 3,
      filename: 'rag-paper.pdf',
      chunkIndex: 4,
      text: 'Reranking improves precision@5.',
      pageNumbers: [12, 13],
      similarity: 0.91,
      rerankerScore: 0.98,
    });
  });

  it('normalizes send-message response payloads', () => {
    const result = normalizeSendMessageResponse(
      {
        answer: 'Synthesized response',
        citations: ['doc-1#chunk-2'],
      },
      'sess-9',
    );

    expect(result.assistantMessage.content).toBe('Synthesized response');
    expect(result.assistantMessage.sessionId).toBe('sess-9');
    expect(result.assistantMessage.citations).toEqual(['doc-1#chunk-2']);
  });

  it('normalizes user-scoped document lists and upload responses', () => {
    const docs = normalizeDocumentsResponse(
      {
        documents: [
          {
            document_id: 42,
            user_id: 'user-a',
            filename: 'unit-III TRANSACTION.pdf',
            file_type: 'pdf',
            chunk_count: 18,
            status: 'ready',
            created_at: '2026-12-30T05:00:00Z',
          },
        ],
      },
      'user-a',
    );

    expect(docs).toEqual([
      {
        id: '42',
        userId: 'user-a',
        filename: 'unit-III TRANSACTION.pdf',
        fileType: 'pdf',
        fileSize: null,
        chunkCount: 18,
        status: 'ready',
        createdAt: '2026-12-30T05:00:00Z',
      },
    ]);

    const uploaded = normalizeUploadDocumentResponse(
      {
        document: {
          id: 'doc-99',
          filename: 'paper.pdf',
          chunk_count: 12,
        },
        message: 'Ingested successfully',
      },
      'user-a',
    );

    expect(uploaded.message).toBe('Ingested successfully');
    expect(uploaded.document).toMatchObject({
      id: 'doc-99',
      userId: 'user-a',
      filename: 'paper.pdf',
      fileType: 'pdf',
      chunkCount: 12,
    });
  });
});
