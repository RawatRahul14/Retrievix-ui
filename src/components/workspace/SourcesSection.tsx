import { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, FileText, PanelRightOpen } from 'lucide-react';
import type { CitationSource } from '../../types/domain';

interface SourcesSectionProps {
  sources?: CitationSource[];
  citations?: string[];
  onInspectSources?: (sources: CitationSource[]) => void;
}

export function SourcesSection({
  sources,
  citations,
  onInspectSources,
}: SourcesSectionProps) {
  const [expanded, setExpanded] = useState(false);

  const sourceCount = sources?.length ?? 0;
  const citationCount = citations?.length ?? 0;
  if (sourceCount === 0 && citationCount === 0) return null;

  return (
    <div className="mt-4 border-t border-white/8 pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-md px-2 py-1 text-xs font-medium text-[#9ca3af] transition-colors hover:bg-white/[0.04] hover:text-[#edeef0]"
        >
          <BookOpen className="h-3.5 w-3.5 text-[#d4b483]" />
          <span>
            Supporting Evidence ({sourceCount > 0 ? sourceCount : citationCount})
          </span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>

        {sourceCount > 0 && onInspectSources && (
          <button
            type="button"
            onClick={() => onInspectSources(sources!)}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-[#6b7280] transition-colors hover:bg-white/[0.04] hover:text-[#d4b483]"
          >
            <PanelRightOpen className="h-3 w-3" />
            Inspect in panel
          </button>
        )}
      </div>

      {expanded && (
        <div className="mt-2.5 space-y-2 animate-fade-in">
          {sources?.map((source, idx) => (
            <div
              key={`${source.id}-${idx}`}
              className="rounded-lg border border-white/8 bg-[#0e1014] px-3.5 py-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-3.5 w-3.5 shrink-0 text-[#d4b483]/80" />
                  <span className="truncate font-mono text-xs text-[#edeef0]">
                    {source.filename}
                  </span>
                </div>

                <div className="flex items-center gap-2 font-mono text-[11px] text-[#6b7280]">
                  {source.pageNumbers.length > 0 && (
                    <span>p. {source.pageNumbers.join(', ')}</span>
                  )}
                  {typeof source.similarity === 'number' && (
                    <span className="rounded bg-white/[0.05] px-1.5 py-0.5 text-[#9ca3af]">
                      {(source.similarity * 100).toFixed(0)}% match
                    </span>
                  )}
                </div>
              </div>

              {source.text && (
                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#9ca3af]">
                  {source.text}
                </p>
              )}
            </div>
          ))}

          {(!sources || sources.length === 0) &&
            citations?.map((citation, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-white/8 bg-[#0e1014] px-3 py-2 font-mono text-xs text-[#9ca3af]"
              >
                {citation}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
