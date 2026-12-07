import bankJson from '../../../data/questions.json';
import type {
  GameId,
  LeaderboardEntry,
  ProgressPayload,
  QuestionDetail,
  QuestionSummary,
  SubjectSummary,
} from '../types';

interface RawBank {
  meta: { title: string; total: number; marksPerQuestion: number };
  subjects: Array<{ name: string; count: number }>;
  questions: QuestionDetail[];
}

const bank = bankJson as RawBank;

export const LOCAL_QUESTIONS: QuestionDetail[] = bank.questions;
export const LOCAL_SUBJECTS = bank.subjects;

const LOCAL_LEADERBOARD_KEY = 'sq_local_leaderboard_v1';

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
  userName: string,
): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_LEADERBOARD_KEY);
    const list: LeaderboardEntry[] = raw ? (JSON.parse(raw) as LeaderboardEntry[]) : [];
    list.push({
      id: Date.now(),
      game,
      score,
      userId: 'local',
      name: userName,
      isGuest: true,
      createdAt: new Date().toISOString(),
    });
    const sorted = list.sort((a, b) => b.score - a.score).slice(0, 100);
    localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(sorted));
    return sorted;
  } catch {
    return [];
  }
}

export function getLocalLeaderboard(game?: string): {
  entries: LeaderboardEntry[];
  personalBests: Record<string, number>;
} {
  try {
    const raw = localStorage.getItem(LOCAL_LEADERBOARD_KEY);
    const list: LeaderboardEntry[] = raw ? (JSON.parse(raw) as LeaderboardEntry[]) : [];
    const personalBests: Record<string, number> = {};
    for (const item of list) {
      personalBests[item.game] = Math.max(personalBests[item.game] ?? 0, item.score);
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
