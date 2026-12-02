---

description: "Task list for Fullstack ChatGPT Clone (30-minute sprint)"
---

# Tasks: Fullstack ChatGPT Clone

**Input**: Design documents from `/specs/001-chatgpt-clone/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/api.md`, `quickstart.md`

**Organization**: Tasks are organized by phase and user story (`US1`–`US6`) for independent implementation and verification, mapped to the 9 sprint milestones.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`US1`–`US6`)

---

## Phase 1: Setup (Sprint Task 1 — Project Initialization)

**Purpose**: Initialize backend and frontend skeletons, dependencies, and environment templates.

- [X] T001 Initialize `/backend` dependencies in `backend/requirements.txt` (FastAPI, Uvicorn, Pydantic v2, pydantic-settings, SQLAlchemy, Alembic, `passlib[bcrypt]`, `PyJWT`, `cachetools`, `redis`, `openai`, `python-dotenv`, `pytest`, `httpx`) and create `.env.example` at repository root
- [X] T002 [P] Initialize `/frontend` Vite + React + TypeScript project in `frontend/package.json` with `@mui/material`, `@mui/icons-material`, `@emotion/react`, `@emotion/styled`, `zustand`, `react-markdown`, `remark-gfm`, `react-syntax-highlighter`, `@types/react-syntax-highlighter`, and `recharts`
- [X] T003 [P] Create backend settings in `backend/app/core/config.py` and FastAPI app entrypoint with CORS and `/api/health` in `backend/app/main.py`

---

## Phase 2: Foundational (Sprint Task 2 — Database, Models & Migrations)

**Purpose**: Core database engine, ORM models, Alembic migrations, and demo seed data. Blocking prerequisite for all user stories.

- [X] T004 Setup SQLAlchemy engine, `SessionLocal`, `Base`, and `get_db` in `backend/app/db/database.py`
- [X] T005 Define ORM models in `backend/app/db/models.py`: `User` (`id` String(36) PK, `email` String(255) unique/not null, `hashed_password` String(255) not null, `display_name` String(100) not null, `theme_preference` String(20) default `"light"`, `model_preference` String(50) default `"gpt-4o-mini"`, `tone_preference` String(50) default `"balanced"`), `Conversation` (`id` String(36) PK, `user_id` FK cascade, `title` String(200) default `"New Chat"`, `created_at`, `updated_at`), and `Message` (`id` String(36) PK, `conversation_id` FK cascade, `role` String(20) `"user"|"assistant"`, `content` Text, `choices_json` Text nullable, `feedback` String(10) `"up"|"down"|None`)
- [X] T006 Configure Alembic in `backend/alembic.ini` and `backend/alembic/env.py`, generate initial migration `backend/alembic/versions/001_initial_schema.py`, and add idempotent demo user seed helper in `backend/app/db/seed.py`

**Checkpoint**: `alembic upgrade head` creates `users`, `conversations`, and `messages` cleanly on SQLite.

---

## Phase 3: User Story 1 - Account Registration, Authentication & Personal Settings (Priority: P1) 🎯 MVP

**Goal**: Users can register, log in, log out, fetch `/api/auth/me`, and persist display name, theme preference, and model/tone settings.

**Independent Test**: Register a user, log in, update display name/theme/tone via `/api/auth/me`, reload the frontend, and confirm session and settings persist.

### Implementation for User Story 1 (Sprint Tasks 3, 6, 7)

- [X] T007 [P] [US1] Implement `passlib[bcrypt]` password hashing and JWT Bearer token creation/verification in `backend/app/core/security.py`
- [X] T008 [P] [US1] Define Pydantic v2 auth and settings schemas (`RegisterIn`, `LoginIn`, `TokenOut`, `UserOut`, `SettingsUpdate`) in `backend/app/schemas/auth.py`
- [X] T009 [US1] Implement `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `GET /api/auth/me`, and `PATCH /api/auth/me` in `backend/app/routers/auth.py`
- [X] T010 [P] [US1] Implement REST auth/settings client methods in `frontend/src/api/client.ts` and Zustand auth store in `frontend/src/store/useAuthStore.ts`
- [X] T011 [P] [US1] Build `AuthPage` (login/register tabs) in `frontend/src/components/AuthPage.tsx` and `SettingsDialog` (display name, light/dark theme switch, model/tone selectors) in `frontend/src/components/SettingsDialog.tsx`

**Checkpoint**: User Story 1 is independently testable end-to-end.

---

## Phase 4: User Story 2 & User Story 6 (Caching) - Conversation Management & Cached Persistence (Priority: P1)

**Goal**: Authenticated users can create, list, select, rename, and delete conversations with per-`user_id` caching and automatic invalidation on mutations.

**Independent Test**: Create conversations, rename one, switch between them, delete one, and verify repeated `GET` reads hit cache while mutations immediately invalidate stale entries.

### Implementation for User Story 2 & Caching (Sprint Tasks 4, 5, 6, 7)

- [X] T012 [P] [US6] Implement unified `CacheService` with `redis.asyncio` (`REDIS_URL`) and automatic `cachetools.TTLCache` fallback in `backend/app/core/cache.py`
- [X] T013 [P] [US2] Define Pydantic v2 conversation and message schemas (`ConversationCreate`, `ConversationRename`, `ConversationOut`, `MessageOut`, `FeedbackUpdate`) in `backend/app/schemas/chat.py`
- [X] T014 [US2] Implement conversation CRUD (`GET /api/conversations`, `POST /api/conversations`, `PATCH /api/conversations/{id}`, `DELETE /api/conversations/{id}`, `GET /api/conversations/{id}/messages`) with per-`user_id` cache reads and invalidation on `POST`/`PATCH`/`DELETE` in `backend/app/routers/conversations.py`
- [X] T015 [P] [US2] Add conversation CRUD/message methods to `frontend/src/api/client.ts` and conversation/message state to `frontend/src/store/useChatStore.ts`
- [X] T016 [US2] Build `Sidebar` with New Chat button, conversation list, inline rename, and delete actions in `frontend/src/components/Sidebar.tsx`

---

## Phase 5: User Story 3 - Real-Time Streaming Responses with Stop Control (Priority: P1)

**Goal**: Token-by-token SSE streaming via `StreamingResponse` with optional `OPENAI_API_KEY`, deterministic offline rich mock generator, and client-side Stop Generating control.

**Independent Test**: Send a prompt, observe incremental token streaming, click "Stop generating" mid-stream, and verify partial output is preserved.

### Implementation for User Story 3 (Sprint Tasks 5, 6, 8)

- [X] T017 [US3] Implement `llm_stream.py` in `backend/app/services/llm_stream.py` supporting optional `OPENAI_API_KEY` and deterministic keyword-triggered async mock SSE responses (`"chart"`, `"table"`, `"code"`, `"image"`, `"choices"`, default)
- [X] T018 [US3] Wire `POST /api/conversations/{id}/messages/stream` (`StreamingResponse`, `text/event-stream`), partial-content persistence on disconnect, regenerate flag, and cache invalidation in `backend/app/routers/conversations.py`
- [X] T019 [US3] Implement `ReadableStream` SSE parser with `AbortController` cancellation in `frontend/src/api/client.ts` and streaming state (`isStreaming`, `stopStreaming`) in `frontend/src/store/useChatStore.ts`
- [X] T020 [US3] Build `ChatArea` with message thread, prompt input, and "Stop generating" button in `frontend/src/components/ChatArea.tsx`

---

## Phase 6: User Story 4 - Rich Content, Code Blocks, Charts & Interactive Actions (Priority: P2)

**Goal**: Render Markdown, GFM tables, lists, links, images, syntax-highlighted code blocks with per-block copy, `recharts` bar/line/pie charts, clickable choice menus/prompt chips, and message actions (copy, regenerate, thumbs up/down feedback).

**Independent Test**: Trigger `"chart"`, `"table"`, `"code"`, `"image"`, and `"choices"` responses; verify all rich elements render and all action buttons work interactively.

### Implementation for User Story 4 (Sprint Tasks 5, 8)

- [X] T021 [P] [US4] Implement `PATCH /api/conversations/{id}/messages/{msg_id}/feedback` (`"up" | "down" | null`) with cache invalidation in `backend/app/routers/conversations.py`
- [X] T022 [P] [US4] Build `ChartRenderer` (`recharts` `ResponsiveContainer` + `BarChart`/`LineChart`/`PieChart` inside MUI `Paper`) in `frontend/src/components/ChartRenderer.tsx`
- [X] T023 [US4] Build `MessageBubble` with `react-markdown` + `remark-gfm`, `react-syntax-highlighter` + per-block copy button, `language-chart` interception via `ChartRenderer`, responsive images, full-message copy with toast/icon feedback, regenerate button, feedback buttons, and clickable choice chips in `frontend/src/components/MessageBubble.tsx`

---

## Phase 7: User Story 5 - Live Search, Filtering, Dark Mode & Conversation Export (Priority: P2)

**Goal**: Live keyword search (`?q=`) and date/sort filtering in sidebar, persisted dark/light MUI `ThemeProvider` toggle, and `.md`/`.json` conversation export.

**Independent Test**: Filter conversations by keyword and date/sort, toggle dark mode and reload, and download both `.md` and `.json` exports.

### Implementation for User Story 5 (Sprint Tasks 5, 7, 8)

- [X] T024 [P] [US5] Implement `?q=` search + `sort`/`date_filter` query filtering and `GET /api/conversations/{id}/export?format=md|json` in `backend/app/routers/conversations.py`
- [X] T025 [P] [US5] Create MUI light/dark `createTheme` configuration in `frontend/src/theme/theme.ts` and wire `ThemeProvider` + `CssBaseline` + header theme toggle in `frontend/src/App.tsx`
- [X] T026 [P] [US5] Add live search input and date/sort filter controls to `frontend/src/components/Sidebar.tsx` and build `ExportMenu` (`.md` / `.json` download) in `frontend/src/components/ExportMenu.tsx`

---

## Phase 8: Polish, Containerization & Verification (Sprint Task 9)

**Purpose**: Docker containerization, documentation, automated backend tests, and end-to-end quickstart validation.

- [X] T027 [P] Create `backend/Dockerfile` (running `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000`) and `frontend/Dockerfile`
- [X] T028 [P] Create `docker-compose.yml` (`backend`, `frontend`, `redis`) and comprehensive `README.md` (setup, env vars, architecture, caching/migration design, and 30-min sprint trade-offs)
- [X] T029 Add backend integration tests in `backend/tests/test_api.py` covering auth, conversation CRUD, cache invalidation, SSE streaming, and `.md`/`.json` export, then run `pytest` and `npm run build`

---

## Dependencies & Execution Order

- **Phase 1 (Setup)** → **Phase 2 (Foundational)**: Sequential; blocks all user stories.
- **Phase 3 (`US1` Auth)** → **Phase 4 (`US2` + `US6` Conversations & Cache)** → **Phase 5 (`US3` SSE Streaming)**: Core `P1` MVP path.
- **Phase 6 (`US4` Rich Content & Charts)** and **Phase 7 (`US5` Search, Dark Mode, Export)**: Can proceed in parallel once Phase 4/5 backend contracts are in place.
- **Phase 8 (Docker, README, Tests)**: Final integration and verification gate.

## Implementation Strategy

- **MVP First**: Complete Phases 1–5 (`T001`–`T020`) to establish auth, persistence, caching, and offline-ready SSE streaming with stop control.
- **Bonus & Polish**: Complete Phases 6–8 (`T021`–`T029`) to deliver all 7 frontend bonuses, Docker Compose orchestration, and automated verification.
