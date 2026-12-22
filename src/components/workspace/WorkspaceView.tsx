import { useCallback, useState } from 'react';
import { BookOpen, PanelLeftOpen } from 'lucide-react';
import { useUserWorkspace } from '../../hooks/useUserWorkspace';
import type { ChatMessage, CitationSource } from '../../types/domain';
import { ContextDrawer } from './ContextDrawer';
import { MessageComposer } from './MessageComposer';
import { MessageList } from './MessageList';
import { Sidebar } from './Sidebar';

function findLatestEvidence(messages: ChatMessage[]) {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (msg.role === 'assistant' && (msg.sources?.length || msg.activeContext)) {
      return {
        sources: msg.sources ?? [],
        activeContext: msg.activeContext ?? null,
      };
    }
  }
  return { sources: [], activeContext: null };
}

interface WorkspaceViewProps {
  userId: string;
  initialSessionId: string | null;
  onSessionUrlSync: (sessionId: string | null) => void;
  onSwitchUser: () => void;
}

export function WorkspaceView({
  userId,
  initialSessionId,
  onSessionUrlSync,
  onSwitchUser,
}: WorkspaceViewProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768,
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [inspectedSelection, setInspectedSelection] = useState<{
    sessionId: string | null;
    sources: CitationSource[];
  } | null>(null);

  const workspace = useUserWorkspace(
    userId,
    initialSessionId,
    onSessionUrlSync,
  );

  const { messages, activeSessionId } = workspace;

  const latestEvidence = findLatestEvidence(messages);

  const inspectedSources =
    inspectedSelection && inspectedSelection.sessionId === activeSessionId
      ? inspectedSelection.sources
      : null;

  const drawerSources = inspectedSources ?? latestEvidence.sources;
  const hasContextInfo =
    drawerSources.length > 0 ||
    Boolean(latestEvidence.activeContext) ||
    Boolean(workspace.activeSession?.activeContextId);

  const handleInspectSources = useCallback(
    (sources: CitationSource[]) => {
      setInspectedSelection({ sessionId: activeSessionId, sources });
      setDrawerOpen(true);
    },
    [activeSessionId],
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#0b0c0e] text-[#edeef0]">
      {/* Area 1: Left Sidebar */}
      <Sidebar
        userId={userId}
        sessions={workspace.sessions}
        activeSessionId={workspace.activeSessionId}
        loadingSessions={workspace.loadingSessions}
        loadingMoreSessions={workspace.loadingMoreSessions}
        hasMoreSessions={workspace.hasMoreSessions}
        sessionsError={workspace.sessionsError}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onSelectSession={(sessionId) => {
          void workspace.selectSession(sessionId);
          // On small screens, auto-close drawer after picking a session
          if (window.innerWidth < 768) {
            setSidebarCollapsed(true);
          }
        }}
        onNewChat={workspace.startNewChat}
        onLoadMore={() => void workspace.loadMoreSessions()}
        onRetrySessions={() => void workspace.refreshSessions()}
        onSwitchUser={onSwitchUser}
      />

      {/* Area 2: Main Chat Interface */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Minimal Workspace Top Bar */}
        <header className="flex h-13 shrink-0 items-center justify-between gap-3 border-b border-white/6 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Toggle sidebar'}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Toggle sidebar'}
              className={`rounded-md p-1.5 text-[#9ca3af] transition-colors hover:bg-white/[0.06] hover:text-[#edeef0] ${
                sidebarCollapsed ? 'inline-flex' : 'inline-flex md:hidden'
              }`}
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-sm font-medium text-[#edeef0]">
                {workspace.activeSession?.title || 'New Conversation'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasContextInfo && (
              <button
                type="button"
                onClick={() => setDrawerOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  drawerOpen
                    ? 'border-[#d4b483]/40 bg-[#d4b483]/10 text-[#d4b483]'
                    : 'border-white/8 bg-white/[0.03] text-[#9ca3af] hover:border-white/16 hover:text-[#edeef0]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Context &amp; Sources</span>
                {drawerSources.length > 0 && (
                  <span className="font-mono text-[11px]">
                    {drawerSources.length}
                  </span>
                )}
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Conversation Area */}
        <main className="flex flex-1 flex-col overflow-y-auto">
          <MessageList
            messages={workspace.messages}
            loadingMessages={workspace.loadingMessages}
            messagesError={workspace.messagesError}
            activeSessionId={workspace.activeSessionId}
            onRetryMessages={() => void workspace.retryLoadMessages()}
            onInspectSources={handleInspectSources}
          />
        </main>

        {/* Message Input */}
        <MessageComposer
          disabled={workspace.loadingMessages}
          isSending={workspace.isSending}
          sendError={workspace.sendError}
          onDismissError={workspace.clearSendError}
          onSend={workspace.sendPrompt}
        />
      </div>

      {/* Area 3: Optional Contextual Information Panel (only when opened) */}
      <ContextDrawer
        isOpen={drawerOpen}
        session={workspace.activeSession}
        sources={drawerSources}
        activeContext={latestEvidence.activeContext}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}
