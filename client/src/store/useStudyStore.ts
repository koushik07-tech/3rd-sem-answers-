import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api, isBackendAvailable } from '../lib/api';
import {
  EMPTY_PROGRESS,
  getLocalQuestionById,
  getLocalSubjects,
  getLocalUserProgress,
  queryLocalQuestions,
  saveLocalUserProgress,
} from '../lib/localBank';
import type {
  ProgressPayload,
  QuestionDetail,
  QuestionSummary,
  StudySettings,
  SubjectSummary,
  TimestampTimer,
} from '../types';
import { useAuthStore } from './useAuthStore';

export function getTimerElapsedMs(timer: TimestampTimer, nowMs: number = Date.now()): number {
  if (timer.status === 'running' && timer.anchorMs !== null) {
    return timer.elapsedBeforeAnchorMs + Math.max(0, nowMs - timer.anchorMs);
  }
  return timer.elapsedBeforeAnchorMs;
}

export function getTimerRemainingSeconds(timer: TimestampTimer, nowMs: number = Date.now()): number {
  const remainingMs = timer.durationSeconds * 1000 - getTimerElapsedMs(timer, nowMs);
  return Math.max(0, Math.ceil(remainingMs / 1000));
}

const DEFAULT_SETTINGS: StudySettings = {
  theme: 'dark',
  reduceMotion:
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  soundEnabled: true,
  fontSize: 'md',
  breakIntervalMinutes: 25,
  highContrastCode: false,
};

function createIdleTimer(minutes: number): TimestampTimer {
  return {
    status: 'idle',
    durationSeconds: Math.max(60, Math.round(minutes * 60)),
    elapsedBeforeAnchorMs: 0,
    anchorMs: null,
  };
}

interface StudyState {
  subjects: SubjectSummary[];
  questions: QuestionSummary[];
  questionCache: Record<string, QuestionDetail>;
  progress: ProgressPayload;
  settings: StudySettings;
  lastVisitedQuestionId: string | null;
  questionTimers: Record<string, TimestampTimer>;
  pomodoroTimer: TimestampTimer;
  loadingSubjects: boolean;
  loadingQuestions: boolean;
  error: string | null;

  hydrateAll: () => Promise<void>;
  clearOnLogout: () => void;
  refreshSubjects: () => Promise<void>;
  fetchQuestionDetail: (id: string) => Promise<QuestionDetail | null>;
  setLastVisitedQuestion: (id: string) => void;

  markComplete: (id: string, seconds: number) => Promise<{ xpEarned: number; bonusEarned: number }>;
  toggleBookmark: (id: string) => Promise<boolean>;
  saveNotes: (id: string, notes: string) => Promise<void>;
  recordTimeSpent: (id: string, seconds: number) => Promise<void>;
  applyGameXpUpdate: (totalXp: number, level: number, dailyGameXp: number) => void;

  ensureQuestionTimer: (id: string, suggestedMinutes: number) => void;
  startQuestionTimer: (id: string, suggestedMinutes: number) => void;
  pauseQuestionTimer: (id: string) => void;
  resetQuestionTimer: (id: string, suggestedMinutes: number) => void;
  addMinutesToQuestionTimer: (id: string, minutes: number) => void;

  startPomodoro: () => void;
  pausePomodoro: () => void;
  resetPomodoro: () => void;

  updateSettings: (patch: Partial<StudySettings>) => void;
}

export const useStudyStore = create<StudyState>()(
  persist(
    (set, get) => ({
      subjects: [],
      questions: [],
      questionCache: {},
      progress: EMPTY_PROGRESS,
      settings: DEFAULT_SETTINGS,
      lastVisitedQuestionId: null,
      questionTimers: {},
      pomodoroTimer: createIdleTimer(DEFAULT_SETTINGS.breakIntervalMinutes),
      loadingSubjects: false,
      loadingQuestions: false,
      error: null,

      hydrateAll: async () => {
        const user = useAuthStore.getState().user;
        if (!user) {
          set({ subjects: [], questions: [], progress: EMPTY_PROGRESS });
          return;
        }

        set({ loadingSubjects: true, loadingQuestions: true, error: null });
        const online = await isBackendAvailable();

        if (!online) {
          const localProg = getLocalUserProgress(user.id);
          set({
            subjects: getLocalSubjects(localProg.completedIds),
            questions: queryLocalQuestions({}),
            progress: localProg,
            loadingSubjects: false,
            loadingQuestions: false,
          });
          return;
        }

        try {
          const [subjRes, qRes, progRes] = await Promise.all([
            api.getSubjects(),
            api.getQuestions(),
            api.getProgress(),
          ]);
          saveLocalUserProgress(user.id, progRes);
          set({
            subjects: subjRes.subjects,
            questions: qRes.questions,
            progress: progRes,
            loadingSubjects: false,
            loadingQuestions: false,
          });
        } catch (err) {
          const fallbackProg = getLocalUserProgress(user.id);
          set({
            subjects: getLocalSubjects(fallbackProg.completedIds),
            questions: queryLocalQuestions({}),
            progress: fallbackProg,
            loadingSubjects: false,
            loadingQuestions: false,
            error: err instanceof Error ? err.message : 'Failed to load study data',
          });
        }
      },

      clearOnLogout: () => {
        set({
          subjects: [],
          questions: [],
          progress: EMPTY_PROGRESS,
          lastVisitedQuestionId: null,
          questionTimers: {},
        });
      },

      refreshSubjects: async () => {
        const online = await isBackendAvailable();
        if (!online) {
          set((s) => ({ subjects: getLocalSubjects(s.progress.completedIds) }));
          return;
        }
        try {
          const res = await api.getSubjects();
          set({ subjects: res.subjects });
        } catch {
          // keep current subjects
        }
      },

      fetchQuestionDetail: async (id) => {
        const cached = get().questionCache[id];
        if (cached) return cached;

        const online = await isBackendAvailable();
        if (!online) {
          const local = getLocalQuestionById(id);
          if (local) {
            set((s) => ({ questionCache: { ...s.questionCache, [id]: local } }));
          }
          return local;
        }

        try {
          const res = await api.getQuestion(id);
          set((s) => ({
            questionCache: { ...s.questionCache, [id]: res.question },
          }));
          return res.question;
        } catch {
          return null;
        }
      },

      setLastVisitedQuestion: (id) => set({ lastVisitedQuestionId: id }),

      markComplete: async (id, seconds) => {
        const user = useAuthStore.getState().user;
        const online = await isBackendAvailable();
        if (online) {
          try {
            const res = await api.completeQuestion(id, seconds);
            if (user) saveLocalUserProgress(user.id, res.progress);
            set(() => ({
              progress: res.progress,
              subjects: getLocalSubjects(res.progress.completedIds),
            }));
            void get().refreshSubjects();
            return { xpEarned: res.xpEarned, bonusEarned: res.bonusEarned };
          } catch {
            // Fall through to offline mirror update if network fails
          }
        }

        const q = getLocalQuestionById(id);
        const state = get();
        const already = state.progress.completedIds.includes(id);
        const xpEarned = already ? 0 : 15;
        const bonusEarned =
          !already && q && seconds > 0 && seconds <= q.suggestedMinutes * 60 ? 10 : 0;
        const newXp = state.progress.xp + xpEarned + bonusEarned;
        const today = new Date().toISOString().slice(0, 10);
        const completedIds = already
          ? state.progress.completedIds
          : [...state.progress.completedIds, id];
        const prevSec = state.progress.timeSpentByQuestion[id] ?? 0;
        const nextSec = Math.max(prevSec, seconds);
        const existingDays = [...state.progress.studyDays];
        const dayIdx = existingDays.findIndex((d) => d.date === today);
        if (dayIdx >= 0) {
          existingDays[dayIdx] = {
            ...existingDays[dayIdx],
            secondsStudied: existingDays[dayIdx].secondsStudied + Math.max(0, nextSec - prevSec),
            questionsCompleted: existingDays[dayIdx].questionsCompleted + (already ? 0 : 1),
          };
        } else {
          existingDays.push({
            date: today,
            secondsStudied: nextSec,
            questionsCompleted: already ? 0 : 1,
            gameXpEarned: state.progress.dailyGameXp,
          });
        }

        const nextProgress: ProgressPayload = {
          ...state.progress,
          completedIds,
          timeSpentByQuestion: { ...state.progress.timeSpentByQuestion, [id]: nextSec },
          xp: newXp,
          level: Math.max(1, Math.floor(newXp / 100) + 1),
          streak: Math.max(1, state.progress.streak),
          lastStudiedAt: new Date().toISOString(),
          studyDays: existingDays,
        };
        if (user) saveLocalUserProgress(user.id, nextProgress);
        set({
          progress: nextProgress,
          subjects: getLocalSubjects(completedIds),
        });
        return { xpEarned, bonusEarned };
      },

      toggleBookmark: async (id) => {
        const user = useAuthStore.getState().user;
        const current = get().progress.bookmarks.includes(id);
        const nextOn = !current;
        set((s) => {
          const nextProg = {
            ...s.progress,
            bookmarks: nextOn
              ? [...s.progress.bookmarks, id]
              : s.progress.bookmarks.filter((b) => b !== id),
          };
          if (user) saveLocalUserProgress(user.id, nextProg);
          return { progress: nextProg };
        });

        const online = await isBackendAvailable();
        if (online) {
          try {
            await api.toggleBookmark(id, nextOn);
          } catch {
            // kept in local mirror
          }
        }
        return nextOn;
      },

      saveNotes: async (id, notes) => {
        const user = useAuthStore.getState().user;
        set((s) => {
          const nextProg = {
            ...s.progress,
            notesByQuestion: { ...s.progress.notesByQuestion, [id]: notes },
          };
          if (user) saveLocalUserProgress(user.id, nextProg);
          return { progress: nextProg };
        });
        const online = await isBackendAvailable();
        if (online) {
          try {
            await api.saveNotes(id, notes);
          } catch {
            // kept in local mirror
          }
        }
      },

      recordTimeSpent: async (id, seconds) => {
        const user = useAuthStore.getState().user;
        set((s) => {
          const nextProg = {
            ...s.progress,
            timeSpentByQuestion: {
              ...s.progress.timeSpentByQuestion,
              [id]: Math.max(s.progress.timeSpentByQuestion[id] ?? 0, seconds),
            },
          };
          if (user) saveLocalUserProgress(user.id, nextProg);
          return { progress: nextProg };
        });
        const online = await isBackendAvailable();
        if (online) {
          try {
            await api.saveTime(id, seconds);
          } catch {
            // kept in local mirror
          }
        }
      },

      applyGameXpUpdate: (totalXp, level, dailyGameXp) =>
        set((s) => {
          const user = useAuthStore.getState().user;
          const nextProg = {
            ...s.progress,
            xp: totalXp,
            level,
            dailyGameXp,
          };
          if (user) saveLocalUserProgress(user.id, nextProg);
          return { progress: nextProg };
        }),

      ensureQuestionTimer: (id, suggestedMinutes) => {
        if (get().questionTimers[id]) return;
        set((s) => ({
          questionTimers: {
            ...s.questionTimers,
            [id]: createIdleTimer(suggestedMinutes),
          },
        }));
      },

      startQuestionTimer: (id, suggestedMinutes) => {
        const existing = get().questionTimers[id] ?? createIdleTimer(suggestedMinutes);
        if (existing.status === 'running') return;
        set((s) => ({
          questionTimers: {
            ...s.questionTimers,
            [id]: {
              ...existing,
              status: 'running',
              anchorMs: Date.now(),
            },
          },
        }));
      },

      pauseQuestionTimer: (id) => {
        const existing = get().questionTimers[id];
        if (!existing || existing.status !== 'running') return;
        const elapsed = getTimerElapsedMs(existing, Date.now());
        set((s) => ({
          questionTimers: {
            ...s.questionTimers,
            [id]: {
              ...existing,
              status: 'paused',
              elapsedBeforeAnchorMs: elapsed,
              anchorMs: null,
            },
          },
        }));
      },

      resetQuestionTimer: (id, suggestedMinutes) => {
        set((s) => ({
          questionTimers: {
            ...s.questionTimers,
            [id]: createIdleTimer(suggestedMinutes),
          },
        }));
      },

      addMinutesToQuestionTimer: (id, minutes) => {
        const existing = get().questionTimers[id];
        if (!existing) return;
        set((s) => ({
          questionTimers: {
            ...s.questionTimers,
            [id]: {
              ...existing,
              durationSeconds: existing.durationSeconds + minutes * 60,
            },
          },
        }));
      },

      startPomodoro: () => {
        const cur = get().pomodoroTimer;
        if (cur.status === 'running') return;
        set({
          pomodoroTimer: {
            ...cur,
            status: 'running',
            anchorMs: Date.now(),
          },
        });
      },

      pausePomodoro: () => {
        const cur = get().pomodoroTimer;
        if (cur.status !== 'running') return;
        set({
          pomodoroTimer: {
            ...cur,
            status: 'paused',
            elapsedBeforeAnchorMs: getTimerElapsedMs(cur, Date.now()),
            anchorMs: null,
          },
        });
      },

      resetPomodoro: () => {
        const mins = get().settings.breakIntervalMinutes;
        set({ pomodoroTimer: createIdleTimer(mins) });
      },

      updateSettings: (patch) =>
        set((s) => {
          const next = { ...s.settings, ...patch };
          const shouldResetPomodoro =
            patch.breakIntervalMinutes !== undefined &&
            patch.breakIntervalMinutes !== s.settings.breakIntervalMinutes &&
            s.pomodoroTimer.status === 'idle';

          return {
            settings: next,
            pomodoroTimer: shouldResetPomodoro
              ? createIdleTimer(next.breakIntervalMinutes)
              : s.pomodoroTimer,
          };
        }),
    }),
    {
      name: 'studyquest-storage-v2',
      partialize: (state) => ({
        settings: state.settings,
        lastVisitedQuestionId: state.lastVisitedQuestionId,
        questionTimers: state.questionTimers,
        pomodoroTimer: state.pomodoroTimer,
      }),
    },
  ),
);
