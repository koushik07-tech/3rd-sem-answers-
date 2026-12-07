import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import type Database from 'better-sqlite3';
import { z } from 'zod';
import { env } from '../config/env.js';
import { BCRYPT_COST } from '../db/seed.js';
import {
  clearAuthCookie,
  ensureUserStats,
  setAuthCookie,
  signAuthToken,
  type AuthUser,
} from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validate.js';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .refine((val) => /[a-zA-Z]/.test(val), 'Password must contain at least one letter')
  .refine((val) => /\d/.test(val), 'Password must contain at least one number');

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
    email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
    password: passwordSchema,
    confirmPassword: z.string().optional(),
    college: z.string().trim().max(120).optional().default(''),
    semester: z.string().trim().max(40).optional().default(''),
  })
  .refine((d) => d.confirmPassword === undefined || d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional().default(false),
});

interface FailureRecord {
  count: number;
  lockedUntilMs: number | null;
}

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 2 * 60 * 1000;

export function createAuthRouter(
  db: Database.Database,
  requireAuth: ReturnType<typeof import('../middleware/auth.js').createAuthMiddleware>['requireAuth'],
  options?: { disableRateLimit?: boolean },
): Router {
  const router = Router();
  const failedLogins = new Map<string, FailureRecord>();

  const authRateLimiter =
    !options?.disableRateLimit && env.NODE_ENV !== 'test'
      ? rateLimit({
          windowMs: 15 * 60 * 1000,
          max: 10,
          standardHeaders: true,
          legacyHeaders: false,
          message: { error: 'Too many authentication attempts. Please try again in 15 minutes.' },
        })
      : (_req: unknown, _res: unknown, next: () => void) => next();

  router.post(
    '/register',
    authRateLimiter,
    validateBody(registerSchema),
    async (req, res, next) => {
      try {
        const { name, email, password, college, semester } = req.body as z.infer<
          typeof registerSchema
        >;
        const existing = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email);
        if (existing) {
          throw new HttpError(409, 'An account with this email already exists.');
        }

        const id = `usr_${crypto.randomUUID()}`;
        const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
        const nowIso = new Date().toISOString();

        db.prepare(
          `INSERT INTO users (id, name, email, password_hash, college, semester, role, last_login_at)
           VALUES (?, ?, ?, ?, ?, ?, 'student', ?)`,
        ).run(id, name, email, passwordHash, college, semester, nowIso);
        ensureUserStats(db, id);

        const row = db
          .prepare(
            `SELECT id, name, email, college, semester, role, created_at, last_login_at
             FROM users WHERE id = ?`,
          )
          .get(id) as {
          id: string;
          name: string;
          email: string;
          college: string;
          semester: string;
          role: 'student' | 'admin';
          created_at: string;
          last_login_at: string | null;
        };

        const token = signAuthToken(id, false);
        setAuthCookie(res, token, false);

        const user: AuthUser = {
          id: row.id,
          name: row.name,
          email: row.email,
          college: row.college,
          semester: row.semester,
          role: row.role,
          createdAt: row.created_at,
          lastLoginAt: row.last_login_at,
        };

        res.status(201).json({ user });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/login',
    authRateLimiter,
    validateBody(loginSchema),
    async (req, res, next) => {
      try {
        const { email, password, rememberMe } = req.body as z.infer<typeof loginSchema>;
        const lockRec = failedLogins.get(email);
        if (lockRec?.lockedUntilMs && lockRec.lockedUntilMs > Date.now()) {
          throw new HttpError(
            429,
            'Too many failed login attempts. Please wait a couple of minutes and try again.',
          );
        }

        const row = db
          .prepare(
            `SELECT id, name, email, password_hash, college, semester, role, created_at
             FROM users WHERE email = ?`,
          )
          .get(email) as
          | {
              id: string;
              name: string;
              email: string;
              password_hash: string;
              college: string;
              semester: string;
              role: 'student' | 'admin';
              created_at: string;
            }
          | undefined;

        const validPassword = row ? await bcrypt.compare(password, row.password_hash) : false;

        if (!row || !validPassword) {
          const prevCount = lockRec?.count ?? 0;
          const nextCount = prevCount + 1;
          failedLogins.set(email, {
            count: nextCount,
            lockedUntilMs: nextCount >= MAX_FAILED_ATTEMPTS ? Date.now() + LOCKOUT_MS : null,
          });
          throw new HttpError(401, 'Invalid email or password');
        }

        failedLogins.delete(email);
        const nowIso = new Date().toISOString();
        db.prepare(`UPDATE users SET last_login_at = ? WHERE id = ?`).run(nowIso, row.id);
        ensureUserStats(db, row.id);

        const token = signAuthToken(row.id, rememberMe);
        setAuthCookie(res, token, rememberMe);

        const user: AuthUser = {
          id: row.id,
          name: row.name,
          email: row.email,
          college: row.college,
          semester: row.semester,
          role: row.role,
          createdAt: row.created_at,
          lastLoginAt: nowIso,
        };

        res.status(200).json({ user });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post('/logout', (_req, res) => {
    clearAuthCookie(res);
    res.status(200).json({ ok: true });
  });

  router.get('/me', requireAuth, (req, res) => {
    res.status(200).json({ user: req.user });
  });

  return router;
}
