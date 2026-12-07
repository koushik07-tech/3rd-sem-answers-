import type { NextFunction, Request, Response } from 'express';
import type Database from 'better-sqlite3';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { HttpError } from './errorHandler.js';

export type UserRole = 'student' | 'admin';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  college: string;
  semester: string;
  role: UserRole;
  createdAt: string;
  lastLoginAt: string | null;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

export const TOKEN_COOKIE_NAME = 'sq_token';

export function signAuthToken(userId: string, rememberMe = false): string {
  return jwt.sign({ sub: userId }, env.JWT_SECRET, {
    expiresIn: rememberMe ? '30d' : '7d',
  });
}

export function setAuthCookie(res: Response, token: string, rememberMe = false): void {
  const days = rememberMe ? 30 : 7;
  res.cookie(TOKEN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: days * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(TOKEN_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
  });
}

export function ensureUserStats(db: Database.Database, userId: string): void {
  db.prepare(
    `INSERT OR IGNORE INTO user_stats (user_id, xp, level, streak, last_studied_at)
     VALUES (?, 0, 1, 0, NULL)`,
  ).run(userId);
}

export function createAuthMiddleware(db: Database.Database) {
  const findUserById = db.prepare(
    `SELECT id, name, email, college, semester, role, created_at, last_login_at
     FROM users
     WHERE id = ?`,
  );

  function resolveUser(req: Request, _res: Response, next: NextFunction): void {
    const authHeader = req.headers.authorization;
    const headerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const cookieToken = (req.cookies?.[TOKEN_COOKIE_NAME] as string | undefined) ?? null;
    const token = headerToken || cookieToken;

    if (!token) {
      next();
      return;
    }

    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as { sub?: string };
      if (!decoded.sub) {
        next();
        return;
      }
      const row = findUserById.get(decoded.sub) as
        | {
            id: string;
            name: string;
            email: string;
            college: string;
            semester: string;
            role: UserRole;
            created_at: string;
            last_login_at: string | null;
          }
        | undefined;

      if (row) {
        req.user = {
          id: row.id,
          name: row.name,
          email: row.email,
          college: row.college,
          semester: row.semester,
          role: row.role,
          createdAt: row.created_at,
          lastLoginAt: row.last_login_at,
        };
      }
    } catch {
      // Invalid or expired token -> leave req.user undefined so requireAuth returns 401
    }

    next();
  }

  function requireAuth(req: Request, _res: Response, next: NextFunction): void {
    if (!req.user) {
      next(new HttpError(401, 'Authentication required'));
      return;
    }
    next();
  }

  function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
    if (!req.user) {
      next(new HttpError(401, 'Authentication required'));
      return;
    }
    if (req.user.role !== 'admin') {
      next(new HttpError(403, 'Forbidden: admin access required'));
      return;
    }
    next();
  }

  return { resolveUser, requireAuth, requireAdmin };
}
