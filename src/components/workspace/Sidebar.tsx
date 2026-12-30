import { useMemo } from 'react';
import {
  ArrowLeftRight,
  Loader2,
  MessageSquare,
  PanelLeftClose,
  Plus,
} from 'lucide-react';
import type { SessionSummary } from '../../types/domain';
import {
  formatSessionTimestamp,
  groupSessionsByDate,
} from '../../utils/dateGroups';
import { ApiNotice } from '../common/ApiNotice';
import { BrandMark } from '../common/BrandMark';

interface SidebarProps {
  userId: string;
  nickname?: string | null;
  sessions: SessionSummary[];
  activeSessionId: string | null;
  loadingSessions: boolean;
  loadingMoreSessions: boolean;
  hasMoreSessions: boolean;
  sessionsError: unknown;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSelectSession: (sessionId: string) => void;
  onNewChat: () => void;
  onLoadMore: () => void;
  onRetrySessions: () => void;
  onSwitchUser: () => void;
}

export function Sidebar({
  userId,
  nickname,
  sessions,
  activeSessionId,
  loadingSessions,
  loadingMoreSessions,
  hasMoreSessions,
  sessionsError,
  collapsed,
  onToggleCollapse,
  onSelectSession,
  onNewChat,
  onLoadMore,
  onRetrySessions,
  onSwitchUser,
}: SidebarProps) {
  const groupedSessions = useMemo(
    () => groupSessionsByDate(sessions),
    [sessions],
  );

  return (
    <>
      {/* Mobile backdrop */}
      {!collapsed && (
        <div
          className="fixed inset-0 z-20 bg-black/60 backdrop-blur-xs md:hidden"
          onClick={onToggleCollapse}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Conversation History"
        className={`fixed inset-y-0 left-0 z-30 flex flex-col border-r border-white/8 bg-[#0f1115] transition-all duration-200 ease-out md:static md:z-auto ${
          collapsed
            ? '-translate-x-full w-72 md:w-0 md:translate-x-0 md:overflow-hidden md:border-r-0'
            : 'translate-x-0 w-72'
        }`}
      >
        {/* Top Branding & Collapse */}
        <div className="flex items-center justify-between px-4 pt-4 pb-3">
          <button
            type="button"
            onClick={onSwitchUser}
            title="Return to workspace selector"
            className="rounded-md focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#d4b483]"
          >
            <BrandMark compact />
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="rounded-md p-1.5 text-[#6b7280] transition-colors hover:bg-white/[0.06] hover:text-[#edeef0]"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>

        {/* Current User Badge & New Chat */}
        <div className="space-y-2.5 border-b border-white/8 px-3.5 pb-3.5">
          <div className="flex items-center justify-between gap-2 rounded-lg border border-white/8 bg-[#14171d] px-3 py-2">
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-wider text-[#6b7280]">
                Workspace
              </p>
              <p
                className="truncate font-mono text-xs text-[#edeef0]"
                title={userId}
              >
                {nickname || userId}
              </p>
            </div>
            <button
              type="button"
              onClick={onSwitchUser}
              title="Switch user workspace"
              className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-1 text-[11px] text-[#9ca3af] transition-colors hover:bg-white/[0.06] hover:text-[#edeef0]"
            >
              <ArrowLeftRight className="h-3 w-3" />
              Switch
            </button>
          </div>

          <button
            type="button"
            onClick={onNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/12 bg-white/[0.05] px-3 py-2 text-xs font-medium text-[#edeef0] transition-colors hover:border-[#d4b483]/40 hover:bg-white/[0.08]"
          >
            <Plus className="h-3.5 w-3.5 text-[#d4b483]" />
            New Chat
          </button>
        </div>

        {/* Session List */}
        <div className="flex-1 overflow-y-auto px-2.5 py-3">
          {loadingSessions && (
            <div className="space-y-2 px-1" aria-label="Loading sessions">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="h-10 animate-pulse rounded-lg bg-white/[0.04]"
                />
              ))}
            </div>
          )}

          {!loadingSessions && sessionsError !== null && (
            <div className="px-1">
              <ApiNotice
                compact
                error={sessionsError}
                title="Sessions unavailable"
                onRetry={onRetrySessions}
              />
            </div>
          )}

          {!loadingSessions &&
            sessionsError === null &&
            sessions.length === 0 && (
              <div className="px-3 py-10 text-center">
                <MessageSquare className="mx-auto h-4 w-4 text-[#6b7280]" />
                <p className="mt-2.5 text-xs font-medium text-[#9ca3af]">
                  No previous conversations
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#6b7280]">
                  Start a new conversation below to create your first session.
                </p>
              </div>
            )}

          {!loadingSessions &&
            sessionsError === null &&
            groupedSessions.length > 0 && (
              <nav aria-label="Previous sessions" className="space-y-5">
                {groupedSessions.map((group) => (
                  <div key={group.label}>
                    <h3 className="px-2.5 pb-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#6b7280]">
                      {group.label}
                    </h3>
                    <ul className="space-y-0.5">
                      {group.sessions.map((session) => {
                        const isActive = session.sessionId === activeSessionId;
                        const timestamp = formatSessionTimestamp(
                          session.updatedAt ?? session.createdAt,
                        );

                        return (
                          <li key={session.sessionId}>
                            <button
                              type="button"
                              onClick={() => onSelectSession(session.sessionId)}
                              aria-current={isActive ? 'page' : undefined}
                              className={`group flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                                isActive
                                  ? 'border border-white/12 bg-white/[0.08] text-[#edeef0]'
                                  : 'border border-transparent text-[#9ca3af] hover:bg-white/[0.04] hover:text-[#edeef0]'
                              }`}
                            >
                              <span className="truncate text-xs font-medium">
                                {session.title || 'Untitled Conversation'}
                              </span>
                              {timestamp && (
                                <span
                                  className={`shrink-0 font-mono text-[10px] ${
                                    isActive
                                      ? 'text-[#d4b483]'
                                      : 'text-[#6b7280]'
                                  }`}
                                >
                                  {timestamp}
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </nav>
            )}

          {hasMoreSessions && !loadingSessions && (
            <div className="mt-4 px-1">
              <button
                type="button"
                onClick={onLoadMore}
                disabled={loadingMoreSessions}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2 text-xs text-[#9ca3af] transition-colors hover:bg-white/[0.05] hover:text-[#edeef0] disabled:opacity-50"
              >
                {loadingMoreSessions ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Loading...
                  </>
                ) : (
                  'Load older sessions'
                )}
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
