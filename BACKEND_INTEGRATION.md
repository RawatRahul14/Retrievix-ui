# Retrievix Backend Integration Guide

This frontend communicates with the Retrievix FastAPI backend configured via `VITE_API_BASE_URL` (default: `http://localhost:8000`).

All API calls are isolated in [`src/services/api/`](src/services/api/retrievixApi.ts) with endpoint paths centralized in [`src/services/api/endpoints.ts`](src/services/api/endpoints.ts) and response normalization in [`src/services/api/adapters.ts`](src/services/api/adapters.ts).

## Existing Backend Endpoints (Verified)

The Retrievix backend currently exposes:

| Operation | Method & Path | Expected Response |
|---|---|---|
| API Health | `GET /health` | `{ "status": "healthy", "application": "Retrievix" }` |
| DB Readiness | `GET /ready` | `{ "status": "ready", "database": "connected" }` |

## Required Integration Endpoints (Not Yet Implemented in Backend)

When these endpoints are added to the Retrievix FastAPI app, the UI will work end-to-end without component changes. Remember to enable CORS (`CORSMiddleware`) for the frontend origin (e.g., `http://localhost:5173`).

| Operation | Method & Path | Request Body / Query | Expected Response |
|---|---|---|---|
| Get Users | `GET /api/v1/users` | — | `UserSummary[]` or `{ "users": UserSummary[] }` |
| Create User | `POST /api/v1/users` | `{ "user_id": string }` | `201` `UserSummary` (`409` if duplicate) |
| Get User Sessions | `GET /api/v1/users/{userId}/sessions` | `?cursor=<str>&limit=25` | `{ "sessions": SessionSummary[], "next_cursor": string \| null, "has_more": boolean }` |
| Create Session | `POST /api/v1/users/{userId}/sessions` | `{ "title"?: string }` | `201` `SessionSummary` |
| Get Session Details | `GET /api/v1/users/{userId}/sessions/{sessionId}` | — | `SessionSummary` |
| Get Session Messages | `GET /api/v1/users/{userId}/sessions/{sessionId}/messages` | — | `{ "messages": ChatMessage[] }` or `ChatMessage[]` |
| Send Message | `POST /api/v1/users/{userId}/sessions/{sessionId}/messages` | `{ "content": string, "query": string }` | JSON `{ "assistant_message": ChatMessage, "session"?: SessionSummary }` or `text/event-stream` SSE |

### Expected JSON Shapes

```ts
// UserSummary
{
  user_id: string,
  created_at?: string | null,
  session_count?: number | null
}

// SessionSummary (metadata ONLY — never include messages array)
{
  session_id: string,
  user_id: string,
  title: string,
  created_at?: string | null,
  updated_at?: string | null,
  message_count?: number | null,
  active_context_id?: string | null,
  context_ids?: string[]
}

// ChatMessage
{
  id: string,
  session_id: string,
  role: "user" | "assistant" | "system",
  content: string,
  created_at?: string | null,
  sources?: RetrievalResult[], // aligns with retrievix.retrieval.schemas.RetrievalResult
  citations?: string[],
  active_context?: { context_id: string, topic: string, summary?: string } | null
}
```
