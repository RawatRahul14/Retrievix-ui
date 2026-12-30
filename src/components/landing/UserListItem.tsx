import { ArrowRight, Calendar, MessageSquare } from 'lucide-react';
import type { UserSummary } from '../../types/domain';
import { formatShortDate } from '../../utils/dateGroups';

interface UserListItemProps {
  user: UserSummary;
  onSelect: (userId: string) => void;
}

export function UserListItem({ user, onSelect }: UserListItemProps) {
  const hasCreated = Boolean(user.createdAt);
  const hasSessions = typeof user.sessionCount === 'number';

  return (
    <button
      type="button"
      onClick={() => onSelect(user.userId)}
      className="group flex w-full items-center justify-between gap-4 rounded-xl border border-white/8 bg-[#111317] px-5 py-4 text-left transition-all duration-150 hover:border-white/18 hover:bg-[#16191f] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#d4b483]/60"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#d4b483]/70 transition-colors group-hover:bg-[#d4b483]" />
          <span className="truncate font-mono text-sm font-medium text-[#edeef0]">
            {user.nickname || user.userId}
          </span>
        </div>

        {user.nickname && (
          <p className="mt-1 pl-4.5 font-mono text-[10px] text-[#6b7280]">{user.userId}</p>
        )}
        {(hasCreated || hasSessions) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 pl-4.5 text-xs text-[#6b7280]">
            {hasCreated && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3 w-3" />
                Created {formatShortDate(user.createdAt)}
              </span>
            )}
            {hasSessions && (
              <span className="inline-flex items-center gap-1.5">
                <MessageSquare className="h-3 w-3" />
                {user.sessionCount}{' '}
                {user.sessionCount === 1 ? 'session' : 'sessions'}
              </span>
            )}
          </div>
        )}
      </div>

      <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-[#6b7280] transition-colors group-hover:text-[#edeef0]">
        <span className="hidden sm:inline">Open</span>
        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
      </span>
    </button>
  );
}
