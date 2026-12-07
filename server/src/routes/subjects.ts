import { Router } from 'express';
import type Database from 'better-sqlite3';

export function createSubjectsRouter(db: Database.Database): Router {
  const router = Router();

  router.get('/', (req, res) => {
    const userId = req.user?.id ?? null;

    const rows = db
      .prepare(
        `SELECT
           s.name,
           s.count,
           COALESCE(SUM(CASE WHEN up.completed = 1 THEN 1 ELSE 0 END), 0) AS completedCount
         FROM subjects s
         LEFT JOIN questions q ON q.subject = s.name
         LEFT JOIN user_progress up ON up.question_id = q.id AND up.user_id = ?
         GROUP BY s.name, s.count, s.sort_order
         ORDER BY s.sort_order ASC`,
      )
      .all(userId) as Array<{ name: string; count: number; completedCount: number }>;

    res.status(200).json({ subjects: rows });
  });

  return router;
}
