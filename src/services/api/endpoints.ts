/**
 * Central API endpoint registry for Retrievix.
 *
 * Existing backend routes (verified in Retrievix FastAPI app):
 * - GET /health
 * - GET /ready
 *
 * Integration endpoints (adjust paths here if backend routes change):
 * - GET    /api/v1/users
 * - POST   /api/v1/users
 * - GET    /api/v1/users/{userId}/sessions
 * - POST   /api/v1/users/{userId}/sessions
 * - GET    /api/v1/users/{userId}/sessions/{sessionId}
 * - GET    /api/v1/users/{userId}/sessions/{sessionId}/messages
 * - POST   /api/v1/users/{userId}/sessions/{sessionId}/messages
 * - GET    /api/v1/users/{userId}/documents
 * - POST   /api/v1/users/{userId}/documents
 */
export const API_ENDPOINTS = {
  health: '/health',
  ready: '/ready',

  users: '/api/v1/users',
  userSessions: (userId: string) => `/api/v1/users/${encodeURIComponent(userId)}/sessions`,
  sessionDetails: (userId: string, sessionId: string) =>
    `/api/v1/users/${encodeURIComponent(userId)}/sessions/${encodeURIComponent(sessionId)}`,
  sessionMessages: (userId: string, sessionId: string) =>
    `/api/v1/users/${encodeURIComponent(userId)}/sessions/${encodeURIComponent(sessionId)}/messages`,
  sendMessage: (userId: string, sessionId: string) =>
    `/api/v1/users/${encodeURIComponent(userId)}/sessions/${encodeURIComponent(sessionId)}/messages`,
  userDocuments: (userId: string) =>
    `/api/v1/users/${encodeURIComponent(userId)}/documents`,
} as const;
