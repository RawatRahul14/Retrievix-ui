import { AlertCircle, RefreshCw, Terminal, X } from 'lucide-react';
import { ApiError } from '../../services/api';

interface ApiNoticeProps {
  error: unknown;
  title?: string;
  onRetry?: () => void;
  onDismiss?: () => void;
  compact?: boolean;
}

export function ApiNotice({
  error,
  title,
  onRetry,
  onDismiss,
  compact = false,
}: ApiNoticeProps) {
  const apiError = error instanceof ApiError ? error : null;
  const isIntegrationMissing = apiError?.kind === 'not_implemented';

  const message =
    apiError?.message ??
    (error instanceof Error ? error.message : 'An unexpected error occurred.');

  return (
    <div
      role="alert"
      className={`rounded-lg border ${
        isIntegrationMissing
          ? 'border-[#d4b483]/25 bg-[#141311]'
          : 'border-rose-500/20 bg-[#171214]'
      } ${compact ? 'p-3.5' : 'p-5'}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`mt-0.5 shrink-0 ${
              isIntegrationMissing ? 'text-[#d4b483]' : 'text-rose-400'
            }`}
          >
            {isIntegrationMissing ? (
              <Terminal className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0 space-y-1.5">
            <p className="text-sm font-medium text-[#edeef0]">
              {isIntegrationMissing
                ? 'Backend endpoint integration pending'
                : (title ?? 'Request could not be completed')}
            </p>
            <p className="text-xs leading-relaxed text-[#9ca3af]">{message}</p>
            {apiError?.contractHint && (
              <p className="rounded border border-white/8 bg-black/30 px-2.5 py-1.5 font-mono text-[11px] text-[#b8bec8] break-all">
                {apiError.contractHint}
              </p>
            )}
          </div>
        </div>
        {(onRetry || onDismiss) && (
          <div className="flex shrink-0 items-center gap-1.5">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-[#edeef0] transition-colors hover:bg-white/[0.08]"
              >
                <RefreshCw className="h-3 w-3" />
                Retry
              </button>
            )}
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss notice"
                className="rounded-md p-1.5 text-[#6b7280] transition-colors hover:bg-white/[0.06] hover:text-[#edeef0]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
