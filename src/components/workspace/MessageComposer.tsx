import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  CheckCircle2,
  FileText,
  Loader2,
  Paperclip,
  X,
} from 'lucide-react';
import type { DocumentSummary } from '../../types/domain';
import { ApiNotice } from '../common/ApiNotice';

interface MessageComposerProps {
  disabled: boolean;
  isSending: boolean;
  sendError: unknown;
  onDismissError: () => void;
  onSend: (content: string) => Promise<boolean>;

  isUploadingDocument: boolean;
  uploadingFilename: string | null;
  uploadError: unknown;
  lastUploadedDocument: DocumentSummary | null;
  onUploadDocument: (file: File) => Promise<DocumentSummary | null>;
  onDismissUploadStatus: () => void;
  onOpenDocumentsPanel: () => void;
}

export function MessageComposer({
  disabled,
  isSending,
  sendError,
  onDismissError,
  onSend,
  isUploadingDocument,
  uploadingFilename,
  uploadError,
  lastUploadedDocument,
  onUploadDocument,
  onDismissUploadStatus,
  onOpenDocumentsPanel,
}: MessageComposerProps) {
  const [draft, setDraft] = useState('');
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, 200);
    el.style.height = `${nextHeight}px`;
    el.style.overflowY = el.scrollHeight > 200 ? 'auto' : 'hidden';
  }, [draft]);

  const submit = async () => {
    const trimmed = draft.trim();
    if (!trimmed || isSending || disabled) return;

    const sentText = trimmed;
    setDraft('');
    const ok = await onSend(sentText);
    if (!ok) {
      // Restore draft if sending failed so user never loses their prompt
      setDraft(sentText);
    }
    textareaRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void submit();
    }
  };

  const handleFilePicked = async (file: File | undefined | null) => {
    if (!file || isUploadingDocument) return;
    await onUploadDocument(file);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingFile(false);
    const file = event.dataTransfer.files?.[0];
    void handleFilePicked(file);
  };

  const canSend = draft.trim().length > 0 && !isSending && !disabled;

  return (
    <div className="border-t border-white/6 bg-[#0b0c0e]/95 px-4 py-4 backdrop-blur-xs sm:px-8">
      <div className="mx-auto max-w-3xl space-y-3">
        {sendError !== null && (
          <ApiNotice
            compact
            error={sendError}
            title="Message could not be sent"
            onRetry={() => {
              onDismissError();
              void submit();
            }}
          />
        )}

        {uploadError !== null && (
          <ApiNotice
            compact
            error={uploadError}
            title="Document upload failed"
            onDismiss={onDismissUploadStatus}
          />
        )}

        {(isUploadingDocument || lastUploadedDocument) && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#13161b] px-3.5 py-2 text-xs animate-fade-in"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              {isUploadingDocument ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#d4b483]" />
                  <span className="truncate text-[#edeef0]">
                    Uploading &amp; indexing{' '}
                    <span className="font-mono text-[#d4b483]">
                      {uploadingFilename}
                    </span>
                    ...
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span className="truncate text-[#edeef0]">
                    Indexed{' '}
                    <span className="font-mono">
                      {lastUploadedDocument?.filename}
                    </span>
                    {typeof lastUploadedDocument?.chunkCount === 'number' && (
                      <span className="ml-1.5 text-[#9ca3af]">
                        ({lastUploadedDocument.chunkCount} chunks)
                      </span>
                    )}
                  </span>
                </>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {!isUploadingDocument && lastUploadedDocument && (
                <button
                  type="button"
                  onClick={onOpenDocumentsPanel}
                  className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-[#d4b483] transition-colors hover:bg-[#d4b483]/10"
                >
                  <FileText className="h-3 w-3" />
                  View
                </button>
              )}
              {!isUploadingDocument && (
                <button
                  type="button"
                  onClick={onDismissUploadStatus}
                  aria-label="Dismiss upload notice"
                  className="rounded p-0.5 text-[#6b7280] transition-colors hover:bg-white/[0.06] hover:text-[#edeef0]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          aria-label="Upload PDF document"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            void handleFilePicked(file);
            event.target.value = '';
          }}
        />

        <div
          onDragOver={(event) => {
            event.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={handleDrop}
          className={`relative flex items-end gap-2 rounded-xl border bg-[#111317] p-2.5 transition-colors ${
            isDraggingFile
              ? 'border-[#d4b483]/70 bg-[#15181f]'
              : 'border-white/12 focus-within:border-[#d4b483]/50'
          }`}
        >
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploadingDocument || disabled}
            aria-label="Upload PDF file"
            title="Upload PDF document to this workspace"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-white/[0.06] hover:text-[#d4b483] disabled:cursor-not-allowed disabled:opacity-35"
          >
            {isUploadingDocument ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#d4b483]" />
            ) : (
              <Paperclip className="h-4 w-4" />
            )}
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={draft}
            disabled={isSending || disabled}
            onChange={(e) => {
              setDraft(e.target.value);
              if (sendError) onDismissError();
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ask Retrievix across your knowledge base..."
            aria-label="Message input"
            className="max-h-[200px] min-h-[26px] flex-1 resize-none bg-transparent px-1 py-1 text-sm leading-relaxed text-[#edeef0] placeholder-[#6b7280] outline-none disabled:opacity-60"
          />

          <button
            type="button"
            onClick={() => void submit()}
            disabled={!canSend}
            aria-label="Send message"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#edeef0] text-[#0b0c0e] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-25"
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="flex items-center justify-between px-1 text-[11px] text-[#6b7280]">
          <span>Enter to send · Shift + Enter for new line · Drop PDF to upload</span>
          {isSending && (
            <span className="text-[#d4b483]">Retrievix is thinking...</span>
          )}
        </div>
      </div>
    </div>
  );
}
