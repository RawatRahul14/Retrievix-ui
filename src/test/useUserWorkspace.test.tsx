import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useUserWorkspace } from '../hooks/useUserWorkspace';
import * as api from '../services/api';

vi.mock('../services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/api')>();
  return {
    ...actual,
    getUserSessions: vi.fn(),
    getSessionMessages: vi.fn(),
    createSession: vi.fn(),
    sendMessage: vi.fn(),
  };
});

describe('useUserWorkspace lazy loading, caching, and data isolation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches ONLY session metadata on workspace open and lazy-loads messages on click with caching', async () => {
    vi.mocked(api.getUserSessions).mockResolvedValue({
      sessions: [
        {
          sessionId: 'sess-1',
          userId: 'user-a',
          title: 'First Session',
          createdAt: '2026-12-15T10:00:00Z',
          updatedAt: '2026-12-15T10:00:00Z',
          messageCount: 2,
          activeContextId: null,
        },
        {
          sessionId: 'sess-25',
          userId: 'user-a',
          title: 'Session 25',
          createdAt: '2026-12-14T10:00:00Z',
          updatedAt: '2026-12-14T10:00:00Z',
          messageCount: 4,
          activeContextId: null,
        },
      ],
      nextCursor: 'cursor-next',
      hasMore: true,
      total: 100,
    });

    vi.mocked(api.getSessionMessages).mockResolvedValue([
      {
        id: 'm1',
        sessionId: 'sess-25',
        role: 'user',
        content: 'Explain contextual memory',
        createdAt: '2026-12-14T10:00:00Z',
      },
      {
        id: 'm2',
        sessionId: 'sess-25',
        role: 'assistant',
        content: 'Contextual memory tracks active ContextNodes.',
        createdAt: '2026-12-14T10:00:05Z',
      },
    ]);

    const { result } = renderHook(() => useUserWorkspace('user-a'));

    await waitFor(() => {
      expect(result.current.loadingSessions).toBe(false);
    });

    // Critical requirement: NO messages fetched when opening workspace
    expect(api.getUserSessions).toHaveBeenCalledTimes(1);
    expect(api.getUserSessions).toHaveBeenCalledWith(
      'user-a',
      { limit: 25 },
      expect.any(AbortSignal),
    );
    expect(api.getSessionMessages).not.toHaveBeenCalled();

    // Select Session 25 -> lazy loads ONLY sess-25
    await act(async () => {
      await result.current.selectSession('sess-25');
    });

    expect(api.getSessionMessages).toHaveBeenCalledTimes(1);
    expect(api.getSessionMessages).toHaveBeenCalledWith(
      'user-a',
      'sess-25',
      expect.any(AbortSignal),
    );
    expect(result.current.messages).toHaveLength(2);

    // Switch away to New Chat and back to sess-25 -> served from cache (no second fetch!)
    act(() => {
      result.current.startNewChat();
    });
    expect(result.current.messages).toHaveLength(0);
    expect(result.current.sessions).toHaveLength(2); // previous sessions preserved

    await act(async () => {
      await result.current.selectSession('sess-25');
    });

    expect(api.getSessionMessages).toHaveBeenCalledTimes(1);
    expect(result.current.messages).toHaveLength(2);
  });

  it('supports pagination via cursor and strict user isolation when switching users', async () => {
    vi.mocked(api.getUserSessions)
      .mockResolvedValueOnce({
        sessions: [
          {
            sessionId: 'a-1',
            userId: 'user-a',
            title: 'User A Session',
            createdAt: '2026-12-15T10:00:00Z',
            updatedAt: '2026-12-15T10:00:00Z',
            messageCount: 1,
            activeContextId: null,
          },
        ],
        nextCursor: 'c2',
        hasMore: true,
        total: 2,
      })
      .mockResolvedValueOnce({
        sessions: [
          {
            sessionId: 'a-2',
            userId: 'user-a',
            title: 'User A Older Session',
            createdAt: '2026-12-10T10:00:00Z',
            updatedAt: '2026-12-10T10:00:00Z',
            messageCount: 1,
            activeContextId: null,
          },
        ],
        nextCursor: null,
        hasMore: false,
        total: 2,
      })
      .mockResolvedValueOnce({
        sessions: [
          {
            sessionId: 'b-1',
            userId: 'user-b',
            title: 'User B Session',
            createdAt: '2026-12-15T11:00:00Z',
            updatedAt: '2026-12-15T11:00:00Z',
            messageCount: 1,
            activeContextId: null,
          },
        ],
        nextCursor: null,
        hasMore: false,
        total: 1,
      });

    const { result, rerender } = renderHook(
      ({ uid }) => useUserWorkspace(uid),
      { initialProps: { uid: 'user-a' } },
    );

    await waitFor(() => expect(result.current.loadingSessions).toBe(false));
    expect(result.current.sessions.map((s) => s.sessionId)).toEqual(['a-1']);

    await act(async () => {
      await result.current.loadMoreSessions();
    });

    expect(result.current.sessions.map((s) => s.sessionId)).toEqual([
      'a-1',
      'a-2',
    ]);
    expect(result.current.hasMoreSessions).toBe(false);

    // Switch to user-b -> user-a sessions must never leak
    rerender({ uid: 'user-b' });
    await waitFor(() => expect(result.current.loadingSessions).toBe(false));

    expect(result.current.sessions.map((s) => s.sessionId)).toEqual(['b-1']);
  });

  it('initializes a backend session on first prompt from New Chat and updates sidebar', async () => {
    vi.mocked(api.getUserSessions).mockResolvedValue({
      sessions: [],
      nextCursor: null,
      hasMore: false,
      total: 0,
    });

    vi.mocked(api.createSession).mockResolvedValue({
      sessionId: 'sess-new',
      userId: 'user-a',
      title: 'What is BM25 reranking?',
      createdAt: '2026-12-15T12:00:00Z',
      updatedAt: '2026-12-15T12:00:00Z',
      messageCount: 0,
      activeContextId: null,
    });

    vi.mocked(api.sendMessage).mockResolvedValue({
      assistantMessage: {
        id: 'assistant-1',
        sessionId: 'sess-new',
        role: 'assistant',
        content: 'BM25 provides lexical scoring before semantic reranking.',
        createdAt: '2026-12-15T12:00:02Z',
        sources: [
          {
            id: 1,
            filename: 'retrieval.md',
            text: 'Hybrid retrieval merges dense vectors and BM25.',
            pageNumbers: [2],
          },
        ],
      },
    });

    const { result } = renderHook(() => useUserWorkspace('user-a'));
    await waitFor(() => expect(result.current.loadingSessions).toBe(false));

    let sent = false;
    await act(async () => {
      sent = await result.current.sendPrompt('What is BM25 reranking?');
    });

    expect(sent).toBe(true);
    expect(api.createSession).toHaveBeenCalledWith(
      'user-a',
      'What is BM25 reranking?',
      expect.any(AbortSignal),
    );
    expect(result.current.activeSessionId).toBe('sess-new');
    expect(result.current.sessions[0].sessionId).toBe('sess-new');
    expect(result.current.messages).toHaveLength(2);
    expect(result.current.messages[1].sources?.[0].filename).toBe('retrieval.md');
  });
});
