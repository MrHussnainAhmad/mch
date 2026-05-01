'use client';

import { create } from 'zustand';
import { apiGet, apiPost } from '@/lib/api';
import type { User } from '@/lib/types';

type AuthStore = {
  user: User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  hydrate: () => Promise<void>;
  logout: () => Promise<void>;
};

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  loading: true,
  setUser: (user) => set({ user, loading: false }),
  hydrate: async () => {
    set({ loading: true });
    try {
      const data = await apiGet<{ user: User }>('/auth/me');
      set({ user: data.user, loading: false });
    } catch {
      set({ user: null, loading: false });
    }
  },
  logout: async () => {
    await apiPost('/auth/logout', {});
    set({ user: null });
  },
}));
