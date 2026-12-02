# Implementation Plan: Fullstack ChatGPT Clone

**Branch**: `001-chatgpt-clone` | **Date**: 2026-12-01 | **Spec**: [spec.md](file:///Users/equipp/Documents/Interviews/Blue-Yonder/ChatGPT/specs/001-chatgpt-clone/spec.md)

**Input**: Feature specification from `/specs/001-chatgpt-clone/spec.md`

## Summary

Build a 30-minute time-boxed fullstack ChatGPT Clone delivering all 4 Core Requirements, 3 Backend Bonuses, and 7 Frontend Bonuses. The backend uses Python 3.11+, FastAPI, Pydantic v2, SQLAlchemy + SQLite, Alembic (`001_initial_schema`), `passlib[bcrypt]` + JWT Bearer auth, a unified `CacheService` (Redis via `REDIS_URL` with automatic `cachetools.TTLCache` fallback), and `StreamingResponse` (`text/event-stream`) supporting optional `OPENAI_API_KEY` plus a deterministic rich-content async mock generator. The frontend uses React, TypeScript, Vite, Material UI (MUI v5/v6) light/dark theming, Zustand, `react-markdown` + `remark-gfm` + `react-syntax-highlighter`, and `recharts` for inline bar/line/pie charts, packaged with Dockerfiles and `docker-compose.yml`.

## Technical Context

**Language/Version**: Python 3.11+ (Backend), TypeScript 5+ / React 18+ (Frontend)
**Primary Dependencies**:
- Backend: FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2.x, Alembic, `passlib[bcrypt]`, `python-jose[cryptography]` (or `PyJWT`), `cachetools`, `redis`, `openai` (optional runtime), `python-dotenv`
- Frontend: React, Vite, Material UI (`@mui/material`, `@mui/icons-material`, `@emotion/react`, `@emotion/styled`), Zustand, `react-markdown`, `remark-gfm`, `react-syntax-highlighter`, `recharts`
**Storage**: SQLite (`sqlite:///./chatgpt.db`) managed by SQLAlchemy + Alembic migrations (`001_initial_schema`); Redis (optional via `REDIS_URL`) / `cachetools.TTLCache` for caching
**Testing**: `pytest` + `httpx` / `TestClient` (backend unit & integration tests for auth, cache invalidation, SSE streaming, export); Vite TypeScript build (`tsc --noEmit && npm run build`)
**Target Platform**: Local zero-dependency dev (macOS/Linux) and Linux containers via Docker Compose (`backend`, `frontend`, `redis`)
**Project Type**: Fullstack Web Application (`backend/` + `frontend/`)
**Performance Goals**: Token-by-token SSE stream begins <500ms in mock mode; cached `GET /api/conversations` and `GET /api/conversations/{id}/messages` reads
**Constraints**: Zero external dependencies required for local run (offline mock generator + `TTLCache` fallback); strict per-`user_id` data isolation
**Scale/Scope**: Single-node / Docker Compose fullstack application covering 3 DB tables (`users`, `conversations`, `messages`), ~13 API endpoints, and ~8 core frontend UI components

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Layered Python Backend & Persistence**: PASS (Pre- & Post-Design). Backend separates `app/core/`, `app/db/`, `app/schemas/`, `app/services/`, and `app/routers/`, using Python 3.11+, FastAPI, Pydantic v2, SQLAlchemy + SQLite, and Alembic `001_initial_schema`. *(Note: ORM models live in `app/db/models.py` as specified in the plan layout, maintaining strict separation from routers and services.)*
- **II. Zero-Dependency Caching Strategy (NON-NEGOTIABLE)**: PASS (Pre- & Post-Design). `app/core/cache.py` implements `CacheService` supporting `redis.asyncio` when `REDIS_URL` is set and falling back automatically to `cachetools.TTLCache`.
- **III. Offline-Ready Rich Streaming (NON-NEGOTIABLE)**: PASS (Pre- & Post-Design). `app/services/llm_stream.py` uses FastAPI `StreamingResponse` (`text/event-stream`), optional `OPENAI_API_KEY`, and deterministic keyword-triggered rich mock streaming (`chart`, `table`, `code`, `image`, `choices`, default).
- **IV. Modern Typed React & MUI Frontend**: PASS (Pre- & Post-Design). React + TypeScript + Vite + MUI v5/v6 + Zustand + `react-markdown` + `remark-gfm` + `react-syntax-highlighter` + `recharts`.
- **V. Security, Validation & Environment Parity**: PASS (Pre- & Post-Design). `passlib[bcrypt]`, JWT Bearer auth, Pydantic v2 schemas, `.env.example`, and `docker-compose.yml` (`backend`, `frontend`, `redis`).

## Project Structure

### Documentation (this feature)

```text
specs/001-chatgpt-clone/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
│   └── api.md
└── tasks.md             # Phase 2 output (/speckit-tasks command)
```

### Source Code (repository root)

```text
backend/
├── alembic/
│   ├── versions/
│   │   └── 001_initial_schema.py
│   ├── env.py
│   └── script.py.mako
├── alembic.ini
├── app/
│   ├── __init__.py
│   ├── main.py
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py        # Settings via Pydantic BaseSettings (.env)
│   │   ├── security.py      # passlib[bcrypt] + JWT creation/verification
│   │   └── cache.py         # CacheService (Redis + TTLCache fallback)
│   ├── db/
│   │   ├── __init__.py
│   │   ├── database.py      # SQLAlchemy engine, SessionLocal, Base, get_db
│   │   └── models.py        # User, Conversation, Message ORM models
│   ├── schemas/
│   │   ├── __init__.py
│   │   ├── auth.py          # Register, Login, Token, UserOut, SettingsUpdate
│   │   └── chat.py          # ConversationCreate/Rename/Out, MessageOut, FeedbackUpdate
│   ├── services/
│   │   ├── __init__.py
│   │   └── llm_stream.py    # OpenAI-compatible + deterministic rich mock SSE generator
│   └── routers/
│       ├── __init__.py
│       ├── auth.py          # /api/auth/* (register, login, logout, me)
│       └── conversations.py # /api/conversations/* (CRUD, ?q=, cache, SSE stream, export)
├── tests/
│   └── test_api.py
├── Dockerfile
└── requirements.txt

frontend/
├── src/
│   ├── theme/
│   │   └── theme.ts         # MUI light/dark createTheme
│   ├── store/
│   │   ├── useAuthStore.ts  # Auth token, user profile, settings, theme sync
│   │   └── useChatStore.ts  # Conversations, search/sort, messages, streaming & abort
│   ├── api/
│   │   └── client.ts        # REST fetch wrapper + SSE ReadableStream parser
│   ├── components/
│   │   ├── AuthPage.tsx     # Login / Register form
│   │   ├── Sidebar.tsx      # Search/date-sort filter, new chat, rename/delete
│   │   ├── ChatArea.tsx     # Thread view, prompt chips, input, stop streaming
│   │   ├── MessageBubble.tsx# Markdown, GFM, code copy, images, actions, choice buttons
│   │   ├── ChartRenderer.tsx# Recharts bar/line/pie renderer inside MUI Paper
│   │   ├── ExportMenu.tsx   # Download .md / .json conversation export
│   │   └── SettingsDialog.tsx # Display name, theme toggle, model/tone settings
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── Dockerfile

docker-compose.yml           # backend, frontend, redis
.env.example
README.md
```

**Structure Decision**: Two-tier web application (`backend/` + `frontend/`) with root `docker-compose.yml`, `.env.example`, and `README.md`, matching the 30-minute sprint architecture and all constitution principles.

## Complexity Tracking

No constitution violations; all layers and abstractions are justified by core and bonus requirements.
