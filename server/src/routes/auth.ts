import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import { Router } from 'express';
import type Database from 'better-sqlite3';
import { z } from 'zod';
import { env } from '../config/env.js';
import {
  GUEST_COOKIE_NAME,
  createGuestUser,
  ensureUserStats,
  signAuthToken,
} from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validate.js';

const registerSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(6).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

export function createAuthRouter(
  db: Database.Database,
  requireAuth: ReturnType<typeof import('../middleware/auth.js').createAuthMiddleware>['requireAuth'],
): Router {
  const router = Router();

  router.post('/register', validateBody(registerSchema), async (req, res, next) => {
    try {
      const { name, email, password } = req.body as z.infer<typeof registerSchema>;
      const existing = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email);
      if (existing) {
        throw new HttpError(409, 'Email is already registered');
      }

      const id = `usr_${crypto.randomUUID()}`;
      const passwordHash = await bcrypt.hash(password, 10);

      db.prepare(
        `INSERT INTO users (id, name, email, password_hash, is_guest) VALUES (?, ?, ?, ?, 0)`,
      ).run(id, name, email, passwordHash);
      ensureUserStats(db, id);

      const token = signAuthToken(id);
      res.status(201).json({
        token,
        user: { id, name, email, isGuest: false },
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', validateBody(loginSchema), async (req, res, next) => {
    try {
      const { email, password } = req.body as z.infer<typeof loginSchema>;
      const row = db
        .prepare(`SELECT id, name, email, password_hash FROM users WHERE email = ? AND is_guest = 0`)
        .get(email) as
        | { id: string; name: string; email: string; password_hash: string }
        | undefined;

      if (!row || !(await bcrypt.compare(password, row.password_hash))) {
        throw new HttpError(401, 'Invalid email or password');
      }

      ensureUserStats(db, row.id);
      const token = signAuthToken(row.id);
      res.status(200).json({
        token,
        user: { id: row.id, name: row.name, email: row.email, isGuest: false },
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/guest', (req, res) => {
    const existingGuestId = req.cookies?.[GUEST_COOKIE_NAME] as string | undefined;
    if (existingGuestId) {
      const existing = db
        .prepare(`SELECT id, name, email, is_guest FROM users WHERE id = ? AND is_guest = 1`)
        .get(existingGuestId) as
        | { id: string; name: string; email: string | null; is_guest: number }
        | undefined;
      if (existing) {
        ensureUserStats(db, existing.id);
        res.status(200).json({
          user: { id: existing.id, name: existing.name, email: null, isGuest: true },
        });
        return;
      }
    }

    const guest = createGuestUser(db);
    res.cookie(GUEST_COOKIE_NAME, guest.id, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.NODE_ENV === 'production',
      maxAge: 365 * 24 * 60 * 60 * 1000,
    });
    res.status(201).json({ user: guest });
  });

  router.post('/logout', (_req, res) => {
    res.clearCookie(GUEST_COOKIE_NAME);
    res.status(200).json({ ok: true });
  });

  router.get('/me', requireAuth, (req, res) => {
    res.status(200).json({ user: req.user });
  });

  return router;
}
