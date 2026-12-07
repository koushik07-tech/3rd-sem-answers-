import { Router } from 'express';
import type Database from 'better-sqlite3';
import { z } from 'zod';
import { ensureUserStats } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { DAILY_GAME_XP_CAP, calculateLevel, getTodayUtcDate } from '../utils/xp.js';

export const GAME_IDS = [
  'snake',
  '2048',
  'memory',
  'typing',
  'bug-dodger',
  'block-stack',
  'quiz-blitz',
] as const;

const scoreSchema = z.object({
  game: z.enum(GAME_IDS),
  score: z.number().int().min(0).max(1_000_000),
});

export function createGamesRouter(
  db: Database.Database,
  requireAuth: ReturnType<typeof import('../middleware/auth.js').createAuthMiddleware>['requireAuth'],
) {
  const scoresRouter = Router();
  const leaderboardRouter = Router();

  scoresRouter.post('/', requireAuth, validateBody(scoreSchema), (req, res) => {
    const userId = req.user!.id;
    const { game, score } = req.body as z.infer<typeof scoreSchema>;
    const today = getTodayUtcDate();

    const rawXp = score > 0 ? Math.min(15, Math.max(2, Math.floor(score / 15) + 2)) : 0;

    let xpAwarded = 0;
    let totalXp = 0;
    let level = 1;
    let dailyUsed = 0;
    let scoreId = 0;

    db.transaction(() => {
      ensureUserStats(db, userId);

      const logRow = db
        .prepare(`SELECT game_xp_earned FROM study_logs WHERE user_id = ? AND study_date = ?`)
        .get(userId, today) as { game_xp_earned: number } | undefined;

      const earnedToday = logRow?.game_xp_earned ?? 0;
      const remaining = Math.max(0, DAILY_GAME_XP_CAP - earnedToday);
      xpAwarded = Math.min(rawXp, remaining);
      dailyUsed = earnedToday + xpAwarded;

      const insertRes = db
        .prepare(`INSERT INTO game_scores (user_id, game, score, xp_awarded) VALUES (?, ?, ?, ?)`)
        .run(userId, game, score, xpAwarded);
      scoreId = Number(insertRes.lastInsertRowid);

      const stats = db
        .prepare(`SELECT xp FROM user_stats WHERE user_id = ?`)
        .get(userId) as { xp: number };
      totalXp = stats.xp + xpAwarded;
      level = calculateLevel(totalXp);

      db.prepare(`UPDATE user_stats SET xp = ?, level = ? WHERE user_id = ?`).run(
        totalXp,
        level,
        userId,
      );

      db.prepare(
        `INSERT INTO study_logs (user_id, study_date, seconds_studied, questions_completed, game_xp_earned)
         VALUES (?, ?, 0, 0, ?)
         ON CONFLICT(user_id, study_date) DO UPDATE SET
           game_xp_earned = study_logs.game_xp_earned + excluded.game_xp_earned`,
      ).run(userId, today, xpAwarded);
    })();

    res.status(201).json({
      id: scoreId,
      game,
      score,
      xpAwarded,
      dailyGameXp: dailyUsed,
      dailyGameXpCap: DAILY_GAME_XP_CAP,
      totalXp,
      level,
    });
  });

  leaderboardRouter.get('/', (req, res) => {
    const game = typeof req.query.game === 'string' ? req.query.game.trim() : '';
    const isValidGame = (GAME_IDS as readonly string[]).includes(game);

    const rows = isValidGame
      ? (db
          .prepare(
            `SELECT gs.id, gs.game, MAX(gs.score) AS score, gs.created_at, u.id AS userId, u.name, u.is_guest AS isGuest
             FROM game_scores gs
             JOIN users u ON u.id = gs.user_id
             WHERE gs.game = ?
             GROUP BY gs.user_id, gs.game
             ORDER BY score DESC, gs.created_at ASC
             LIMIT 15`,
          )
          .all(game) as Array<{
          id: number;
          game: string;
          score: number;
          created_at: string;
          userId: string;
          name: string;
          isGuest: number;
        }>)
      : (db
          .prepare(
            `SELECT gs.id, gs.game, MAX(gs.score) AS score, gs.created_at, u.id AS userId, u.name, u.is_guest AS isGuest
             FROM game_scores gs
             JOIN users u ON u.id = gs.user_id
             GROUP BY gs.user_id, gs.game
             ORDER BY gs.game ASC, score DESC
             LIMIT 50`,
          )
          .all() as Array<{
          id: number;
          game: string;
          score: number;
          created_at: string;
          userId: string;
          name: string;
          isGuest: number;
        }>);

    let personalBests: Record<string, number> = {};
    if (req.user) {
      const bestRows = db
        .prepare(
          `SELECT game, MAX(score) AS bestScore FROM game_scores WHERE user_id = ? GROUP BY game`,
        )
        .all(req.user.id) as Array<{ game: string; bestScore: number }>;
      personalBests = Object.fromEntries(bestRows.map((r) => [r.game, r.bestScore]));
    }

    res.status(200).json({
      entries: rows.map((r) => ({
        id: r.id,
        game: r.game,
        score: r.score,
        userId: r.userId,
        name: r.name,
        isGuest: r.isGuest === 1,
        createdAt: r.created_at,
      })),
      personalBests,
    });
  });

  return { scoresRouter, leaderboardRouter };
}
