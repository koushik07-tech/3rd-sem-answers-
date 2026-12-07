import { create } from 'zustand';
import { api, getStoredToken, isBackendAvailable, setStoredToken } from '../lib/api';
import type { UserProfile } from '../types';

interface AuthState {
  user: UserProfile | null;
  backendOnline: boolean;
  initializing: boolean;
  authModalOpen: boolean;
  initAuth: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  continueAsGuest: () => Promise<void>;
  logout: () => Promise<void>;
  setAuthModalOpen: (open: boolean) => void;
}

const LOCAL_GUEST: UserProfile = {
  id: 'local_guest',
  name: 'Guest Scholar',
  email: null,
  isGuest: true,
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  backendOnline: true,
  initializing: true,
  authModalOpen: false,

  initAuth: async () => {
    set({ initializing: true });
    const online = await isBackendAvailable();
    if (!online) {
      set({ backendOnline: false, user: LOCAL_GUEST, initializing: false });
      return;
    }

    try {
      const res = await api.me();
      set({ backendOnline: true, user: res.user, initializing: false });
    } catch {
      // Clear stale token if any, then ensure guest session cookie
      if (getStoredToken()) {
        setStoredToken(null);
      }
      try {
        const guestRes = await api.guest();
        set({ backendOnline: true, user: guestRes.user, initializing: false });
      } catch {
        set({ backendOnline: false, user: LOCAL_GUEST, initializing: false });
      }
    }
  },

  login: async (email, password) => {
    const res = await api.login({ email, password });
    setStoredToken(res.token);
    set({ user: res.user, authModalOpen: false });
  },

  register: async (name, email, password) => {
    const res = await api.register({ name, email, password });
    setStoredToken(res.token);
    set({ user: res.user, authModalOpen: false });
  },

  continueAsGuest: async () => {
    setStoredToken(null);
    const online = await isBackendAvailable();
    if (!online) {
      set({ user: LOCAL_GUEST, authModalOpen: false });
      return;
    }
    const res = await api.guest();
    set({ user: res.user, authModalOpen: false });
  },

  logout: async () => {
    setStoredToken(null);
    const online = await isBackendAvailable();
    if (online) {
      try {
        await api.logout();
        const guest = await api.guest();
        set({ user: guest.user });
        return;
      } catch {
        // ignore
      }
    }
    set({ user: LOCAL_GUEST });
  },

  setAuthModalOpen: (open) => set({ authModalOpen: open }),
}));
