import { useCallback, useEffect, useState } from 'react';
import { getUsers } from '../../services/api';
import { BookOpen, FileText, PanelLeftOpen, X } from 'lucide-react';
import { useUserWorkspace } from '../../hooks/useUserWorkspace';
import type { ChatMessage, CitationSource } from '../../types/domain';
import { ContextDrawer } from './ContextDrawer';
import { DocumentsPanel } from './DocumentsPanel';
import { MessageComposer } from './MessageComposer';
import { MessageList } from './MessageList';
import { Sidebar } from './Sidebar';

type RightDrawerTab = 'documents' | 'context';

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
  const [nickname, setNickname] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void getUsers(controller.signal).then((users) => {
      if (!controller.signal.aborted) {
        setNickname(users.find((user) => user.userId === userId)?.nickname ?? null);
      }
    }).catch(() => {});
    return () => controller.abort();
  }, [userId]);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768,
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeDrawerTab, setActiveDrawerTab] =
    useState<RightDrawerTab>('documents');
  const [inspectedSelection, setInspectedSelection] = useState<{
    sessionId: string | null;
    sources: CitationSource[];
  } | null>(null);

  const workspace = useUserWorkspace(
    userId,
    initialSessionId,
    onSessionUrlSync,
  );

  const { messages, activeSessionId, loadDocuments } = workspace;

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

  const openDocumentsDrawer = useCallback(() => {
    setActiveDrawerTab('documents');
    setDrawerOpen(true);
    void loadDocuments();
  }, [loadDocuments]);

  const toggleDrawerTab = useCallback(
    (tab: RightDrawerTab) => {
      if (drawerOpen && activeDrawerTab === tab) {
        setDrawerOpen(false);
        return;
      }
      setActiveDrawerTab(tab);
      setDrawerOpen(true);
      if (tab === 'documents') {
        void loadDocuments();
      }
    },
    [activeDrawerTab, drawerOpen, loadDocuments],
  );

  const handleInspectSources = useCallback(
    (sources: CitationSource[]) => {
      setInspectedSelection({ sessionId: activeSessionId, sources });
      setActiveDrawerTab('context');
      setDrawerOpen(true);
    },
    [activeSessionId],
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#0b0c0e] text-[#edeef0]">
      {/* Area 1: Left Sidebar */}
      <Sidebar
        userId={userId}
        nickname={nickname}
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
            <button
              type="button"
              onClick={() => toggleDrawerTab('documents')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                drawerOpen && activeDrawerTab === 'documents'
                  ? 'border-[#d4b483]/40 bg-[#d4b483]/10 text-[#d4b483]'
                  : 'border-white/8 bg-white/[0.03] text-[#9ca3af] hover:border-white/16 hover:text-[#edeef0]'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Documents</span>
              {workspace.documentsLoaded && (
                <span className="font-mono text-[11px]">
                  {workspace.documents.length}
                </span>
              )}
            </button>

            {hasContextInfo && (
              <button
                type="button"
                onClick={() => toggleDrawerTab('context')}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  drawerOpen && activeDrawerTab === 'context'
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
          isUploadingDocument={workspace.isUploadingDocument}
          uploadingFilename={workspace.uploadingFilename}
          uploadError={workspace.uploadError}
          lastUploadedDocument={workspace.lastUploadedDocument}
          onUploadDocument={workspace.uploadDocument}
          onDismissUploadStatus={workspace.clearUploadStatus}
          onOpenDocumentsPanel={openDocumentsDrawer}
        />
      </div>

      {/* Area 3: Right Panel (Documents or Grounded Context) */}
      {drawerOpen && (
        <aside
          aria-label="Workspace Panel"
          className="fixed inset-y-0 right-0 z-30 flex w-80 flex-col border-l border-white/8 bg-[#0f1115] shadow-2xl xl:static xl:z-auto xl:shadow-none animate-fade-in"
        >
          <div className="flex items-center justify-between border-b border-white/8 px-3 py-2.5">
            <div className="flex items-center gap-1 rounded-lg bg-[#14171d] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setActiveDrawerTab('documents');
                  void loadDocuments();
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  activeDrawerTab === 'documents'
                    ? 'bg-white/[0.08] text-[#edeef0]'
                    : 'text-[#6b7280] hover:text-[#9ca3af]'
                }`}
              >
                <FileText className="h-3 w-3 text-[#d4b483]" />
                Documents
              </button>

              {hasContextInfo && (
                <button
                  type="button"
                  onClick={() => setActiveDrawerTab('context')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    activeDrawerTab === 'context'
                      ? 'bg-white/[0.08] text-[#edeef0]'
                      : 'text-[#6b7280] hover:text-[#9ca3af]'
                  }`}
                >
                  <BookOpen className="h-3 w-3 text-[#d4b483]" />
                  Sources
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close panel"
              className="rounded-md p-1 text-[#6b7280] transition-colors hover:bg-white/[0.06] hover:text-[#edeef0]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {activeDrawerTab === 'documents' ? (
            <DocumentsPanel
              userId={userId}
              documents={workspace.documents}
              loadingDocuments={workspace.loadingDocuments}
              documentsError={workspace.documentsError}
              isUploadingDocument={workspace.isUploadingDocument}
              uploadingFilename={workspace.uploadingFilename}
              uploadError={workspace.uploadError}
              onRefresh={() => void loadDocuments(true)}
              onUploadDocument={workspace.uploadDocument}
              onDismissUploadStatus={workspace.clearUploadStatus}
            />
          ) : (
            <ContextDrawer
              embedded
              isOpen
              session={workspace.activeSession}
              sources={drawerSources}
              activeContext={latestEvidence.activeContext}
              onClose={() => setDrawerOpen(false)}
            />
          )}
        </aside>
      )}
    </div>
  );
}
