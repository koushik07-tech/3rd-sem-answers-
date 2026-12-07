import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type Database from 'better-sqlite3';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { HttpError } from './errorHandler.js';

export interface AuthUser {
  id: string;
  name: string;
  email: string | null;
  isGuest: boolean;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

export const GUEST_COOKIE_NAME = 'sq_guest_id';

export function signAuthToken(userId: string): string {
  return jwt.sign({ sub: userId }, env.JWT_SECRET, { expiresIn: '7d' });
}

export function ensureUserStats(db: Database.Database, userId: string): void {
  db.prepare(
    `INSERT OR IGNORE INTO user_stats (user_id, xp, level, streak, last_studied_at)
     VALUES (?, 0, 1, 0, NULL)`,
  ).run(userId);
}

export function createGuestUser(db: Database.Database): AuthUser {
  const id = `guest_${crypto.randomUUID()}`;
  const name = 'Guest Scholar';
  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, is_guest) VALUES (?, ?, NULL, NULL, 1)`,
  ).run(id, name);
  ensureUserStats(db, id);
  return { id, name, email: null, isGuest: true };
}

export function createAuthMiddleware(db: Database.Database) {
  const findUserById = db.prepare(
    `SELECT id, name, email, is_guest FROM users WHERE id = ?`,
  );

  function resolveUser(req: Request, _res: Response, next: NextFunction): void {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      try {
        const decoded = jwt.verify(token, env.JWT_SECRET) as { sub?: string };
        if (!decoded.sub) {
          next(new HttpError(401, 'Invalid token payload'));
          return;
        }
        const row = findUserById.get(decoded.sub) as
          | { id: string; name: string; email: string | null; is_guest: number }
          | undefined;
        if (!row) {
          next(new HttpError(401, 'User not found'));
          return;
        }
        req.user = {
          id: row.id,
          name: row.name,
          email: row.email,
          isGuest: row.is_guest === 1,
        };
        next();
        return;
      } catch {
        next(new HttpError(401, 'Invalid or expired token'));
        return;
      }
    }

    const guestId = req.cookies?.[GUEST_COOKIE_NAME] as string | undefined;
    if (guestId) {
      const row = findUserById.get(guestId) as
        | { id: string; name: string; email: string | null; is_guest: number }
        | undefined;
      if (row) {
        req.user = {
          id: row.id,
          name: row.name,
          email: row.email,
          isGuest: row.is_guest === 1,
        };
      }
    }

    next();
  }

  function requireAuth(req: Request, _res: Response, next: NextFunction): void {
    if (!req.user) {
      next(new HttpError(401, 'Authentication or guest session required'));
      return;
    }
    next();
  }

  return { resolveUser, requireAuth };
}
