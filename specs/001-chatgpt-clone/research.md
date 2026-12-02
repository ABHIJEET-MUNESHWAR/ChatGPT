# Research & Architecture Decisions: Fullstack ChatGPT Clone

**Feature**: `001-chatgpt-clone` | **Date**: 2026-12-01

## 1. SSE Streaming & Cancellation Protocol
- **Decision**: Use FastAPI `StreamingResponse` (`media_type="text/event-stream"`) on `POST /api/conversations/{id}/messages/stream`, consumed on the frontend via `fetch()` + `ReadableStream` (`TextDecoder`) with an `AbortController` for the "Stop generating" button.
- **Rationale**: Native `EventSource` only supports `GET` requests and cannot send custom `Authorization: Bearer` headers or JSON POST bodies. Using `fetch()` with `ReadableStream` supports JWT headers, POST payloads, and instant client-side cancellation via `AbortController.abort()`, while FastAPI detects client disconnect (`request.is_disconnected()`) and persists any already-streamed partial assistant content.
- **SSE Event Format**:
  - `data: {"type": "token", "content": "..."}\n\n` — incremental text chunk
  - `data: {"type": "choices", "choices": ["...", "..."]}\n\n` — optional clickable follow-up prompt chips
  - `data: {"type": "done", "message_id": "...", "conversation_id": "..."}\n\n` — final completion event with persisted message ID
  - `data: {"type": "error", "detail": "..."}\n\n` — graceful error event
- **Alternatives Considered**: WebSockets (heavier setup, stateful connection management, overkill for 30-min sprint); `EventSource` GET-only (incompatible with Bearer auth headers and POST bodies).

## 2. Offline-Ready Rich Content Mock Generator
- **Decision**: Implement `llm_stream.py` with an async generator that branches on `settings.OPENAI_API_KEY`. When unset, it inspects the lowercased prompt for keywords (`"chart"`, `"table"`, `"code"`, `"image"`, `"choices"`, or default) and streams rich Markdown chunks with a small async delay (`~15-25ms` per chunk) so streaming and "Stop generating" are observable.
- **Rationale**: Guarantees 100% deterministic offline testability of all 7 frontend bonuses (GFM tables, syntax-highlighted code with copy, `recharts` bar/line/pie charts, images, choice chips, copy message, export) with zero external API keys.
- **Alternatives Considered**: Static non-streaming JSON mock (fails streaming + stop-generating requirements); external mock server (adds unnecessary dependency).

## 3. Caching Abstraction (`CacheService`)
- **Decision**: Implement `CacheService` in `backend/app/core/cache.py` wrapping `redis.asyncio` (when `REDIS_URL` is configured and reachable) with automatic fallback to `cachetools.TTLCache(maxsize=512, ttl=300)` protected by an `asyncio.Lock`.
- **Cache Keys & Invalidation**:
  - `conv_list:{user_id}:{q}:{sort}:{date_filter}` (or prefix/versioned key `conv_list:v:{user_id}` incremented on mutation so all filtered list variants invalidate in O(1) without `KEYS *` scans).
  - `conv_msgs:{user_id}:{conversation_id}` invalidated on message `POST`, conversation `PATCH`, and conversation `DELETE`.
- **Rationale**: Using a per-user cache epoch/version key for conversation list queries avoids stale filtered search results while remaining trivial in both Redis and `TTLCache`.
- **Alternatives Considered**: Redis-only (breaks zero-dependency local dev); `KEYS *` pattern scan (unsafe/unsupported in `TTLCache`).

## 4. Inline Chart Rendering Protocol
- **Decision**: Assistant messages embed charts as fenced code blocks with language `chart` containing JSON:
  ```json
  { "type": "bar" | "line" | "pie", "title": "...", "data": [{ "name": "...", "value": 100 }] }
  ```
  In `MessageBubble.tsx`, `react-markdown`'s `code` component checks for `className === "language-chart"`. If valid JSON with `type` and `data`, it renders `<ChartRenderer />` (`recharts` `ResponsiveContainer` + `BarChart` / `LineChart` / `PieChart`) inside an MUI `Paper` card. If incomplete/invalid (e.g., mid-stream), it renders a clean loading placeholder or fallback code block without throwing.
- **Rationale**: Keeps message persistence simple (pure Markdown text in `Message.content`), works identically in `.md` exports, and gracefully handles partial JSON tokens during SSE streaming.
- **Alternatives Considered**: Separate structured JSON column on `Message` (complicates streaming and Markdown interleaving).

## 5. Database & Migrations
- **Decision**: SQLite with SQLAlchemy (sync or `aiosqlite` — sync SQLite with FastAPI `def` / `SessionLocal` dependency is simplest and zero-surprise for a 30-min sprint, while streaming uses async generators) + Alembic with `001_initial_schema.py` creating `users`, `conversations`, and `messages`. Backend Docker entrypoint runs `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000`.
- **Rationale**: Sync SQLAlchemy + SQLite + Alembic is rock-solid, avoids `aiosqlite`/Alembic async env boilerplate bugs under a 30-min time-box, and keeps `alembic upgrade head` fast and deterministic.
