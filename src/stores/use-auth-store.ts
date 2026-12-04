"use client";

import { create } from "zustand";
import { AuthApi } from "@/services/api";
import { setUnauthorizedHandler } from "@/services/api-client";
import { clearToken, getToken, setToken } from "@/utils/auth-cookie";
import type { User } from "@/types/api";

interface AuthState {
  user: User | null;
  loading: boolean;
  hydrated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: { email: string; password: string; nickname?: string; inviteCode?: string }) => Promise<void>;
  logout: () => void;
  hydrate: () => Promise<void>;
  refresh: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  loading: false,
  hydrated: false,

  login: async (email, password) => {
    const result = await AuthApi.login(email, password);
    setToken(result.token);
    set({ user: result.user, hydrated: true });
  },

  register: async (payload) => {
    const result = await AuthApi.register(payload);
    setToken(result.token);
    set({ user: result.user, hydrated: true });
  },

  logout: () => {
    clearToken();
    set({ user: null });
    if (typeof window !== "undefined") window.location.href = "/login";
  },

  hydrate: async () => {
    if (get().hydrated) return;
    const token = getToken();
    if (!token) {
      set({ hydrated: true, user: null });
      return;
    }
    set({ loading: true });
    try {
      const result = await AuthApi.me();
      set({ user: result.user, hydrated: true });
    } catch {
      clearToken();
      set({ user: null, hydrated: true });
    } finally {
      set({ loading: false });
    }
  },

  refresh: async () => {
    try {
      const result = await AuthApi.me();
      set({ user: result.user });
    } catch {
      /* 静默失败，保持旧数据 */
    }
  },
}));

if (typeof window !== "undefined") {
  setUnauthorizedHandler(() => useAuthStore.getState().logout());
}
