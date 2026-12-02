# Feature Specification: Fullstack ChatGPT Clone

**Feature Branch**: `001-chatgpt-clone`

**Created**: 2026-12-01

**Status**: Draft

**Input**: User description: "Build a fullstack ChatGPT Clone covering all Core Requirements and all Backend + Frontend Bonuses: Core Requirements: 1. Users & Auth: Register, log in, log out, /api/auth/me, and persisted user settings (name, theme preference, model/tone). 2. Conversations & Messaging: Create, rename, list, select, and delete conversations with persisted message history. 3. Message Streaming: Token-by-token SSE streaming with stop-generating control. 4. Rich Content & Action Menus: Render images, tables, lists, interactive action buttons (copy, regenerate, feedback), and clickable choice menus/prompt chips. Backend Bonuses (All 3): 5. Caching Layer: Cache conversation lists and message histories, invalidating on new messages, renames, or deletes. 6. Database Migrations: Versioned schema migrations managing users, conversations, and messages. 7. Docker Containerization: Containerized backend, frontend, and cache service orchestration. Frontend Bonuses (All 7): 8. Markdown rendering (tables, lists, links). 9. Code syntax highlighting with per-block copy button. 10. Charts and graphs (render chart blocks or chart metadata as bar/line/pie charts). 11. Dark mode toggle persisted to user settings. 12. Conversation history with live search/filter and date/sort filter. 13. Copy message functionality (full message copy button with toast/icon feedback). 14. Export conversation functionality (download as .md or .json)."

## Clarifications

### Session 2026-12-01

- Q: What structured format and rendering protocol should inline charts use in assistant messages? → A: Fenced `chart` JSON blocks (`{ "type": "bar"|"line"|"pie", "title": "...", "data": [...] }`) intercepted by the Markdown code renderer to display a responsive chart inside a card container.
- Q: Which endpoints/reads should be cached and when should cache entries be invalidated? → A: Cache conversation list (`GET /api/conversations`) and conversation message history (`GET /api/conversations/{id}/messages`) per `user_id`; invalidate affected keys on `POST`, `PATCH`, and `DELETE` mutations.
- Q: How should database schema migrations be structured and executed for a 30-minute sprint? → A: Initialize migrations once with `001_initial_schema` and execute migration upgrade automatically in the backend container entrypoint as well as in the documented local setup command.
- Q: How should the deterministic offline mock generator be triggered? → A: Keyword triggers (`"chart"`, `"table"`, `"code"`, `"image"`, `"choices"`, or default) stream realistic rich responses so all 7 frontend bonuses can be demonstrated in 1 click without an OpenAI key.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Account Registration, Authentication & Personal Settings (Priority: P1)

A new or returning user registers an account with email, password, and display name, logs in to access their workspace, views their current profile, updates personal preferences (display name, light/dark theme preference, and preferred assistant model/tone), and logs out securely.

**Why this priority**: Authentication and persisted user settings establish user identity, isolate private conversation histories, and anchor theme and assistant preferences across sessions.

**Independent Test**: Can be fully tested by registering a new user, logging out, logging back in, verifying the current user profile loads, toggling dark mode and changing display name/tone, reloading the page, and confirming all settings persist.

**Acceptance Scenarios**:

1. **Given** an unauthenticated visitor on the login/register screen, **When** they submit a valid email, password, and display name, **Then** their account is created, they are signed in, and they land in an authenticated chat workspace.
2. **Given** a signed-in user, **When** they open user settings and change their display name, theme preference (light/dark), or model/tone, **Then** the interface updates immediately and the preferences remain intact after page reload and re-login.
3. **Given** a signed-in user, **When** they click log out, **Then** their session is cleared and they are returned to the login screen without access to protected conversations.

---

### User Story 2 - Conversation Management & Persistent History (Priority: P1)

An authenticated user creates new conversations, sees their conversation list in a sidebar, selects any conversation to view its full message history, renames conversations, and deletes conversations they no longer need.

**Why this priority**: Managing multiple persistent conversations is the core organizational workflow of a conversational AI application.

**Independent Test**: Can be fully tested by creating two conversations, sending a message in each, renaming one, switching between them to verify isolated message histories, reloading the browser to confirm persistence, and deleting one conversation.

**Acceptance Scenarios**:

1. **Given** an authenticated user, **When** they start a new conversation and send a message, **Then** the conversation appears in their history list and both the user prompt and assistant response are persisted.
2. **Given** a user viewing their conversation list, **When** they rename a conversation, **Then** the updated title is immediately reflected in the list and persists across reloads.
3. **Given** a user with an existing conversation, **When** they delete it, **Then** it is removed from the conversation list and its messages are no longer accessible.

---

### User Story 3 - Real-Time Streaming Responses with Stop Control (Priority: P1)

When a user submits a prompt, the assistant's response streams in incrementally token by token so the user can read the answer as it is generated, and the user can click a "Stop generating" control at any point to halt generation cleanly while preserving the partial response.

**Why this priority**: Incremental streaming and cancellation control define the core interactive feel of a modern AI chat experience, and offline-ready deterministic responses ensure every feature works without external dependencies.

**Independent Test**: Can be fully tested by sending a prompt, observing incremental token rendering in the message bubble, clicking "Stop generating" mid-stream, and verifying generation halts immediately with the partial text preserved.

**Acceptance Scenarios**:

1. **Given** an active conversation, **When** the user submits a prompt, **Then** a streaming indicator appears and the assistant's reply renders incrementally token by token until completion.
2. **Given** an assistant response currently streaming, **When** the user clicks "Stop generating", **Then** streaming stops immediately, the partial response remains visible in the conversation, and the input is ready for the next prompt.
3. **Given** an environment without external AI provider credentials configured, **When** the user sends a prompt, **Then** the system deterministically streams rich sample responses so all chat and rendering features remain testable.

---

### User Story 4 - Rich Content, Code Blocks, Charts & Interactive Actions (Priority: P2)

A user receives rich assistant responses containing formatted Markdown (headings, lists, links, tables), syntax-highlighted code blocks with per-block copy buttons, embedded images, inline data visualizations (bar, line, and pie charts), clickable choice menus or prompt chips, and per-message action buttons (copy full message, regenerate response, positive/negative feedback).

**Why this priority**: Rich formatting, data visualization, and interactive message actions elevate the chat from plain text to a full-featured assistant experience.

**Independent Test**: Can be fully tested by triggering a rich-content response and verifying that tables, lists, images, syntax-highlighted code blocks (with copy), bar/line/pie charts, clickable prompt chips, copy-message feedback, regenerate, and thumbs-up/down feedback all work interactively.

**Acceptance Scenarios**:

1. **Given** an assistant message containing Markdown tables, lists, links, and images, **When** rendered in the chat thread, **Then** all elements display with clean typography and responsive layout.
2. **Given** an assistant message containing fenced code blocks, **When** rendered, **Then** code is syntax-highlighted and includes a per-block copy button that copies only that code block's content with visual confirmation.
3. **Given** an assistant message containing structured chart data (bar, line, or pie), **When** rendered, **Then** an interactive inline chart is displayed with labeled axes/legend and tooltips.
4. **Given** an assistant message with clickable choice menus or prompt chips, **When** the user clicks an option, **Then** that choice is submitted as the next user prompt in the conversation.
5. **Given** a completed assistant message, **When** the user clicks Copy Message, Regenerate, or Feedback (thumbs up/down), **Then** the full message is copied with toast/icon confirmation, a new response replaces/follows on regenerate, or the feedback state is recorded visually.

---

### User Story 5 - Live Search, Filtering, Dark Mode & Conversation Export (Priority: P2)

A user searches and filters their conversation history in real time by keyword and date/sort order, toggles dark mode from the header or settings, and exports any conversation as a downloadable Markdown (`.md`) or JSON (`.json`) file.

**Why this priority**: Search, theming, and export complete the power-user productivity workflow and deliver all expected polish features.

**Independent Test**: Can be fully tested by typing a search query in the sidebar, changing the date/sort filter, toggling dark mode, and exporting a conversation as both `.md` and `.json` files and inspecting their contents.

**Acceptance Scenarios**:

1. **Given** a user with multiple conversations, **When** they enter a search term or select a date/sort filter in the sidebar, **Then** the conversation list updates to show only matching conversations in the selected order.
2. **Given** a user in either light or dark mode, **When** they click the theme toggle, **Then** the entire application switches between light and dark palettes immediately and persists the choice to their user settings.
3. **Given** an open conversation with messages, **When** the user selects Export as Markdown (`.md`) or JSON (`.json`), **Then** the browser downloads a well-formed file containing the conversation title, timestamps, and full message history.

---

### User Story 6 - Performance Caching, Schema Versioning & Containerized Deployment (Priority: P3)

The system serves repeated conversation list and message history reads from a fast cache (automatically falling back to an in-memory cache when no external cache server is configured) and invalidates cached entries whenever messages are added or conversations are renamed or deleted. Database schema changes are tracked via versioned migrations, and the entire stack can be launched via container orchestration.

**Why this priority**: Ensures fast response times, clean schema evolution, and one-command reproducible deployment across local and containerized environments.

**Independent Test**: Can be fully tested by reading a conversation list/history twice to confirm cached retrieval, creating/renaming/deleting a message or conversation to verify cache invalidation reflects fresh data, running migrations cleanly on a fresh database, and starting the multi-service stack via container orchestration.

**Acceptance Scenarios**:

1. **Given** an authenticated user fetching their conversation list or a conversation's messages, **When** they send a new message, rename the conversation, or delete it, **Then** subsequent reads reflect the updated state immediately without stale cached data.
2. **Given** a fresh database environment, **When** schema migrations are applied, **Then** the users, conversations, and messages tables are created cleanly without manual intervention.
3. **Given** a containerized deployment environment, **When** the multi-service stack is started, **Then** the frontend, backend, and cache service start and communicate seamlessly.

### Edge Cases

- What happens when a user submits an empty or whitespace-only prompt? The send action is prevented and no empty message is persisted.
- What happens when a user clicks "Stop generating" before any tokens arrive? The stream closes gracefully without creating an empty or corrupted message.
- What happens when a user attempts to access or modify another user's conversation? Access is denied and no private data is exposed.
- What happens when a chart block in an assistant message contains malformed or incomplete JSON (e.g., mid-stream)? While streaming or if invalid, the UI degrades gracefully (showing raw code or a loading placeholder) without crashing the chat thread.
- What happens when a user searches for a term that matches zero conversations? An empty-state message is displayed with an option to clear the search filter.
- What happens when the external cache service is unavailable or unconfigured? The system seamlessly falls back to in-memory caching with zero user-facing errors.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow users to register with email, password, and display name, log in with credentials, log out, and retrieve their authenticated profile.
- **FR-002**: System MUST persist user settings including display name, theme preference (light/dark), and preferred model/tone, and apply them across sessions.
- **FR-003**: System MUST allow authenticated users to create, list, select, rename, and delete their own conversations, with all messages persisted in chronological order.
- **FR-004**: System MUST isolate conversations and messages per user so users can only view or mutate their own data.
- **FR-005**: System MUST stream assistant responses token by token in real time and provide a "Stop generating" control that aborts the active stream while preserving any already-received content.
- **FR-006**: System MUST support live AI completions when external provider credentials are configured AND provide a deterministic rich-content generator triggered by prompt keywords (`"chart"`, `"table"`, `"code"`, `"image"`, `"choices"`, or default) when no credentials are configured so all features work offline.
- **FR-007**: System MUST render rich assistant content including Markdown (headings, lists, links, GFM tables), embedded images, syntax-highlighted code blocks with per-block copy buttons, and inline bar/line/pie charts parsed from fenced `chart` JSON blocks (`{ "type": "bar"|"line"|"pie", "title": "...", "data": [...] }`).
- **FR-008**: System MUST provide interactive per-message actions on assistant responses (full-message copy with toast/icon feedback, regenerate response, and positive/negative feedback) as well as clickable choice menus / prompt chips that submit the selected prompt.
- **FR-009**: System MUST provide live keyword search and date/sort filtering on the user's conversation history.
- **FR-010**: System MUST allow users to toggle between light and dark modes and persist that preference to their user settings.
- **FR-011**: System MUST allow users to export any conversation as a downloadable Markdown (`.md`) or JSON (`.json`) file.
- **FR-012**: System MUST cache conversation lists and per-conversation message histories scoped by `user_id` (supporting both in-memory caching for zero-dependency local runs and external cache servers when configured) and MUST invalidate affected cache keys upon message creation, conversation rename, or conversation deletion.
- **FR-013**: System MUST manage database schema evolution through versioned migrations starting with `001_initial_schema` covering users, conversations, and messages, run schema upgrades automatically in the backend container entrypoint and documented local setup, and provide container definitions for one-command full-stack orchestration.

### Key Entities *(include if feature involves data)*

- **User**: Represents a registered account; attributes include unique email, hashed password, display name, theme preference (light/dark), preferred model/tone, and creation timestamp.
- **Conversation**: Represents a chat thread owned by a single User; attributes include title, owner reference, creation timestamp, and last-updated timestamp.
- **Message**: Represents a single turn within a Conversation; attributes include conversation reference, role (user or assistant), text/rich content, optional feedback rating, and creation timestamp.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new user can register, create a conversation, receive a streamed response, and reload the page with all history and settings preserved in under 60 seconds.
- **SC-002**: Token-by-token streaming begins displaying output within 500ms of prompt submission in offline/mock mode, and clicking "Stop generating" halts further token rendering immediately.
- **SC-003**: 100% of core and bonus rich-content elements (Markdown tables, lists, links, images, syntax-highlighted code blocks with copy, bar/line/pie charts, choice chips, and message action buttons) render and function interactively in offline mode without external API keys or external cache services.
- **SC-004**: Repeated reads of a conversation list or message history return consistent results, and any rename, deletion, or new message is reflected immediately on the next read (zero stale-cache reads).
- **SC-005**: Users can search/filter conversations, toggle dark mode, and export a valid `.md` or `.json` conversation file in 2 clicks or fewer.

## Assumptions

- Authentication uses standard email and password credentials with persistent bearer-token sessions; social OAuth and email verification flows are out of scope for v1.
- When no external AI API key is provided, the deterministic rich-content mock generator responds to prompt keywords (`"chart"`, `"table"`, `"code"`, `"image"`, `"choices"`, or default) so every rich UI capability can be triggered on demand.
- User feedback (thumbs up/down) and regenerate actions apply to assistant messages within the active conversation.
- Default user settings on registration are light theme (or system default) and a default general assistant tone/model, both editable immediately in settings.
