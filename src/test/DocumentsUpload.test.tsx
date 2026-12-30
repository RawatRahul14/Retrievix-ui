import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkspaceView } from '../components/workspace/WorkspaceView';
import * as api from '../services/api';

vi.mock('../services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/api')>();
  return {
    ...actual,
    getUserSessions: vi.fn(),
    getSessionMessages: vi.fn(),
    getUserDocuments: vi.fn(),
    uploadUserDocument: vi.fn(),
  };
});

describe('User-scoped document upload and Documents panel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.getUserSessions).mockResolvedValue({
      sessions: [],
      nextCursor: null,
      hasMore: false,
      total: 0,
    });
    vi.mocked(api.getUserDocuments).mockResolvedValue([
      {
        id: 'doc-1',
        userId: 'user-a',
        filename: 'existing.pdf',
        fileType: 'pdf',
        chunkCount: 9,
        status: 'ready',
        createdAt: '2026-12-29T10:00:00Z',
      },
    ]);
  });

  it('lazy-loads user documents when opening the Documents panel and supports PDF upload from composer', async () => {
    vi.mocked(api.uploadUserDocument).mockResolvedValue({
      document: {
        id: 'doc-2',
        userId: 'user-a',
        filename: 'unit-III.pdf',
        fileType: 'pdf',
        chunkCount: 14,
        status: 'ready',
        createdAt: '2026-12-30T05:00:00Z',
      },
    });

    render(
      <WorkspaceView
        userId="user-a"
        initialSessionId={null}
        onSessionUrlSync={vi.fn()}
        onSwitchUser={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(api.getUserSessions).toHaveBeenCalledTimes(1);
    });
    // Documents are NOT fetched until panel is opened or user uploads
    expect(api.getUserDocuments).not.toHaveBeenCalled();

    // Upload a PDF via the composer file input
    const fileInput = screen.getByLabelText('Upload PDF document');
    const pdfFile = new File(['%PDF-1.4 sample'], 'unit-III.pdf', {
      type: 'application/pdf',
    });
    fireEvent.change(fileInput, { target: { files: [pdfFile] } });

    await waitFor(() => {
      expect(api.uploadUserDocument).toHaveBeenCalledWith(
        'user-a',
        pdfFile,
        expect.any(AbortSignal),
      );
    });

    expect(await screen.findByText('unit-III.pdf')).toBeInTheDocument();
    expect(screen.getByText('(14 chunks)')).toBeInTheDocument();

    // Open Documents panel -> shows uploaded file and fetches user-a documents on refresh
    fireEvent.click(screen.getByRole('button', { name: /documents/i }));

    expect(
      await screen.findByRole('button', { name: /choose pdf/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('unit-III.pdf').length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByLabelText('Refresh documents'));
    await waitFor(() => {
      expect(api.getUserDocuments).toHaveBeenCalledWith(
        'user-a',
        expect.any(AbortSignal),
      );
    });
    expect(await screen.findByText('existing.pdf')).toBeInTheDocument();
  });

  it('rejects non-PDF files on the client without hitting the backend', async () => {
    render(
      <WorkspaceView
        userId="user-a"
        initialSessionId={null}
        onSessionUrlSync={vi.fn()}
        onSwitchUser={vi.fn()}
      />,
    );

    const fileInput = screen.getByLabelText('Upload PDF document');
    const badFile = new File(['plain text'], 'notes.txt', {
      type: 'text/plain',
    });
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    expect(
      await screen.findByText(/currently supports PDF \(\.pdf\) documents/i),
    ).toBeInTheDocument();
    expect(api.uploadUserDocument).not.toHaveBeenCalled();
  });
});
