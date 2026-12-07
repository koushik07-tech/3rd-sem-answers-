import type {
  AdminUserRow,
  GameId,
  LeaderboardEntry,
  ProgressPayload,
  QuestionDetail,
  QuestionSummary,
  SubjectSummary,
  UserProfile,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';

let cachedApiAvailable: boolean | null = null;
let onUnauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: () => void): void {
  onUnauthorizedHandler = handler;
}

export async function isBackendAvailable(): Promise<boolean> {
  if (cachedApiAvailable !== null) return cachedApiAvailable;
  try {
    const res = await fetch(`${API_BASE}/api/health`, { credentials: 'include' });
    const ct = res.headers.get('content-type') ?? '';
    cachedApiAvailable = res.ok && ct.includes('application/json');
  } catch {
    cachedApiAvailable = false;
  }
  return cachedApiAvailable;
}

export function resetApiAvailabilityCache(): void {
  cachedApiAvailable = null;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  opts?: { suppressUnauthorizedHook?: boolean },
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  const ct = res.headers.get('content-type') ?? '';
  if (!ct.includes('application/json')) {
    throw new ApiError(res.status, 'Unexpected non-JSON response from API');
  }

  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    if (res.status === 401 && !opts?.suppressUnauthorizedHook && onUnauthorizedHandler) {
      onUnauthorizedHandler();
    }
    throw new ApiError(res.status, data.error ?? `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  register: (payload: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
    college?: string;
    semester?: string;
  }) =>
    apiFetch<{ user: UserProfile }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      { suppressUnauthorizedHook: true },
    ),

  login: (payload: { email: string; password: string; rememberMe: boolean }) =>
    apiFetch<{ user: UserProfile }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      { suppressUnauthorizedHook: true },
    ),

  logout: () =>
    apiFetch<{ ok: boolean }>(
      '/api/auth/logout',
      { method: 'POST' },
      { suppressUnauthorizedHook: true },
    ),

  me: () =>
    apiFetch<{ user: UserProfile }>(
      '/api/auth/me',
      {},
      { suppressUnauthorizedHook: true },
    ),

  getSubjects: () => apiFetch<{ subjects: SubjectSummary[] }>('/api/subjects'),

  getQuestions: (params: { subject?: string; type?: string; q?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.subject) qs.set('subject', params.subject);
    if (params.type) qs.set('type', params.type);
    if (params.q) qs.set('q', params.q);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<{ questions: QuestionSummary[]; total: number }>(`/api/questions${suffix}`);
  },

  getQuestion: (id: string) =>
    apiFetch<{ question: QuestionDetail }>(`/api/questions/${encodeURIComponent(id)}`),

  getProgress: () => apiFetch<ProgressPayload>('/api/progress'),

  completeQuestion: (id: string, seconds: number) =>
    apiFetch<{
      id: string;
      completed: boolean;
      xpEarned: number;
      bonusEarned: number;
      progress: ProgressPayload;
    }>('/api/progress/complete', {
      method: 'POST',
      body: JSON.stringify({ id, seconds }),
    }),

  toggleBookmark: (id: string, on: boolean) =>
    apiFetch<{ id: string; bookmarked: boolean }>('/api/progress/bookmark', {
      method: 'POST',
      body: JSON.stringify({ id, on }),
    }),

  saveTime: (id: string, seconds: number) =>
    apiFetch<{ id: string; seconds: number }>('/api/progress/time', {
      method: 'POST',
      body: JSON.stringify({ id, seconds }),
    }),

  saveNotes: (id: string, notes: string) =>
    apiFetch<{ id: string; notes: string }>('/api/progress/notes', {
      method: 'POST',
      body: JSON.stringify({ id, notes }),
    }),

  submitGameScore: (game: GameId, score: number) =>
    apiFetch<{
      id: number;
      game: GameId;
      score: number;
      xpAwarded: number;
      dailyGameXp: number;
      dailyGameXpCap: number;
      totalXp: number;
      level: number;
    }>('/api/game-scores', {
      method: 'POST',
      body: JSON.stringify({ game, score }),
    }),

  getLeaderboard: (game?: string) => {
    const qs = game ? `?game=${encodeURIComponent(game)}` : '';
    return apiFetch<{
      entries: LeaderboardEntry[];
      personalBests: Record<string, number>;
    }>(`/api/leaderboard${qs}`);
  },

  getAdminUsers: () => apiFetch<{ users: AdminUserRow[]; total: number }>('/api/admin/users'),
};
