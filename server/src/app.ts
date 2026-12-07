import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import type Database from 'better-sqlite3';
import { env } from './config/env.js';
import { createAuthMiddleware } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createAdminRouter } from './routes/admin.js';
import { createAuthRouter } from './routes/auth.js';
import { createGamesRouter } from './routes/games.js';
import { createProgressRouter } from './routes/progress.js';
import { createQuestionsRouter } from './routes/questions.js';
import { createSubjectsRouter } from './routes/subjects.js';

export function createApp(db: Database.Database, options?: { disableRateLimit?: boolean }) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_URL.split(',').map((s) => s.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  if (!options?.disableRateLimit && env.NODE_ENV !== 'test') {
    app.use(
      '/api',
      rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 600,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'Too many requests, please slow down.' },
      }),
    );
  }

  const { resolveUser, requireAuth, requireAdmin } = createAuthMiddleware(db);
  app.use(resolveUser);

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'studyquest-api' });
  });

  app.use('/api/auth', createAuthRouter(db, requireAuth, options));
  app.use('/api/subjects', requireAuth, createSubjectsRouter(db));
  app.use('/api/questions', requireAuth, createQuestionsRouter(db));
  app.use('/api/progress', requireAuth, createProgressRouter(db, requireAuth));

  const { scoresRouter, leaderboardRouter } = createGamesRouter(db, requireAuth);
  app.use('/api/game-scores', scoresRouter);
  app.use('/api/leaderboard', leaderboardRouter);

  app.use('/api/admin', requireAuth, requireAdmin, createAdminRouter(db));

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}
