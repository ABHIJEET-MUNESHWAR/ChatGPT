import { create } from "zustand";
import { apiClient, Conversation, Message } from "../api/client";

interface ChatState {
  conversations: Conversation[];
  activeConversationId: string | null;
  messages: Message[];
  searchQuery: string;
  sortOrder: "newest" | "oldest" | "title";
  dateFilter: "all" | "today" | "7d" | "30d";
  isStreaming: boolean;
  abortController: AbortController | null;
  loadingConversations: boolean;
  error: string | null;

  setSearchQuery: (q: string) => void;
  setSortOrder: (sort: "newest" | "oldest" | "title") => void;
  setDateFilter: (df: "all" | "today" | "7d" | "30d") => void;
  fetchConversations: () => Promise<void>;
  selectConversation: (id: string) => Promise<void>;
  createConversation: (title?: string) => Promise<Conversation>;
  renameConversation: (id: string, title: string) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
  sendMessage: (content: string, regenerate?: boolean) => Promise<void>;
  stopStreaming: () => void;
  regenerateLast: () => Promise<void>;
  setFeedback: (messageId: string, feedback: "up" | "down" | null) => Promise<void>;
  reset: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  activeConversationId: null,
  messages: [],
  searchQuery: "",
  sortOrder: "newest",
  dateFilter: "all",
  isStreaming: false,
  abortController: null,
  loadingConversations: false,
  error: null,

  setSearchQuery: (q) => set({ searchQuery: q }),
  setSortOrder: (sort) => set({ sortOrder: sort }),
  setDateFilter: (df) => set({ dateFilter: df }),

  fetchConversations: async () => {
    const { searchQuery, sortOrder, dateFilter } = get();
    set({ loadingConversations: true });
    try {
      const list = await apiClient.listConversations({
        q: searchQuery,
        sort: sortOrder,
        date_filter: dateFilter,
      });
      set({ conversations: list, loadingConversations: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Failed to load conversations",
        loadingConversations: false,
      });
    }
  },

  selectConversation: async (id) => {
    set({ activeConversationId: id, error: null });
    try {
      const msgs = await apiClient.listMessages(id);
      set({ messages: msgs });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to load messages" });
    }
  },

  createConversation: async (title = "New Chat") => {
    const conv = await apiClient.createConversation(title);
    set((s) => ({
      conversations: [conv, ...s.conversations],
      activeConversationId: conv.id,
      messages: [],
    }));
    return conv;
  },

  renameConversation: async (id, title) => {
    const updated = await apiClient.renameConversation(id, title);
    set((s) => ({
      conversations: s.conversations.map((c) => (c.id === id ? updated : c)),
    }));
  },

  deleteConversation: async (id) => {
    await apiClient.deleteConversation(id);
    set((s) => {
      const remaining = s.conversations.filter((c) => c.id !== id);
      const isDeletingActive = s.activeConversationId === id;
      return {
        conversations: remaining,
        activeConversationId: isDeletingActive ? remaining[0]?.id || null : s.activeConversationId,
        messages: isDeletingActive ? [] : s.messages,
      };
    });
    const nextId = get().activeConversationId;
    if (nextId) {
      await get().selectConversation(nextId);
    }
  },

  sendMessage: async (content, regenerate = false) => {
    const trimmed = content.trim();
    if (!trimmed || get().isStreaming) return;

    let convId = get().activeConversationId;
    if (!convId) {
      const conv = await get().createConversation(trimmed.slice(0, 50));
      convId = conv.id;
    }

    const tempAssistantId = `temp-assistant-${Date.now()}`;
    const controller = new AbortController();

    set((s) => {
      const baseMessages = regenerate
        ? s.messages.slice(0, s.messages[s.messages.length - 1]?.role === "assistant" ? -1 : undefined)
        : [
            ...s.messages,
            {
              id: `temp-user-${Date.now()}`,
              conversation_id: convId!,
              role: "user" as const,
              content: trimmed,
              created_at: new Date().toISOString(),
            },
          ];

      return {
        messages: [
          ...baseMessages,
          {
            id: tempAssistantId,
            conversation_id: convId!,
            role: "assistant" as const,
            content: "",
            choices: null,
            created_at: new Date().toISOString(),
          },
        ],
        isStreaming: true,
        abortController: controller,
        error: null,
      };
    });

    try {
      await apiClient.streamMessage(convId, trimmed, regenerate, controller.signal, (ev) => {
        if (ev.type === "token") {
          set((s) => ({
            messages: s.messages.map((m) =>
              m.id === tempAssistantId ? { ...m, content: m.content + ev.content } : m
            ),
          }));
        } else if (ev.type === "choices") {
          set((s) => ({
            messages: s.messages.map((m) =>
              m.id === tempAssistantId ? { ...m, choices: ev.choices } : m
            ),
          }));
        } else if (ev.type === "done") {
          set((s) => ({
            messages: s.messages.map((m) => (m.id === tempAssistantId ? ev.message : m)),
          }));
        } else if (ev.type === "error") {
          set({ error: ev.detail });
        }
      });
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        set({ error: err instanceof Error ? err.message : "Streaming error" });
      }
    } finally {
      set({ isStreaming: false, abortController: null });
      await get().fetchConversations();
      if (convId) {
        try {
          const synced = await apiClient.listMessages(convId);
          set({ messages: synced });
        } catch {
          // ignore
        }
      }
    }
  },

  stopStreaming: () => {
    const controller = get().abortController;
    if (controller) {
      controller.abort();
      set({ isStreaming: false, abortController: null });
    }
  },

  regenerateLast: async () => {
    const msgs = get().messages;
    const lastUser = [...msgs].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    await get().sendMessage(lastUser.content, true);
  },

  setFeedback: async (messageId, feedback) => {
    const convId = get().activeConversationId;
    if (!convId) return;
    const updated = await apiClient.updateFeedback(convId, messageId, feedback);
    set((s) => ({
      messages: s.messages.map((m) => (m.id === messageId ? updated : m)),
    }));
  },

  reset: () =>
    set({
      conversations: [],
      activeConversationId: null,
      messages: [],
      searchQuery: "",
      isStreaming: false,
      abortController: null,
      error: null,
    }),
}));
