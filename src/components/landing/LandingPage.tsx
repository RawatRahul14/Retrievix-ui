import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, UserPlus } from 'lucide-react';
import {
  checkSystemHealth,
  createUser,
  getUsers,
  isAbortError,
} from '../../services/api';
import type { SystemHealth, UserSummary } from '../../types/domain';
import { ApiNotice } from '../common/ApiNotice';
import { BrandMark } from '../common/BrandMark';
import { SystemStatusPill } from '../common/SystemStatusPill';
import { CreateUserModal } from './CreateUserModal';
import { UserListItem } from './UserListItem';

interface LandingPageProps {
  onSelectUser: (userId: string) => void;
}

export function LandingPage({ onSelectUser }: LandingPageProps) {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(true);

  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [usersError, setUsersError] = useState<unknown>(null);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const fetchHealth = useCallback(async (signal?: AbortSignal) => {
    setCheckingHealth(true);
    const result = await checkSystemHealth(signal);
    if (!signal?.aborted) {
      setHealth(result);
      setCheckingHealth(false);
    }
  }, []);

  const fetchUsers = useCallback(async (signal?: AbortSignal) => {
    setLoadingUsers(true);
    setUsersError(null);
    try {
      const list = await getUsers(signal);
      if (!signal?.aborted) {
        setUsers(list);
      }
    } catch (error) {
      if (!isAbortError(error) && !signal?.aborted) {
        setUsersError(error);
      }
    } finally {
      if (!signal?.aborted) {
        setLoadingUsers(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    void checkSystemHealth(controller.signal).then((result) => {
      if (!controller.signal.aborted) {
        setHealth(result);
        setCheckingHealth(false);
      }
    });

    void getUsers(controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) {
          setUsers(list);
          setUsersError(null);
          setLoadingUsers(false);
        }
      })
      .catch((error: unknown) => {
        if (!isAbortError(error) && !controller.signal.aborted) {
          setUsersError(error);
          setLoadingUsers(false);
        }
      });

    return () => controller.abort();
  }, []);

  const handleCreateUser = useCallback(
    async (userId: string) => {
      await createUser(userId);
      await fetchUsers();
    },
    [fetchUsers],
  );

  const existingUserIds = useMemo(
    () => users.map((user) => user.userId),
    [users],
  );

  return (
    <div className="min-h-screen bg-[#0b0c0e] text-[#edeef0] flex flex-col">
      {/* Editorial Header */}
      <header className="border-b border-white/6">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div className="flex items-baseline gap-3.5">
            <BrandMark />
            <span className="hidden h-3.5 w-px bg-white/12 sm:inline-block" />
            <p className="hidden text-xs tracking-wide text-[#9ca3af] sm:inline">
              Your Knowledge. Connected.
            </p>
          </div>

          <SystemStatusPill
            health={health}
            checking={checkingHealth}
            onRefresh={() => void fetchHealth()}
          />
        </div>
      </header>

      {/* Main Editorial Column */}
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6 py-14 sm:py-20">
        <div className="animate-fade-in-up">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#d4b483]">
            Agentic Knowledge Intelligence
          </p>

          <h1 className="mt-3 font-serif text-4xl font-normal tracking-[-0.02em] text-[#f4f5f7] sm:text-5xl">
            Your Knowledge Workspace
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#9ca3af]">
            Continue exploring your knowledge, revisit previous conversations, or
            create a new workspace.
          </p>
        </div>

        {/* User Workspaces Section */}
        <section
          aria-labelledby="existing-users-heading"
          className="mt-12 animate-fade-in-up"
        >
          <div className="flex items-center justify-between border-b border-white/8 pb-3">
            <div className="flex items-center gap-2.5">
              <h2
                id="existing-users-heading"
                className="text-xs font-medium uppercase tracking-[0.14em] text-[#9ca3af]"
              >
                Workspaces
              </h2>
              {!loadingUsers && !usersError && (
                <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] text-[#9ca3af]">
                  {users.length}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#d4b483] transition-colors hover:bg-[#d4b483]/10"
            >
              <Plus className="h-3.5 w-3.5" />
              Create New User
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            {loadingUsers && (
              <div className="space-y-2.5" aria-label="Loading users">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-[68px] animate-pulse rounded-xl border border-white/6 bg-[#111317]"
                  />
                ))}
              </div>
            )}

            {!loadingUsers && usersError !== null && (
              <ApiNotice
                error={usersError}
                title="Unable to load workspaces"
                onRetry={() => void fetchUsers()}
              />
            )}

            {!loadingUsers && usersError === null && users.length === 0 && (
              <div className="rounded-xl border border-dashed border-white/10 bg-[#111317]/60 px-6 py-10 text-center">
                <UserPlus className="mx-auto h-5 w-5 text-[#6b7280]" />
                <p className="mt-3 text-sm font-medium text-[#edeef0]">
                  No workspaces found
                </p>
                <p className="mt-1 text-xs text-[#9ca3af]">
                  Create your first user workspace to begin grounded retrieval
                  and contextual sessions.
                </p>
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(true)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-[#edeef0] transition-colors hover:bg-white/[0.08]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create New User
                </button>
              </div>
            )}

            {!loadingUsers &&
              usersError === null &&
              users.map((user) => (
                <UserListItem
                  key={user.userId}
                  user={user}
                  onSelect={onSelectUser}
                />
              ))}
          </div>
        </section>
      </main>

      {/* Subtle Footer */}
      <footer className="border-t border-white/5 py-5">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 text-[11px] text-[#6b7280]">
          <span>Retrievix Platform</span>
          <span className="sm:hidden">Your Knowledge. Connected.</span>
          <span className="hidden sm:inline">
            Grounded retrieval · Contextual memory
          </span>
        </div>
      </footer>

      <CreateUserModal
        isOpen={isCreateModalOpen}
        existingUserIds={existingUserIds}
        onClose={() => setIsCreateModalOpen(false)}
        onCreateUser={handleCreateUser}
      />
    </div>
  );
}
