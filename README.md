# Fullstack ChatGPT Clone

A fullstack ChatGPT Clone built with **FastAPI + SQLAlchemy + Alembic + Redis/TTLCache** on the backend and **React + TypeScript + Vite + Material UI (MUI) + Zustand + Recharts** on the frontend. Works **100% offline** out of the box with a deterministic rich-content SSE mock generator and in-memory `TTLCache` fallback, while supporting `OPENAI_API_KEY` and `REDIS_URL` when configured.

---

## Demo & Screenshots

- **Video Demo**: [Watch Demo Video (MP4)](demo/video/Demo.mp4)

### Screenshots

| Feature | Preview |
|---|---|
| **Rich Content & Bullets** | ![Rich Content and Bullets](demo/screenshots/Bullets.png) |
| **Inline Charts** | ![Inline Charts](demo/screenshots/Chart.png) |
| **Syntax-Highlighted Code** | ![Syntax-Highlighted Code](demo/screenshots/Code.png) |
| **Light Mode** | ![Light Mode](demo/screenshots/Light-Mode.png) |
| **Settings** | ![Settings](demo/screenshots/Settings.png) |

---

## Features Implemented

### Core
- **Users & Auth**: Register, log in, log out, `GET/PATCH /api/auth/me`, and persisted user settings (`display_name`, `theme_preference`, `model_preference`, `tone_preference`) using `passlib[bcrypt]` + JWT Bearer tokens.
- **Conversations & Messaging**: Create, rename, list, select, and delete conversations with persisted SQLite history.
- **SSE Streaming & Stop Control**: Token-by-token `StreamingResponse` (`text/event-stream`) consumed via `fetch` `ReadableStream` with `AbortController` stop-generating support.
- **Rich Content & Action Menus**: Markdown, tables, lists, images, interactive action buttons (copy, regenerate, thumbs up/down feedback), and clickable follow-up choice chips.

### Backend Bonuses
- **Unified `CacheService`**: Caches `GET /api/conversations` (epoch-versioned per `user_id`) and `GET /api/conversations/{id}/messages` in Redis (`REDIS_URL`) with automatic `cachetools.TTLCache` fallback; invalidates on `POST`, `PATCH`, and `DELETE` mutations.
- **Alembic Migrations**: `backend/alembic/versions/001_initial_schema.py` manages `users`, `conversations`, and `messages`, executed automatically in Docker and via `alembic upgrade head` locally.
- **Docker Containerization**: `backend/Dockerfile`, `frontend/Dockerfile`, and `docker-compose.yml` (`backend`, `frontend`, `redis`).

### Frontend Bonuses
- **GFM Markdown**: `react-markdown` + `remark-gfm` tables, lists, and links.
- **Syntax-Highlighted Code**: `react-syntax-highlighter` with per-block copy buttons.
- **Inline Charts**: Fenced ````chart` JSON blocks rendered via `recharts` (`bar`, `line`, `pie`) inside MUI `Paper` cards.
- **Dark Mode**: MUI `ThemeProvider` toggle persisted to user settings.
- **Live Search & Filtering**: `?q=` keyword search + date (`all`, `today`, `7d`, `30d`) and sort (`newest`, `oldest`, `title`) filters.
- **Copy Message**: Full-message copy button with snackbar/icon feedback.
- **Export Conversation**: Download any conversation as `.md` or `.json`.

---

## Quickstart (Zero-Dependency Local Dev)

### 0. Environment File (Optional for OpenAI / Redis)
```bash
cp .env.example .env
# Optional: set OPENAI_API_KEY in .env to enable live OpenAI responses
```

### 1. Backend
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```
Demo account seeded automatically on startup: `demo@example.com` / `demo1234`.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 3. Docker Compose (with Redis)
```bash
docker-compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8000/api/health`

---

## Environment Variables (`.env.example`)
- `DATABASE_URL`: SQLAlchemy connection string (default `sqlite:///./chatgpt.db`)
- `JWT_SECRET_KEY`: Signing secret for JWT Bearer tokens
- `CORS_ORIGINS`: Comma-separated allowed origins
- `REDIS_URL`: Optional Redis URL (falls back to `TTLCache` if empty/unreachable)
- `OPENAI_API_KEY`: Optional OpenAI key (falls back to deterministic keyword mock generator: `"chart"`, `"line"`, `"pie"`, `"table"`, `"code"`, `"image"`, `"choices"`)
- `VITE_API_BASE_URL`: Backend URL for the Vite frontend

---

## Architecture & Trade-offs
- **Layered Backend**: `app/core/` (config, JWT/bcrypt, `CacheService`), `app/db/` (SQLAlchemy engine, models, seed), `app/schemas/` (Pydantic v2), `app/services/` (SSE streaming + mock generator), `app/routers/` (HTTP endpoints).
- **Per-User Epoch Cache Invalidation**: Instead of scanning/deleting wildcard keys on list filters, each user has a `conv_epoch:{user_id}` counter incremented on mutations—O(1) invalidation across both Redis and `TTLCache`.
- **Sync SQLite + Async SSE**: Sync SQLAlchemy sessions keep SQLite + Alembic simple and reliable under a tight time-box, while `StreamingResponse` uses an async generator for non-blocking token streaming.
