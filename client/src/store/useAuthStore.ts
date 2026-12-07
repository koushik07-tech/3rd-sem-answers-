import { create } from 'zustand';
import { api, isBackendAvailable, registerUnauthorizedHandler } from '../lib/api';
import { localLogin, localLogout, localMe, localRegister } from '../lib/localBank';
import type { UserProfile } from '../types';

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  college?: string;
  semester?: string;
}

interface AuthState {
  user: UserProfile | null;
  backendOnline: boolean;
  initializing: boolean;
  initAuth: () => Promise<void>;
  login: (email: string, password: string, rememberMe: boolean) => Promise<UserProfile>;
  register: (payload: RegisterInput) => Promise<UserProfile>;
  logout: () => Promise<void>;
  clearSessionOnExpired: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  backendOnline: true,
  initializing: true,

  initAuth: async () => {
    set({ initializing: true });
    registerUnauthorizedHandler(() => {
      if (get().user !== null) {
        get().clearSessionOnExpired();
      }
    });

    const online = await isBackendAvailable();
    if (!online) {
      set({ backendOnline: false, user: localMe(), initializing: false });
      return;
    }

    try {
      const res = await api.me();
      set({ backendOnline: true, user: res.user, initializing: false });
    } catch {
      set({ backendOnline: true, user: null, initializing: false });
    }
  },

  login: async (email, password, rememberMe) => {
    const online = await isBackendAvailable();
    if (!online) {
      const user = localLogin({ email, password });
      set({ backendOnline: false, user });
      return user;
    }
    const res = await api.login({ email, password, rememberMe });
    set({ backendOnline: true, user: res.user });
    return res.user;
  },

  register: async (payload) => {
    const online = await isBackendAvailable();
    if (!online) {
      const user = localRegister(payload);
      set({ backendOnline: false, user });
      return user;
    }
    const res = await api.register(payload);
    set({ backendOnline: true, user: res.user });
    return res.user;
  },

  logout: async () => {
    const online = await isBackendAvailable();
    if (online) {
      try {
        await api.logout();
      } catch {
        // ignore network errors on logout
      }
    } else {
      localLogout();
    }
    set({ user: null });
  },

  clearSessionOnExpired: () => {
    set({ user: null });
    window.dispatchEvent(new CustomEvent('sq:session-expired'));
  },
}));
