# Quickstart & Validation Guide: Fullstack ChatGPT Clone

**Feature**: `001-chatgpt-clone` | **Date**: 2026-12-01

## 1. Local Zero-Dependency Setup

### Backend
1. Navigate to `backend/`, create a virtual environment, and install dependencies from `backend/requirements.txt`.
2. Copy `.env.example` to `.env` (leave `OPENAI_API_KEY` and `REDIS_URL` blank for offline mock + `TTLCache` mode).
3. Run database migrations:
   ```bash
   alembic upgrade head
   ```
4. Start the API server:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
5. Verify `/api/health` returns `{"status": "ok", "cache_backend": "memory", "llm_mode": "mock"}`.

### Frontend
1. Navigate to `frontend/`, install packages (`npm install`), and start Vite (`npm run dev`).
2. Open `http://localhost:5173`.

## 2. Docker Compose Setup (with Redis)
1. From the repository root, run:
   ```bash
   docker-compose up --build
   ```
2. Verify backend entrypoint runs `alembic upgrade head`, connects to `redis`, and `/api/health` reports `"cache_backend": "redis"`.

## 3. End-to-End Validation Scenarios
1. **Auth & Settings**: Register a user, verify `/api/auth/me`, toggle dark mode and update display name/tone in Settings, reload page, and confirm persistence.
2. **Conversations & Search**: Create 2+ conversations, rename one, filter via `?q=` search and date/sort dropdown, delete one.
3. **SSE Streaming & Stop**: Send a prompt, verify token-by-token rendering, click **Stop generating** mid-stream, and confirm partial text is saved.
4. **Rich Content & 7 Frontend Bonuses**: Send prompts containing `"chart"`, `"table"`, `"code"`, `"image"`, and `"choices"` (or click prompt chips). Verify GFM tables, syntax-highlighted code with per-block copy, `recharts` bar/line/pie charts, full-message copy toast, regenerate, thumbs up/down feedback, and `.md`/`.json` export downloads.
5. **Cache Invalidation**: Fetch conversation list & messages twice, then rename/delete/send a message and verify subsequent reads immediately reflect the mutation.
