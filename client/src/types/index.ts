export type QuestionType = 'descriptive' | 'coding';

export interface SubjectSummary {
  name: string;
  count: number;
  completedCount: number;
}

export interface QuestionSummary {
  id: string;
  subject: string;
  type: QuestionType;
  marks: number;
  suggestedMinutes: number;
  title: string;
  question: string;
  needsSyllabusCheck: boolean;
  language: string | null;
}

export interface QuestionDetail extends QuestionSummary {
  answerMarkdown: string;
}

export interface StudyDayLog {
  date: string;
  secondsStudied: number;
  questionsCompleted: number;
  gameXpEarned: number;
}

export interface ProgressPayload {
  completedIds: string[];
  bookmarks: string[];
  timeSpentByQuestion: Record<string, number>;
  notesByQuestion: Record<string, string>;
  xp: number;
  level: number;
  streak: number;
  lastStudiedAt: string | null;
  dailyGameXp: number;
  studyDays: StudyDayLog[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  college: string;
  semester: string;
  role: 'student' | 'admin';
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AdminUserRow extends UserProfile {
  questionsCompleted: number;
  xp: number;
  streak: number;
}

export type GameId =
  | 'snake'
  | '2048'
  | 'memory'
  | 'typing'
  | 'bug-dodger'
  | 'block-stack'
  | 'quiz-blitz';

export interface LeaderboardEntry {
  id: number;
  game: string;
  score: number;
  userId: string;
  name: string;
  createdAt: string;
}

export interface StudySettings {
  theme: 'dark' | 'light';
  reduceMotion: boolean;
  soundEnabled: boolean;
  fontSize: 'sm' | 'md' | 'lg';
  breakIntervalMinutes: number;
  highContrastCode: boolean;
}

export interface TimestampTimer {
  status: 'idle' | 'running' | 'paused';
  durationSeconds: number;
  elapsedBeforeAnchorMs: number;
  anchorMs: number | null;
}
