import bankJson from '../../../data/questions.json';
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

interface RawBank {
  meta: { title: string; total: number; marksPerQuestion: number };
  subjects: Array<{ name: string; count: number }>;
  questions: QuestionDetail[];
}

const bank = bankJson as RawBank;

export const LOCAL_QUESTIONS: QuestionDetail[] = bank.questions;
export const LOCAL_SUBJECTS = bank.subjects;

const LOCAL_LEADERBOARD_KEY = 'sq_local_leaderboard_v2';
const LOCAL_USERS_KEY = 'sq_static_users_v1';
const LOCAL_SESSION_KEY = 'sq_static_session_v1';
const LOCAL_PROGRESS_PREFIX = 'sq_static_progress_v1_';

interface StoredLocalUser extends UserProfile {
  password: string;
}

function getLocalUsersMap(): StoredLocalUser[] {
  try {
    const raw = localStorage.getItem(LOCAL_USERS_KEY);
    const list: StoredLocalUser[] = raw ? (JSON.parse(raw) as StoredLocalUser[]) : [];
    if (!list.some((u) => u.email === 'admin@studyquest.local')) {
      list.push({
        id: 'adm_local',
        name: 'StudyQuest Admin',
        email: 'admin@studyquest.local',
        password: 'Admin1234',
        college: 'System',
        semester: 'Admin',
        role: 'admin',
        createdAt: new Date().toISOString(),
        lastLoginAt: null,
      });
      localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(list));
    }
    return list;
  } catch {
    return [];
  }
}

function stripPassword(u: StoredLocalUser): UserProfile {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    college: u.college,
    semester: u.semester,
    role: u.role,
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt,
  };
}

export function localRegister(payload: {
  name: string;
  email: string;
  password: string;
  college?: string;
  semester?: string;
}): UserProfile {
  const email = payload.email.trim().toLowerCase();
  const users = getLocalUsersMap();
  if (users.some((u) => u.email === email)) {
    throw new Error('An account with this email already exists.');
  }
  const now = new Date().toISOString();
  const created: StoredLocalUser = {
    id: `usr_${Date.now()}`,
    name: payload.name.trim(),
    email,
    password: payload.password,
    college: payload.college?.trim() ?? '',
    semester: payload.semester?.trim() ?? '',
    role: 'student',
    createdAt: now,
    lastLoginAt: now,
  };
  users.push(created);
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  localStorage.setItem(LOCAL_SESSION_KEY, created.id);
  return stripPassword(created);
}

export function localLogin(payload: { email: string; password: string }): UserProfile {
  const email = payload.email.trim().toLowerCase();
  const users = getLocalUsersMap();
  const found = users.find((u) => u.email === email && u.password === payload.password);
  if (!found) {
    throw new Error('Invalid email or password');
  }
  found.lastLoginAt = new Date().toISOString();
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  localStorage.setItem(LOCAL_SESSION_KEY, found.id);
  return stripPassword(found);
}

export function localMe(): UserProfile | null {
  try {
    const id = localStorage.getItem(LOCAL_SESSION_KEY);
    if (!id) return null;
    const found = getLocalUsersMap().find((u) => u.id === id);
    if (!found) return null;
    return stripPassword(found);
  } catch {
    return null;
  }
}

export function localLogout(): void {
  try {
    localStorage.removeItem(LOCAL_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function getLocalUserProgress(userId: string): ProgressPayload {
  try {
    const raw = localStorage.getItem(`${LOCAL_PROGRESS_PREFIX}${userId}`);
    return raw ? (JSON.parse(raw) as ProgressPayload) : EMPTY_PROGRESS;
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function saveLocalUserProgress(userId: string, progress: ProgressPayload): void {
  try {
    localStorage.setItem(`${LOCAL_PROGRESS_PREFIX}${userId}`, JSON.stringify(progress));
  } catch {
    // ignore
  }
}

export function getLocalAdminUsers(): AdminUserRow[] {
  return getLocalUsersMap().map((u) => {
    const prog = getLocalUserProgress(u.id);
    return {
      ...stripPassword(u),
      questionsCompleted: prog.completedIds.length,
      xp: prog.xp,
      streak: prog.streak,
    };
  });
}

export function getLocalSubjects(completedIds: string[]): SubjectSummary[] {
  const completedSet = new Set(completedIds);
  return LOCAL_SUBJECTS.map((s) => ({
    name: s.name,
    count: s.count,
    completedCount: LOCAL_QUESTIONS.filter(
      (q) => q.subject === s.name && completedSet.has(q.id),
    ).length,
  }));
}

export function queryLocalQuestions(params: {
  subject?: string;
  type?: string;
  q?: string;
}): QuestionSummary[] {
  const query = (params.q ?? '').trim().toLowerCase();
  return LOCAL_QUESTIONS.filter((item) => {
    if (params.subject && item.subject !== params.subject) return false;
    if (params.type && item.type !== params.type) return false;
    if (
      query &&
      !item.title.toLowerCase().includes(query) &&
      !item.question.toLowerCase().includes(query) &&
      !item.subject.toLowerCase().includes(query)
    ) {
      return false;
    }
    return true;
  }).map(({ answerMarkdown: _omit, ...rest }) => rest);
}

export function getLocalQuestionById(id: string): QuestionDetail | null {
  return LOCAL_QUESTIONS.find((q) => q.id === id) ?? null;
}

export function saveLocalLeaderboardScore(
  game: GameId,
  score: number,
  userId: string,
  userName: string,
): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_LEADERBOARD_KEY);
    const list: LeaderboardEntry[] = raw ? (JSON.parse(raw) as LeaderboardEntry[]) : [];
    list.push({
      id: Date.now(),
      game,
      score,
      userId,
      name: userName,
      createdAt: new Date().toISOString(),
    });
    const sorted = list.sort((a, b) => b.score - a.score).slice(0, 100);
    localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(sorted));
    return sorted;
  } catch {
    return [];
  }
}

export function getLocalLeaderboard(
  game?: string,
  userId?: string,
): {
  entries: LeaderboardEntry[];
  personalBests: Record<string, number>;
} {
  try {
    const raw = localStorage.getItem(LOCAL_LEADERBOARD_KEY);
    const list: LeaderboardEntry[] = raw ? (JSON.parse(raw) as LeaderboardEntry[]) : [];
    const personalBests: Record<string, number> = {};
    for (const item of list) {
      if (!userId || item.userId === userId) {
        personalBests[item.game] = Math.max(personalBests[item.game] ?? 0, item.score);
      }
    }
    const filtered = game ? list.filter((e) => e.game === game) : list;
    return { entries: filtered.slice(0, 15), personalBests };
  } catch {
    return { entries: [], personalBests: {} };
  }
}

export const EMPTY_PROGRESS: ProgressPayload = {
  completedIds: [],
  bookmarks: [],
  timeSpentByQuestion: {},
  notesByQuestion: {},
  xp: 0,
  level: 1,
  streak: 0,
  lastStudiedAt: null,
  dailyGameXp: 0,
  studyDays: [],
};
