import { Router } from 'express';
import type Database from 'better-sqlite3';

export function createAdminRouter(db: Database.Database): Router {
  const router = Router();

  router.get('/users', (_req, res) => {
    const rows = db
      .prepare(
        `SELECT
           u.id,
           u.name,
           u.email,
           u.college,
           u.semester,
           u.role,
           u.created_at AS createdAt,
           u.last_login_at AS lastLoginAt,
           COALESCE(SUM(CASE WHEN up.completed = 1 THEN 1 ELSE 0 END), 0) AS questionsCompleted,
           COALESCE(us.xp, 0) AS xp,
           COALESCE(us.streak, 0) AS streak
         FROM users u
         LEFT JOIN user_progress up ON up.user_id = u.id
         LEFT JOIN user_stats us ON us.user_id = u.id
         GROUP BY u.id
         ORDER BY u.created_at DESC`,
      )
      .all() as Array<{
      id: string;
      name: string;
      email: string;
      college: string;
      semester: string;
      role: 'student' | 'admin';
      createdAt: string;
      lastLoginAt: string | null;
      questionsCompleted: number;
      xp: number;
      streak: number;
    }>;

    res.status(200).json({ users: rows, total: rows.length });
  });

  return router;
}
