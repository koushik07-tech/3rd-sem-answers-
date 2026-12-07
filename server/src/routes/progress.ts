import { Router } from 'express';
import type Database from 'better-sqlite3';
import { z } from 'zod';
import { ensureUserStats } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validate.js';
import {
  QUESTION_BASE_XP,
  QUESTION_SPEED_BONUS_XP,
  calculateLevel,
  computeNextStreak,
  getTodayUtcDate,
} from '../utils/xp.js';

const completeSchema = z.object({
  id: z.string().min(1),
  seconds: z.number().int().min(0).max(86400).default(0),
});

const bookmarkSchema = z.object({
  id: z.string().min(1),
  on: z.boolean(),
});

const timeSchema = z.object({
  id: z.string().min(1),
  seconds: z.number().int().min(0).max(86400),
});

const notesSchema = z.object({
  id: z.string().min(1),
  notes: z.string().max(20000),
});

export function buildProgressPayload(db: Database.Database, userId: string) {
  ensureUserStats(db, userId);

  const progressRows = db
    .prepare(
      `SELECT question_id, completed, time_spent_seconds, bookmarked, notes
       FROM user_progress
       WHERE user_id = ?`,
    )
    .all(userId) as Array<{
    question_id: string;
    completed: number;
    time_spent_seconds: number;
    bookmarked: number;
    notes: string;
  }>;

  const stats = db
    .prepare(`SELECT xp, level, streak, last_studied_at FROM user_stats WHERE user_id = ?`)
    .get(userId) as {
    xp: number;
    level: number;
    streak: number;
    last_studied_at: string | null;
  };

  const studyLogs = db
    .prepare(
      `SELECT study_date, seconds_studied, questions_completed, game_xp_earned
       FROM study_logs
       WHERE user_id = ?
       ORDER BY study_date ASC`,
    )
    .all(userId) as Array<{
    study_date: string;
    seconds_studied: number;
    questions_completed: number;
    game_xp_earned: number;
  }>;

  const completedIds: string[] = [];
  const bookmarks: string[] = [];
  const timeSpentByQuestion: Record<string, number> = {};
  const notesByQuestion: Record<string, string> = {};

  for (const row of progressRows) {
    if (row.completed === 1) completedIds.push(row.question_id);
    if (row.bookmarked === 1) bookmarks.push(row.question_id);
    if (row.time_spent_seconds > 0) timeSpentByQuestion[row.question_id] = row.time_spent_seconds;
    if (row.notes) notesByQuestion[row.question_id] = row.notes;
  }

  const today = getTodayUtcDate();
  const todayLog = studyLogs.find((l) => l.study_date === today);

  return {
    completedIds,
    bookmarks,
    timeSpentByQuestion,
    notesByQuestion,
    xp: stats.xp,
    level: stats.level,
    streak: stats.streak,
    lastStudiedAt: stats.last_studied_at,
    dailyGameXp: todayLog?.game_xp_earned ?? 0,
    studyDays: studyLogs.map((l) => ({
      date: l.study_date,
      secondsStudied: l.seconds_studied,
      questionsCompleted: l.questions_completed,
      gameXpEarned: l.game_xp_earned,
    })),
  };
}

export function createProgressRouter(
  db: Database.Database,
  requireAuth: ReturnType<typeof import('../middleware/auth.js').createAuthMiddleware>['requireAuth'],
): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/', (req, res) => {
    const payload = buildProgressPayload(db, req.user!.id);
    res.status(200).json(payload);
  });

  router.post('/complete', validateBody(completeSchema), (req, res, next) => {
    const userId = req.user!.id;
    const { id, seconds } = req.body as z.infer<typeof completeSchema>;

    const question = db
      .prepare(`SELECT id, suggested_minutes FROM questions WHERE id = ?`)
      .get(id) as { id: string; suggested_minutes: number } | undefined;

    if (!question) {
      next(new HttpError(404, 'Question not found'));
      return;
    }

    const nowIso = new Date().toISOString();
    const today = getTodayUtcDate();

    let xpEarned = 0;
    let bonusEarned = 0;

    const tx = db.transaction(() => {
      ensureUserStats(db, userId);

      const existing = db
        .prepare(
          `SELECT completed, time_spent_seconds FROM user_progress WHERE user_id = ? AND question_id = ?`,
        )
        .get(userId, id) as { completed: number; time_spent_seconds: number } | undefined;

      const prevSeconds = existing?.time_spent_seconds ?? 0;
      const nextSeconds = Math.max(prevSeconds, seconds);
      const deltaSeconds = Math.max(0, nextSeconds - prevSeconds);
      const alreadyCompleted = existing?.completed === 1;

      db.prepare(
        `INSERT INTO user_progress (user_id, question_id, completed, completed_at, time_spent_seconds, updated_at)
         VALUES (?, ?, 1, ?, ?, ?)
         ON CONFLICT(user_id, question_id) DO UPDATE SET
           completed = 1,
           completed_at = COALESCE(user_progress.completed_at, excluded.completed_at),
           time_spent_seconds = MAX(user_progress.time_spent_seconds, excluded.time_spent_seconds),
           updated_at = excluded.updated_at`,
      ).run(userId, id, nowIso, nextSeconds, nowIso);

      const stats = db
        .prepare(`SELECT xp, streak, last_studied_at FROM user_stats WHERE user_id = ?`)
        .get(userId) as { xp: number; streak: number; last_studied_at: string | null };

      const nextStreak = computeNextStreak(stats.streak, stats.last_studied_at);

      if (!alreadyCompleted) {
        xpEarned = QUESTION_BASE_XP;
        if (seconds > 0 && seconds <= question.suggested_minutes * 60) {
          bonusEarned = QUESTION_SPEED_BONUS_XP;
        }
      }

      const newXp = stats.xp + xpEarned + bonusEarned;
      const newLevel = calculateLevel(newXp);

      db.prepare(
        `UPDATE user_stats SET xp = ?, level = ?, streak = ?, last_studied_at = ? WHERE user_id = ?`,
      ).run(newXp, newLevel, nextStreak, nowIso, userId);

      db.prepare(
        `INSERT INTO study_logs (user_id, study_date, seconds_studied, questions_completed, game_xp_earned)
         VALUES (?, ?, ?, ?, 0)
         ON CONFLICT(user_id, study_date) DO UPDATE SET
           seconds_studied = study_logs.seconds_studied + excluded.seconds_studied,
           questions_completed = study_logs.questions_completed + excluded.questions_completed`,
      ).run(userId, today, deltaSeconds, alreadyCompleted ? 0 : 1);
    });

    tx();
    const progress = buildProgressPayload(db, userId);
    res.status(200).json({ id, completed: true, xpEarned, bonusEarned, progress });
  });

  router.post('/bookmark', validateBody(bookmarkSchema), (req, res, next) => {
    const userId = req.user!.id;
    const { id, on } = req.body as z.infer<typeof bookmarkSchema>;

    const question = db.prepare(`SELECT id FROM questions WHERE id = ?`).get(id);
    if (!question) {
      next(new HttpError(404, 'Question not found'));
      return;
    }

    const nowIso = new Date().toISOString();
    db.prepare(
      `INSERT INTO user_progress (user_id, question_id, bookmarked, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, question_id) DO UPDATE SET
         bookmarked = excluded.bookmarked,
         updated_at = excluded.updated_at`,
    ).run(userId, id, on ? 1 : 0, nowIso);

    res.status(200).json({ id, bookmarked: on });
  });

  router.post('/time', validateBody(timeSchema), (req, res, next) => {
    const userId = req.user!.id;
    const { id, seconds } = req.body as z.infer<typeof timeSchema>;

    const question = db.prepare(`SELECT id FROM questions WHERE id = ?`).get(id);
    if (!question) {
      next(new HttpError(404, 'Question not found'));
      return;
    }

    const nowIso = new Date().toISOString();
    const today = getTodayUtcDate();

    db.transaction(() => {
      ensureUserStats(db, userId);
      const existing = db
        .prepare(`SELECT time_spent_seconds FROM user_progress WHERE user_id = ? AND question_id = ?`)
        .get(userId, id) as { time_spent_seconds: number } | undefined;

      const prevSeconds = existing?.time_spent_seconds ?? 0;
      const nextSeconds = Math.max(prevSeconds, seconds);
      const deltaSeconds = Math.max(0, nextSeconds - prevSeconds);

      db.prepare(
        `INSERT INTO user_progress (user_id, question_id, time_spent_seconds, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(user_id, question_id) DO UPDATE SET
           time_spent_seconds = MAX(user_progress.time_spent_seconds, excluded.time_spent_seconds),
           updated_at = excluded.updated_at`,
      ).run(userId, id, nextSeconds, nowIso);

      if (deltaSeconds > 0) {
        const stats = db
          .prepare(`SELECT streak, last_studied_at FROM user_stats WHERE user_id = ?`)
          .get(userId) as { streak: number; last_studied_at: string | null };
        const nextStreak = computeNextStreak(stats.streak, stats.last_studied_at);
        db.prepare(`UPDATE user_stats SET streak = ?, last_studied_at = ? WHERE user_id = ?`).run(
          nextStreak,
          nowIso,
          userId,
        );
        db.prepare(
          `INSERT INTO study_logs (user_id, study_date, seconds_studied, questions_completed, game_xp_earned)
           VALUES (?, ?, ?, 0, 0)
           ON CONFLICT(user_id, study_date) DO UPDATE SET
             seconds_studied = study_logs.seconds_studied + excluded.seconds_studied`,
        ).run(userId, today, deltaSeconds);
      }
    })();

    res.status(200).json({ id, seconds });
  });

  router.post('/notes', validateBody(notesSchema), (req, res, next) => {
    const userId = req.user!.id;
    const { id, notes } = req.body as z.infer<typeof notesSchema>;

    const question = db.prepare(`SELECT id FROM questions WHERE id = ?`).get(id);
    if (!question) {
      next(new HttpError(404, 'Question not found'));
      return;
    }

    const nowIso = new Date().toISOString();
    db.prepare(
      `INSERT INTO user_progress (user_id, question_id, notes, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, question_id) DO UPDATE SET
         notes = excluded.notes,
         updated_at = excluded.updated_at`,
    ).run(userId, id, notes, nowIso);

    res.status(200).json({ id, notes });
  });

  return router;
}
