<!--
Sync Impact Report
- Version change: [UNINITIALIZED_TEMPLATE] -> 1.0.0
- Modified principles:
  - [PRINCIPLE_1_NAME] -> I. Layered Python Backend & Persistence
  - [PRINCIPLE_2_NAME] -> II. Zero-Dependency Caching Strategy (NON-NEGOTIABLE)
  - [PRINCIPLE_3_NAME] -> III. Offline-Ready Rich Streaming (NON-NEGOTIABLE)
  - [PRINCIPLE_4_NAME] -> IV. Modern Typed React & MUI Frontend
  - [PRINCIPLE_5_NAME] -> V. Security, Validation & Environment Parity
- Added sections:
  - Technology Stack & Architecture Constraints
  - Time-Boxed Delivery & Quality Gates
  - Governance
- Removed sections: None
- Follow-up TODOs: None
-->

# ChatGPT Clone Constitution

## Core Principles

### I. Layered Python Backend & Persistence
The backend MUST be built with Python 3.11+, FastAPI, Pydantic v2, SQLAlchemy with SQLite, and Alembic for database migrations. Source code MUST be organized into clean, single-responsibility layered modules (`routers/`, `models/`, `schemas/`, `services/`, and `core/`). Business logic MUST reside in `services/` and MUST NOT be embedded directly in FastAPI route handlers (`routers/`). All database schema changes MUST be managed through Alembic migrations.
Rationale: Enforces clear separation of concerns, strict data validation, and reproducible local persistence within a 30-minute time-boxed build.

### II. Zero-Dependency Caching Strategy (NON-NEGOTIABLE)
All caching MUST be accessed through a unified `CacheService` abstraction. `CacheService` MUST support Redis when `REDIS_URL` is configured (such as when running via Docker Compose) AND MUST automatically fall back to an in-memory `cachetools.TTLCache` when `REDIS_URL` is unset or unreachable. Local development and automated tests MUST operate with zero external service dependencies.
Rationale: Preserves production-ready caching semantics in containerized environments while keeping local development and testing frictionless.

### III. Offline-Ready Rich Streaming (NON-NEGOTIABLE)
Assistant responses MUST stream via FastAPI `StreamingResponse` (`text/event-stream`). The streaming service MUST support an optional `OPENAI_API_KEY` for live LLM completions AND provide a deterministic, rich-content async mock generator when no API key is configured. The mock generator MUST produce Markdown, GFM tables, fenced code blocks, images, inline chart JSON blocks, and interactive choice menus so every core and bonus feature is immediately testable offline.
Rationale: Eliminates external API blockers and guarantees deterministic end-to-end verification of all streaming and rich-rendering capabilities.

### IV. Modern Typed React & MUI Frontend
The frontend MUST be built with React, TypeScript, Vite, Material UI (MUI v5/v6), and Zustand for state management. Rich message rendering MUST use `react-markdown`, `remark-gfm`, and `react-syntax-highlighter` for Markdown, tables, and code blocks, and `recharts` for inline charts and graphs. Core API contracts, Zustand stores, and message-rendering components MUST maintain strict TypeScript typing.
Rationale: Delivers a cohesive, responsive UI architecture with first-class support for rich AI-generated content and predictable client state.

### V. Security, Validation & Environment Parity
User passwords MUST be hashed with `passlib[bcrypt]`; plaintext or weak hashing is strictly prohibited. Protected API endpoints MUST enforce JWT Bearer authentication, and all request and response payloads MUST be validated with Pydantic v2 schemas. Configuration MUST be externalized via environment variables documented in `.env.example`, and multi-service orchestration MUST be defined in `docker-compose.yml`.
Rationale: Establishes baseline application security and reproducible environment parity without slowing down rapid prototyping.

## Technology Stack & Architecture Constraints

- **Backend**: Python 3.11+, FastAPI, Pydantic v2, SQLAlchemy, SQLite, Alembic, `passlib[bcrypt]`, `cachetools`, `redis` (activated via `REDIS_URL`), and SSE `StreamingResponse`.
- **Backend Module Layout**: `routers/` (HTTP endpoints), `models/` (SQLAlchemy ORM models), `schemas/` (Pydantic v2 contracts), `services/` (business logic, `CacheService`, streaming/mock generators), and `core/` (config, security/JWT, database session setup).
- **Frontend**: React, TypeScript, Vite, Material UI (MUI v5/v6), Zustand, `react-markdown`, `remark-gfm`, `react-syntax-highlighter`, and `recharts`.
- **Environment & Orchestration**: `.env.example` MUST document all configuration keys (including `OPENAI_API_KEY`, `REDIS_URL`, database URL, and JWT settings), and `docker-compose.yml` MUST orchestrate the full stack (backend, frontend, and Redis).

## Time-Boxed Delivery & Quality Gates

- **30-Minute Time-Box Discipline**: Implementation MUST prioritize working end-to-end vertical slices covering all core and bonus features over premature optimization.
- **Offline Verification Gate**: Every core and bonus feature MUST be verifiable locally without `OPENAI_API_KEY` or a running Redis server, relying on the deterministic async mock generator and `cachetools.TTLCache` fallback.
- **Secret Hygiene**: Secrets and API keys MUST NOT be committed to version control; `.env.example` MUST remain synchronized with application configuration.

## Governance

This Constitution supersedes all informal practices and ad-hoc shortcuts for the ChatGPT Clone project. Amendments require updating `.specify/memory/constitution.md` with a semantic version increment (`MAJOR` for incompatible principle removals or redefinitions, `MINOR` for new principles or material expansions, `PATCH` for clarifications or wording refinements) and updating `Last Amended`. All feature specifications, implementation plans, task breakdowns, and code changes MUST verify compliance with these principles.

**Version**: 1.0.0 | **Ratified**: 2026-12-01 | **Last Amended**: 2026-12-01
