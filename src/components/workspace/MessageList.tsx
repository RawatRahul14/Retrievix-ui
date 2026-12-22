import { memo, useEffect, useRef } from 'react';
import { Sparkles } from 'lucide-react';
import type { ChatMessage, CitationSource } from '../../types/domain';
import { formatSessionTimestamp } from '../../utils/dateGroups';
import { ApiNotice } from '../common/ApiNotice';
import { MarkdownRenderer } from './MarkdownRenderer';
import { SourcesSection } from './SourcesSection';

interface MessageListProps {
  messages: ChatMessage[];
  loadingMessages: boolean;
  messagesError: unknown;
  activeSessionId: string | null;
  onRetryMessages: () => void;
  onInspectSources: (sources: CitationSource[]) => void;
}

const MessageItem = memo(function MessageItem({
  message,
  onInspectSources,
}: {
  message: ChatMessage;
  onInspectSources: (sources: CitationSource[]) => void;
}) {
  const timestamp = formatSessionTimestamp(message.createdAt);

  if (message.role === 'user') {
    return (
      <div className="flex justify-end animate-fade-in-up">
        <div className="max-w-[85%] sm:max-w-[75%]">
          <div className="rounded-2xl rounded-br-sm border border-white/10 bg-[#171a21] px-4 py-3 text-[15px] leading-relaxed text-[#edeef0] whitespace-pre-wrap">
            {message.content}
          </div>
          {timestamp && (
            <p className="mt-1.5 text-right font-mono text-[10px] text-[#6b7280]">
              {timestamp}
            </p>
          )}
        </div>
      </div>
    );
  }

  const isStreaming = message.status === 'streaming';

  return (
    <article className="animate-fade-in-up">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#d4b483]/30 bg-[#d4b483]/10 text-[#d4b483]">
            <Sparkles className="h-3 w-3" />
          </span>
          <span className="text-xs font-medium tracking-wide text-[#edeef0]">
            Retrievix
          </span>
          {message.activeContext?.topic && (
            <span className="rounded-full border border-white/8 bg-white/[0.03] px-2 py-0.5 text-[10px] text-[#9ca3af]">
              {message.activeContext.topic}
            </span>
          )}
        </div>
        {timestamp && (
          <span className="font-mono text-[10px] text-[#6b7280]">
            {timestamp}
          </span>
        )}
      </div>

      <div className="pl-7">
        {isStreaming && !message.content ? (
          <div className="flex items-center gap-2 py-2 text-xs text-[#9ca3af]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#d4b483]" />
            <span>Retrieving context and synthesizing answer...</span>
          </div>
        ) : (
          <MarkdownRenderer content={message.content} />
        )}

        {isStreaming && message.content && (
          <span
            aria-hidden="true"
            className="mt-1 inline-block h-4 w-1.5 animate-pulse bg-[#d4b483]/80 align-middle"
          />
        )}

        <SourcesSection
          sources={message.sources}
          citations={message.citations}
          onInspectSources={onInspectSources}
        />
      </div>
    </article>
  );
});

export function MessageList({
  messages,
  loadingMessages,
  messagesError,
  activeSessionId,
  onRetryMessages,
  onInspectSources,
}: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, activeSessionId]);

  if (loadingMessages) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10 sm:px-8">
        <div className="ml-auto h-12 w-2/3 animate-pulse rounded-2xl bg-white/[0.05]" />
        <div className="space-y-2.5">
          <div className="h-4 w-24 animate-pulse rounded bg-white/[0.06]" />
          <div className="h-24 w-full animate-pulse rounded-xl bg-white/[0.04]" />
        </div>
        <div className="ml-auto h-10 w-1/2 animate-pulse rounded-2xl bg-white/[0.05]" />
      </div>
    );
  }

  if (messagesError !== null) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-12">
        <div className="w-full">
          <ApiNotice
            error={messagesError}
            title="Unable to load conversation history"
            onRetry={onRetryMessages}
          />
        </div>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6 py-16 text-center animate-fade-in">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#d4b483]">
          Retrievix Intelligence
        </p>
        <h2 className="mt-3 font-serif text-3xl font-normal tracking-[-0.02em] text-[#f4f5f7] sm:text-4xl">
          Welcome to your knowledge workspace.
        </h2>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-[#9ca3af]">
          What would you like to explore today?
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-8 sm:px-8">
      {messages.map((message) => (
        <MessageItem
          key={message.id}
          message={message}
          onInspectSources={onInspectSources}
        />
      ))}
      <div ref={bottomRef} className="h-2" />
    </div>
  );
}
