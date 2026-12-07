import { create } from 'zustand';
import type { GameId } from '../types';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: 'info' | 'success' | 'warning' | 'timer';
  actions?: Array<{ label: string; onClick: () => void }>;
}

interface UiState {
  toasts: ToastItem[];
  breakModalOpen: boolean;
  breakGame: GameId | 'hub';
  breakEndsAtMs: number | null;
  returnQuestionId: string | null;
  pushToast: (toast: Omit<ToastItem, 'id'>, ttlMs?: number) => string;
  dismissToast: (id: string) => void;
  openBreakArcade: (opts?: {
    game?: GameId | 'hub';
    returnQuestionId?: string | null;
    durationMinutes?: number;
  }) => void;
  closeBreakArcade: () => void;
  setBreakGame: (game: GameId | 'hub') => void;
}

export const useUiStore = create<UiState>((set) => ({
  toasts: [],
  breakModalOpen: false,
  breakGame: 'hub',
  breakEndsAtMs: null,
  returnQuestionId: null,

  pushToast: (toast, ttlMs = 5500) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({ toasts: [...state.toasts.slice(-3), { ...toast, id }] }));
    if (ttlMs > 0) {
      setTimeout(() => {
        set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
      }, ttlMs);
    }
    return id;
  },

  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  openBreakArcade: (opts) =>
    set({
      breakModalOpen: true,
      breakGame: opts?.game ?? 'hub',
      returnQuestionId: opts?.returnQuestionId ?? null,
      breakEndsAtMs: Date.now() + (opts?.durationMinutes ?? 5) * 60 * 1000,
    }),

  closeBreakArcade: () =>
    set({
      breakModalOpen: false,
      breakEndsAtMs: null,
    }),

  setBreakGame: (game) => set({ breakGame: game }),
}));
