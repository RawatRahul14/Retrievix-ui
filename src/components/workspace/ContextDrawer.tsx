import { BookOpen, FileText, Layers, X } from 'lucide-react';
import type { CitationSource, ContextInfo, SessionSummary } from '../../types/domain';

interface ContextDrawerProps {
  isOpen: boolean;
  embedded?: boolean;
  session: SessionSummary | null;
  sources: CitationSource[];
  activeContext: ContextInfo | null;
  onClose: () => void;
}

export function ContextDrawer({
  isOpen,
  embedded = false,
  session,
  sources,
  activeContext,
  onClose,
}: ContextDrawerProps) {
  if (!isOpen) return null;

  const content = (
    <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {(activeContext || session?.activeContextId) && (
          <section className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[#6b7280]">
              <Layers className="h-3.5 w-3.5" />
              Active Context Node
            </div>
            <div className="rounded-lg border border-white/8 bg-[#14171d] p-3">
              {activeContext ? (
                <>
                  <p className="text-xs font-medium text-[#edeef0]">
                    {activeContext.topic}
                  </p>
                  {activeContext.summary && (
                    <p className="mt-1.5 text-xs leading-relaxed text-[#9ca3af]">
                      {activeContext.summary}
                    </p>
                  )}
                  {activeContext.contextId && (
                    <p className="mt-2 font-mono text-[10px] text-[#6b7280] truncate">
                      {activeContext.contextId}
                    </p>
                  )}
                </>
              ) : (
                <p className="font-mono text-xs text-[#9ca3af] truncate">
                  {session?.activeContextId}
                </p>
              )}
            </div>
          </section>
        )}

        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#6b7280]">
              Retrieved Evidence
            </span>
            <span className="font-mono text-[11px] text-[#6b7280]">
              {sources.length}
            </span>
          </div>

          {sources.length === 0 ? (
            <p className="rounded-lg border border-dashed border-white/8 p-4 text-xs leading-relaxed text-[#6b7280]">
              Retrieved document chunks and citations for the selected response
              will appear here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {sources.map((source, idx) => (
                <article
                  key={`${source.id}-${idx}`}
                  className="rounded-lg border border-white/8 bg-[#14171d] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[#d4b483]" />
                      <span className="truncate font-mono text-xs text-[#edeef0]">
                        {source.filename}
                      </span>
                    </div>
                    {typeof source.chunkIndex === 'number' && (
                      <span className="shrink-0 font-mono text-[10px] text-[#6b7280]">
                        #{source.chunkIndex}
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 flex flex-wrap gap-2 font-mono text-[10px] text-[#6b7280]">
                    {source.pageNumbers.length > 0 && (
                      <span>Pages {source.pageNumbers.join(', ')}</span>
                    )}
                    {typeof source.similarity === 'number' && (
                      <span>Sim {(source.similarity * 100).toFixed(1)}%</span>
                    )}
                    {typeof source.rerankerScore === 'number' && (
                      <span>Rerank {source.rerankerScore.toFixed(3)}</span>
                    )}
                  </div>

                  {source.text && (
                    <p className="mt-2.5 text-xs leading-relaxed text-[#b4bac4]">
                      {source.text}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <aside
      aria-label="Contextual Information"
      className="fixed inset-y-0 right-0 z-30 flex w-80 flex-col border-l border-white/8 bg-[#0f1115] shadow-2xl xl:static xl:z-auto xl:shadow-none animate-fade-in"
    >
      <div className="flex items-center justify-between border-b border-white/8 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#d4b483]" />
          <h2 className="text-xs font-medium uppercase tracking-[0.12em] text-[#edeef0]">
            Grounded Context
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close context panel"
          className="rounded-md p-1 text-[#6b7280] transition-colors hover:bg-white/[0.06] hover:text-[#edeef0]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {content}
    </aside>
  );
}
