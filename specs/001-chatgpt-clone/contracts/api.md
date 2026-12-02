# API & UI Contracts: Fullstack ChatGPT Clone

**Feature**: `001-chatgpt-clone` | **Date**: 2026-12-01

## 1. Authentication & User Settings (`/api/auth`)

| Method | Path | Auth | Request Body | Response | Notes |
|--------|------|------|--------------|----------|-------|
| `POST` | `/api/auth/register` | Public | `{ email, password, display_name }` | `201`: `{ access_token, token_type: "bearer", user }` | Hashes password with bcrypt; returns JWT |
| `POST` | `/api/auth/login` | Public | `{ email, password }` | `200`: `{ access_token, token_type: "bearer", user }` | Verifies bcrypt hash; returns JWT |
| `POST` | `/api/auth/logout` | Bearer | — | `200`: `{ detail: "Logged out" }` | Client clears token; stateless JWT ack |
| `GET` | `/api/auth/me` | Bearer | — | `200`: `UserOut` | Returns profile + settings |
| `PATCH` | `/api/auth/me` | Bearer | `{ display_name?, theme_preference?, model_preference?, tone_preference? }` | `200`: `UserOut` | Persists user settings |

`UserOut`: `{ id, email, display_name, theme_preference, model_preference, tone_preference, created_at }`

---

## 2. Conversations & Messaging (`/api/conversations`)

All endpoints require `Authorization: Bearer <token>` and enforce `user_id == current_user.id`.

| Method | Path | Cache Behavior | Request / Query | Response |
|--------|------|----------------|-----------------|----------|
| `GET` | `/api/conversations` | **Cached** per `(user_id, epoch, q, sort, date_filter)` | `?q=&sort=newest\|oldest\|title&date_filter=all\|today\|7d\|30d` | `200`: `ConversationOut[]` |
| `POST` | `/api/conversations` | **Invalidates** user list cache | `{ title? }` | `201`: `ConversationOut` |
| `PATCH` | `/api/conversations/{id}` | **Invalidates** user list + conv cache | `{ title }` | `200`: `ConversationOut` |
| `DELETE` | `/api/conversations/{id}` | **Invalidates** user list + conv messages cache | — | `204`: No Content |
| `GET` | `/api/conversations/{id}/messages` | **Cached** per `(user_id, id)` | — | `200`: `MessageOut[]` |
| `POST` | `/api/conversations/{id}/messages/stream` | **Invalidates** user list + conv messages cache | `{ content, regenerate?: boolean }` | `200` `text/event-stream` (SSE) |
| `PATCH` | `/api/conversations/{id}/messages/{msg_id}/feedback` | **Invalidates** conv messages cache | `{ feedback: "up" \| "down" \| null }` | `200`: `MessageOut` |
| `GET` | `/api/conversations/{id}/export` | Reads DB/cache | `?format=md\|json` | `200`: Downloadable `.md` or `.json` (`Content-Disposition: attachment`) |

### SSE Stream Event Contract (`POST /api/conversations/{id}/messages/stream`)
- `data: {"type": "token", "content": "..."}`
- `data: {"type": "choices", "choices": ["...", "..."]}`
- `data: {"type": "done", "message": MessageOut}`
- `data: {"type": "error", "detail": "..."}`

---

## 3. Health Check
- `GET /api/health` → `200`: `{ "status": "ok", "cache_backend": "redis" | "memory", "llm_mode": "openai" | "mock" }`

---

## 4. Chart JSON Block Contract (Frontend `ChartRenderer.tsx`)
Fenced code block with info string `chart`:
````markdown
```chart
{
  "type": "bar",
  "title": "Monthly Active Users",
  "data": [
    { "name": "Jan", "value": 400 },
    { "name": "Feb", "value": 650 }
  ]
}
```
````
Supported `type` values: `"bar"`, `"line"`, `"pie"`.
