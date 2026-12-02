import { create } from "zustand";
import { apiClient, User } from "../api/client";

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => Promise<void>;
  updateSettings: (
    payload: Partial<
      Pick<User, "display_name" | "theme_preference" | "model_preference" | "tone_preference">
    >
  ) => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: localStorage.getItem("access_token"),
  loading: false,
  error: null,

  clearError: () => set({ error: null }),

  hydrate: async () => {
    const token = localStorage.getItem("access_token");
    if (!token) return;
    set({ loading: true });
    try {
      const user = await apiClient.getMe();
      set({ user, token, loading: false });
    } catch {
      localStorage.removeItem("access_token");
      set({ user: null, token: null, loading: false });
    }
  },

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const res = await apiClient.login(email, password);
      localStorage.setItem("access_token", res.access_token);
      set({ user: res.user, token: res.access_token, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Login failed",
        loading: false,
      });
      throw err;
    }
  },

  register: async (email, password, displayName) => {
    set({ loading: true, error: null });
    try {
      const res = await apiClient.register(email, password, displayName);
      localStorage.setItem("access_token", res.access_token);
      set({ user: res.user, token: res.access_token, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Registration failed",
        loading: false,
      });
      throw err;
    }
  },

  logout: async () => {
    try {
      await apiClient.logout();
    } catch {
      // stateless logout
    }
    localStorage.removeItem("access_token");
    set({ user: null, token: null, error: null });
  },

  updateSettings: async (payload) => {
    const updated = await apiClient.updateMe(payload);
    set({ user: updated });
  },
}));
