export interface User {
  id: string;
  email: string;
  display_name: string;
  theme_preference: "light" | "dark";
  model_preference: string;
  tone_preference: "balanced" | "concise" | "creative" | "technical";
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  choices?: string[] | null;
  feedback?: "up" | "down" | null;
  created_at: string;
}

export type StreamEvent =
  | { type: "token"; content: string }
  | { type: "choices"; choices: string[] }
  | { type: "done"; message: Message }
  | { type: "error"; detail: string };

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") || "";

function getToken(): string | null {
  return localStorage.getItem("access_token");
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) detail = typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail);
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export const apiClient = {
  register: (email: string, password: string, display_name: string) =>
    request<TokenResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, display_name }),
    }),

  login: (email: string, password: string) =>
    request<TokenResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  logout: () => request<{ detail: string }>("/api/auth/logout", { method: "POST" }),

  getMe: () => request<User>("/api/auth/me"),

  updateMe: (payload: Partial<Pick<User, "display_name" | "theme_preference" | "model_preference" | "tone_preference">>) =>
    request<User>("/api/auth/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  listConversations: (params: { q?: string; sort?: string; date_filter?: string } = {}) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set("q", params.q);
    if (params.sort) sp.set("sort", params.sort);
    if (params.date_filter) sp.set("date_filter", params.date_filter);
    const qs = sp.toString();
    return request<Conversation[]>(`/api/conversations${qs ? `?${qs}` : ""}`);
  },

  createConversation: (title = "New Chat") =>
    request<Conversation>("/api/conversations", {
      method: "POST",
      body: JSON.stringify({ title }),
    }),

  renameConversation: (id: string, title: string) =>
    request<Conversation>(`/api/conversations/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ title }),
    }),

  deleteConversation: (id: string) =>
    request<void>(`/api/conversations/${id}`, { method: "DELETE" }),

  listMessages: (conversationId: string) =>
    request<Message[]>(`/api/conversations/${conversationId}/messages`),

  updateFeedback: (conversationId: string, messageId: string, feedback: "up" | "down" | null) =>
    request<Message>(`/api/conversations/${conversationId}/messages/${messageId}/feedback`, {
      method: "PATCH",
      body: JSON.stringify({ feedback }),
    }),

  exportConversation: async (conversationId: string, format: "md" | "json") => {
    const token = getToken();
    const res = await fetch(
      `${API_BASE}/api/conversations/${conversationId}/export?format=${format}`,
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }
    );
    if (!res.ok) throw new Error("Failed to export conversation");
    const blob = await res.blob();
    const disposition = res.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename="([^"]+)"/);
    const filename = match ? match[1] : `conversation.${format}`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  streamMessage: async (
    conversationId: string,
    content: string,
    regenerate: boolean,
    signal: AbortSignal,
    onEvent: (ev: StreamEvent) => void
  ): Promise<void> => {
    const token = getToken();
    const res = await fetch(`${API_BASE}/api/conversations/${conversationId}/messages/stream`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ content, regenerate }),
      signal,
    });

    if (!res.ok || !res.body) {
      throw new Error(`Stream request failed (${res.status})`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const parts = buffer.split("\n\n");
      buffer = parts.pop() || "";

      for (const part of parts) {
        const line = part
          .split("\n")
          .find((l) => l.startsWith("data: "));
        if (!line) continue;
        const jsonStr = line.slice(6).trim();
        if (!jsonStr) continue;
        try {
          const parsed = JSON.parse(jsonStr) as StreamEvent;
          onEvent(parsed);
        } catch {
          // ignore malformed partial frame
        }
      }
    }
  },
};
