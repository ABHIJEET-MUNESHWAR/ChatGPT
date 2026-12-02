# Data Model: Fullstack ChatGPT Clone

**Feature**: `001-chatgpt-clone` | **Date**: 2026-12-01

## Entities

### 1. `users` (`User`)
Represents a registered user account and their persisted preferences.

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| `id` | `String(36)` (UUID) | Primary Key | Generated UUID4 string |
| `email` | `String(255)` | Unique, Not Null, Indexed | Lowercased email |
| `hashed_password` | `String(255)` | Not Null | `passlib[bcrypt]` hash |
| `display_name` | `String(100)` | Not Null | User's display name |
| `theme_preference` | `String(20)` | Not Null, Default `"light"` | `"light"` \| `"dark"` |
| `model_preference` | `String(50)` | Not Null, Default `"gpt-4o-mini"` | Selected model/tone |
| `tone_preference` | `String(50)` | Not Null, Default `"balanced"` | `"balanced"` \| `"concise"` \| `"creative"` \| `"technical"` |
| `created_at` | `DateTime(timezone=True)` | Not Null, Default `utcnow` | Account creation timestamp |

**Relationships**:
- `conversations`: One-to-many with `Conversation` (`cascade="all, delete-orphan"`).

---

### 2. `conversations` (`Conversation`)
Represents a chat thread owned by a single user.

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| `id` | `String(36)` (UUID) | Primary Key | Generated UUID4 string |
| `user_id` | `String(36)` | Foreign Key → `users.id` (`ON DELETE CASCADE`), Not Null, Indexed | Owner |
| `title` | `String(200)` | Not Null, Default `"New Chat"` | Editable conversation title |
| `created_at` | `DateTime(timezone=True)` | Not Null, Default `utcnow` | Creation timestamp |
| `updated_at` | `DateTime(timezone=True)` | Not Null, Default `utcnow`, `onupdate=utcnow` | Used for sorting & date filtering |

**Relationships**:
- `user`: Many-to-one with `User`.
- `messages`: One-to-many with `Message` (`cascade="all, delete-orphan"`, ordered by `created_at ASC`).

---

### 3. `messages` (`Message`)
Represents a single user or assistant turn within a conversation.

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| `id` | `String(36)` (UUID) | Primary Key | Generated UUID4 string |
| `conversation_id` | `String(36)` | Foreign Key → `conversations.id` (`ON DELETE CASCADE`), Not Null, Indexed | Parent conversation |
| `role` | `String(20)` | Not Null | `"user"` \| `"assistant"` |
| `content` | `Text` | Not Null | Markdown / rich content |
| `choices_json` | `Text` | Nullable | JSON array of follow-up prompt chips (e.g. `["Show chart", "Show code"]`) |
| `feedback` | `String(10)` | Nullable | `"up"` \| `"down"` \| `None` |
| `created_at` | `DateTime(timezone=True)` | Not Null, Default `utcnow` | Message timestamp |

**Relationships**:
- `conversation`: Many-to-one with `Conversation`.

## Validation & State Rules
- **User Isolation**: Every conversation and message query MUST filter by `Conversation.user_id == current_user.id`.
- **Empty Messages**: User prompts with `content.strip() == ""` are rejected (`422 Unprocessable Entity`).
- **Stream Abort**: If SSE streaming is aborted by the client after ≥1 token has been received, the partial assistant `Message` is persisted and `Conversation.updated_at` is updated; if 0 tokens were received, no empty assistant `Message` is saved.
- **Regenerate**: Regenerating an assistant message deletes or replaces the target trailing assistant response (or appends a fresh response for the preceding user prompt) and invalidates the conversation message cache.
