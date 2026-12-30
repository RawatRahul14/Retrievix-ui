# Retrievix Backend Integration Guide

This frontend communicates with the Retrievix FastAPI backend configured via `VITE_API_BASE_URL` (default: `http://localhost:8000`).

All API calls are isolated in [`src/services/api/`](src/services/api/retrievixApi.ts) with endpoint paths centralized in [`src/services/api/endpoints.ts`](src/services/api/endpoints.ts) and response normalization in [`src/services/api/adapters.ts`](src/services/api/adapters.ts).

## Existing Backend Endpoints (Verified in `Retrievix`)

| Operation | Method & Path | Expected Response |
|---|---|---|
| API Health | `GET /health` | `{ "status": "healthy", "application": "Retrievix" }` |
| DB Readiness | `GET /ready` | `{ "status": "ready", "database": "connected" }` |
| Get Users | `GET /api/v1/users` | `UserSummary[]` or `{ "users": UserSummary[] }` |
| Create User | `POST /api/v1/users` | `{ "user_id": UUID }` -> `201` `UserSummary` (`409` if duplicate) |
| Get User Sessions | `GET /api/v1/users/{userId}/sessions` | `?cursor=<str>&limit=25` -> `{ "sessions": SessionSummary[], "next_cursor": string \| null, "has_more": boolean }` |
| Create Session | `POST /api/v1/users/{userId}/sessions` | `{ "title"?: string }` -> `201` `SessionSummary` |
| Get Session Details | `GET /api/v1/users/{userId}/sessions/{sessionId}` | `SessionSummary` |
| Get Session Messages | `GET /api/v1/users/{userId}/sessions/{sessionId}/messages` | `{ "messages": ChatMessage[] }` |
| Send Message | `POST /api/v1/users/{userId}/sessions/{sessionId}/messages` | `{ "content": string, "query": string }` -> `{ "assistant_message": ChatMessage }` (or SSE stream) |

## Pending Backend Endpoints (User-Scoped Documents)

| Operation | Method & Path | Request | Expected Response |
|---|---|---|---|
| List User Documents | `GET /api/v1/users/{userId}/documents` | — | `{ "documents": DocumentSummary[] }` or `DocumentSummary[]` |
| Upload & Ingest PDF | `POST /api/v1/users/{userId}/documents` | `multipart/form-data` with field `file` (`.pdf`) | `201` `DocumentSummary` or `{ "document": DocumentSummary, "message"?: string }` |

### Expected Document JSON Shape

```ts
// DocumentSummary (scoped by user_id)
{
  document_id: string | number, // or id
  user_id: string,
  filename: string,
  file_type: string,              // e.g. "pdf"
  file_size?: number | null,
  chunk_count?: number | null,
  status?: "ready" | "processing" | "failed",
  created_at?: string | null
}
```
