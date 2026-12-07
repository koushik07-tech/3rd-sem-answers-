import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');

const rootEnv = path.join(REPO_ROOT, '.env');
const serverEnv = path.join(REPO_ROOT, 'server', '.env');
if (fs.existsSync(rootEnv)) dotenv.config({ path: rootEnv });
else if (fs.existsSync(serverEnv)) dotenv.config({ path: serverEnv });

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  JWT_SECRET: z.string().min(8).default('studyquest-local-dev-jwt-secret-key'),
  DB_PATH: z.string().default(path.join(REPO_ROOT, 'studyquest.db')),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  QUESTIONS_PATH: z.string().default(path.join(REPO_ROOT, 'data', 'questions.json')),
  ADMIN_EMAIL: z.string().email().default('admin@studyquest.local'),
  ADMIN_PASSWORD: z.string().min(8).default('Admin1234'),
  ADMIN_NAME: z.string().min(2).default('StudyQuest Admin'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const raw = parsed.data;

export const env = {
  ...raw,
  ADMIN_EMAIL: raw.ADMIN_EMAIL.toLowerCase(),
  DB_PATH:
    raw.DB_PATH === ':memory:' || path.isAbsolute(raw.DB_PATH)
      ? raw.DB_PATH
      : path.resolve(REPO_ROOT, raw.DB_PATH),
  QUESTIONS_PATH: path.isAbsolute(raw.QUESTIONS_PATH)
    ? raw.QUESTIONS_PATH
    : path.resolve(REPO_ROOT, raw.QUESTIONS_PATH),
};
