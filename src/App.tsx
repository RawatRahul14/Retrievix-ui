import { useCallback, useEffect, useState } from 'react';
import { LandingPage } from './components/landing/LandingPage';
import { WorkspaceView } from './components/workspace/WorkspaceView';

interface RouteState {
  userId: string | null;
  sessionId: string | null;
}

function parseRoute(pathname: string): RouteState {
  const sessionMatch = /^\/users\/([^/]+)\/sessions\/([^/]+)\/?$/.exec(pathname);
  if (sessionMatch) {
    return {
      userId: decodeURIComponent(sessionMatch[1]),
      sessionId: decodeURIComponent(sessionMatch[2]),
    };
  }

  const userMatch = /^\/users\/([^/]+)\/?$/.exec(pathname);
  if (userMatch) {
    return {
      userId: decodeURIComponent(userMatch[1]),
      sessionId: null,
    };
  }

  return { userId: null, sessionId: null };
}

function buildPath(userId: string | null, sessionId: string | null): string {
  if (!userId) return '/';
  const encodedUser = encodeURIComponent(userId);
  if (!sessionId) return `/users/${encodedUser}`;
  return `/users/${encodedUser}/sessions/${encodeURIComponent(sessionId)}`;
}

export function App() {
  const [route, setRoute] = useState<RouteState>(() =>
    parseRoute(window.location.pathname),
  );

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = useCallback(
    (userId: string | null, sessionId: string | null, replace = false) => {
      const targetPath = buildPath(userId, sessionId);
      if (window.location.pathname !== targetPath) {
        if (replace) {
          window.history.replaceState(null, '', targetPath);
        } else {
          window.history.pushState(null, '', targetPath);
        }
      }
      setRoute({ userId, sessionId });
    },
    [],
  );

  const handleSelectUser = useCallback(
    (userId: string) => {
      navigateTo(userId, null);
    },
    [navigateTo],
  );

  const handleSwitchUser = useCallback(() => {
    navigateTo(null, null);
  }, [navigateTo]);

  const handleSessionUrlSync = useCallback(
    (sessionId: string | null) => {
      if (!route.userId) return;
      const targetPath = buildPath(route.userId, sessionId);
      if (window.location.pathname !== targetPath) {
        window.history.replaceState(null, '', targetPath);
      }
      setRoute((prev) => ({ ...prev, sessionId }));
    },
    [route.userId],
  );

  if (!route.userId) {
    return <LandingPage onSelectUser={handleSelectUser} />;
  }

  return (
    <WorkspaceView
      key={route.userId}
      userId={route.userId}
      initialSessionId={route.sessionId}
      onSessionUrlSync={handleSessionUrlSync}
      onSwitchUser={handleSwitchUser}
    />
  );
}

export default App;
