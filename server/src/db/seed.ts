import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import type Database from 'better-sqlite3';
import { env } from '../config/env.js';
import { createDatabase } from './connection.js';

export const BCRYPT_COST = 12;

export interface RawQuestion {
  id: string;
  subject: string;
  type: 'descriptive' | 'coding';
  marks: number;
  suggestedMinutes: number;
  title: string;
  question: string;
  answerMarkdown: string;
  needsSyllabusCheck: boolean;
  language: string | null;
}

export interface RawQuestionBank {
  meta: {
    title: string;
    total: number;
    marksPerQuestion: number;
  };
  subjects: Array<{ name: string; count: number }>;
  questions: RawQuestion[];
}

export function seedAdminAccount(
  db: Database.Database,
  opts: { email?: string; password?: string; name?: string } = {},
): void {
  const email = (opts.email ?? env.ADMIN_EMAIL).trim().toLowerCase();
  const password = opts.password ?? env.ADMIN_PASSWORD;
  const name = (opts.name ?? env.ADMIN_NAME).trim();
  if (!email || !password) return;

  const existing = db
    .prepare(`SELECT id, role FROM users WHERE email = ?`)
    .get(email) as { id: string; role: string } | undefined;

  const passwordHash = bcrypt.hashSync(password, BCRYPT_COST);

  if (existing) {
    db.prepare(
      `UPDATE users SET name = ?, password_hash = ?, role = 'admin' WHERE id = ?`,
    ).run(name, passwordHash, existing.id);
    db.prepare(
      `INSERT OR IGNORE INTO user_stats (user_id, xp, level, streak, last_studied_at)
       VALUES (?, 0, 1, 0, NULL)`,
    ).run(existing.id);
    return;
  }

  const adminId = `adm_${crypto.randomUUID()}`;
  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, college, semester, role)
     VALUES (?, ?, ?, ?, 'System', 'Admin', 'admin')`,
  ).run(adminId, name, email, passwordHash);

  db.prepare(
    `INSERT OR IGNORE INTO user_stats (user_id, xp, level, streak, last_studied_at)
     VALUES (?, 0, 1, 0, NULL)`,
  ).run(adminId);
}

export function seedDatabase(
  db: Database.Database,
  questionsPath: string = env.QUESTIONS_PATH,
): { subjectsCount: number; questionsCount: number } {
  const raw = fs.readFileSync(questionsPath, 'utf-8');
  const bank = JSON.parse(raw) as RawQuestionBank;

  const upsertSubject = db.prepare(`
    INSERT INTO subjects (name, count, sort_order)
    VALUES (@name, @count, @sort_order)
    ON CONFLICT(name) DO UPDATE SET
      count = excluded.count,
      sort_order = excluded.sort_order
  `);

  const upsertQuestion = db.prepare(`
    INSERT INTO questions (
      id, subject, type, marks, suggested_minutes, title,
      question, answer_markdown, needs_syllabus_check, language, sort_order
    ) VALUES (
      @id, @subject, @type, @marks, @suggested_minutes, @title,
      @question, @answer_markdown, @needs_syllabus_check, @language, @sort_order
    )
    ON CONFLICT(id) DO UPDATE SET
      subject = excluded.subject,
      type = excluded.type,
      marks = excluded.marks,
      suggested_minutes = excluded.suggested_minutes,
      title = excluded.title,
      question = excluded.question,
      answer_markdown = excluded.answer_markdown,
      needs_syllabus_check = excluded.needs_syllabus_check,
      language = excluded.language,
      sort_order = excluded.sort_order
  `);

  const runSeed = db.transaction(() => {
    bank.subjects.forEach((subject, idx) => {
      upsertSubject.run({
        name: subject.name,
        count: subject.count,
        sort_order: idx,
      });
    });

    bank.questions.forEach((q, idx) => {
      upsertQuestion.run({
        id: q.id,
        subject: q.subject,
        type: q.type,
        marks: q.marks,
        suggested_minutes: q.suggestedMinutes,
        title: q.title,
        question: q.question,
        answer_markdown: q.answerMarkdown,
        needs_syllabus_check: q.needsSyllabusCheck ? 1 : 0,
        language: q.language,
        sort_order: idx,
      });
    });
  });

  runSeed();
  seedAdminAccount(db);

  return {
    subjectsCount: bank.subjects.length,
    questionsCount: bank.questions.length,
  };
}

// Run directly via `npm run seed`
const isEntryPoint =
  process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isEntryPoint) {
  const db = createDatabase();
  const res = seedDatabase(db);
  console.log(
    `[StudyQuest] Seeded ${res.subjectsCount} subjects, ${res.questionsCount} questions, and admin account (${env.ADMIN_EMAIL}) into ${env.DB_PATH}`,
  );
  db.close();
}
