import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Loader2 } from 'lucide-react';
import { ApiNotice } from '../common/ApiNotice';

interface MessageComposerProps {
  disabled: boolean;
  isSending: boolean;
  sendError: unknown;
  onDismissError: () => void;
  onSend: (content: string) => Promise<boolean>;
}

export function MessageComposer({
  disabled,
  isSending,
  sendError,
  onDismissError,
  onSend,
}: MessageComposerProps) {
  const [draft, setDraft] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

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

        <div className="relative flex items-end gap-2 rounded-xl border border-white/12 bg-[#111317] p-2.5 transition-colors focus-within:border-[#d4b483]/50">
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
            className="max-h-[200px] min-h-[26px] flex-1 resize-none bg-transparent px-1.5 py-1 text-sm leading-relaxed text-[#edeef0] placeholder-[#6b7280] outline-none disabled:opacity-60"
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
          <span>Enter to send · Shift + Enter for new line</span>
          {isSending && (
            <span className="text-[#d4b483]">Retrievix is thinking...</span>
          )}
        </div>
      </div>
    </div>
  );
}
