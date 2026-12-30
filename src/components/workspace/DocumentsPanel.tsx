import { useRef, useState } from 'react';
import {
  FileText,
  FolderOpen,
  Loader2,
  RefreshCw,
  Upload,
} from 'lucide-react';
import type { DocumentSummary } from '../../types/domain';
import { formatShortDate } from '../../utils/dateGroups';
import { ApiNotice } from '../common/ApiNotice';

interface DocumentsPanelProps {
  userId: string;
  documents: DocumentSummary[];
  loadingDocuments: boolean;
  documentsError: unknown;
  isUploadingDocument: boolean;
  uploadingFilename: string | null;
  uploadError: unknown;
  onRefresh: () => void;
  onUploadDocument: (file: File) => Promise<DocumentSummary | null>;
  onDismissUploadStatus: () => void;
}

function formatFileSize(bytes?: number | null): string | null {
  if (typeof bytes !== 'number' || bytes <= 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentsPanel({
  userId,
  documents,
  loadingDocuments,
  documentsError,
  isUploadingDocument,
  uploadingFilename,
  uploadError,
  onRefresh,
  onUploadDocument,
  onDismissUploadStatus,
}: DocumentsPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = async (file: File | undefined | null) => {
    if (!file || isUploadingDocument) return;
    await onUploadDocument(file);
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Scope & Refresh Bar */}
      <div className="flex items-center justify-between border-b border-white/6 px-4 py-2.5">
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-wider text-[#6b7280]">
            Scoped to Workspace
          </p>
          <p className="truncate font-mono text-[11px] text-[#9ca3af]" title={userId}>
            {userId}
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loadingDocuments}
          aria-label="Refresh documents"
          title="Refresh workspace documents"
          className="rounded-md p-1.5 text-[#6b7280] transition-colors hover:bg-white/[0.06] hover:text-[#edeef0] disabled:opacity-40"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loadingDocuments ? 'animate-spin' : ''}`}
          />
        </button>
      </div>

      {/* Upload Dropzone & List */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          aria-label="Select PDF to upload"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            void handleFile(file);
            event.target.value = '';
          }}
        />

        <div
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setIsDragging(false);
            void handleFile(event.dataTransfer.files?.[0]);
          }}
          className={`rounded-xl border border-dashed p-4 text-center transition-colors ${
            isDragging
              ? 'border-[#d4b483]/70 bg-[#d4b483]/8'
              : 'border-white/12 bg-[#14171d]/60'
          }`}
        >
          <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#111317] text-[#d4b483]">
            {isUploadingDocument ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
          </div>

          <p className="mt-2.5 text-xs font-medium text-[#edeef0]">
            {isUploadingDocument
              ? `Indexing ${uploadingFilename}...`
              : 'Upload PDF Document'}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-[#6b7280]">
            Drop a <span className="font-mono">.pdf</span> file here or browse
            to ingest into this workspace.
          </p>

          <button
            type="button"
            disabled={isUploadingDocument}
            onClick={() => fileInputRef.current?.click()}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-[#edeef0] transition-colors hover:border-[#d4b483]/40 hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5 text-[#d4b483]" />
            {isUploadingDocument ? 'Uploading...' : 'Choose PDF'}
          </button>
        </div>

        {uploadError !== null && (
          <ApiNotice
            compact
            error={uploadError}
            title="Upload failed"
            onDismiss={onDismissUploadStatus}
          />
        )}

        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#6b7280]">
              Indexed Files
            </span>
            {!loadingDocuments && documentsError === null && (
              <span className="font-mono text-[11px] text-[#6b7280]">
                {documents.length}
              </span>
            )}
          </div>

          {loadingDocuments && (
            <div className="space-y-2" aria-label="Loading documents">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-14 animate-pulse rounded-lg bg-white/[0.04]"
                />
              ))}
            </div>
          )}

          {!loadingDocuments && documentsError !== null && (
            <ApiNotice
              compact
              error={documentsError}
              title="Documents unavailable"
              onRetry={onRefresh}
            />
          )}

          {!loadingDocuments &&
            documentsError === null &&
            documents.length === 0 && (
              <div className="rounded-lg border border-dashed border-white/8 px-4 py-7 text-center">
                <FolderOpen className="mx-auto h-4 w-4 text-[#6b7280]" />
                <p className="mt-2 text-xs font-medium text-[#9ca3af]">
                  No documents in this workspace
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#6b7280]">
                  Upload a PDF above to parse, chunk, and index it for retrieval.
                </p>
              </div>
            )}

          {!loadingDocuments &&
            documentsError === null &&
            documents.length > 0 && (
              <ul className="space-y-2">
                {documents.map((doc) => {
                  const sizeLabel = formatFileSize(doc.fileSize);
                  return (
                    <li
                      key={doc.id}
                      className="rounded-lg border border-white/8 bg-[#14171d] p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <FileText className="h-3.5 w-3.5 shrink-0 text-[#d4b483]" />
                          <span
                            className="truncate font-mono text-xs text-[#edeef0]"
                            title={doc.filename}
                          >
                            {doc.filename}
                          </span>
                        </div>
                        <span className="shrink-0 rounded bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#9ca3af]">
                          {doc.fileType || 'pdf'}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-[#6b7280]">
                        {typeof doc.chunkCount === 'number' && (
                          <span>{doc.chunkCount} chunks</span>
                        )}
                        {sizeLabel && <span>{sizeLabel}</span>}
                        {doc.createdAt && (
                          <span>{formatShortDate(doc.createdAt)}</span>
                        )}
                        {doc.status && (
                          <span
                            className={
                              doc.status === 'ready'
                                ? 'text-emerald-400/90'
                                : doc.status === 'failed'
                                  ? 'text-rose-400'
                                  : 'text-[#d4b483]'
                            }
                          >
                            {doc.status}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
        </section>
      </div>
    </div>
  );
}
