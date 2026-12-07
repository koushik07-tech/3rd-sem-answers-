import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import type Database from 'better-sqlite3';
import { env } from '../config/env.js';
import { createDatabase } from './connection.js';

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
    `[StudyQuest] Seeded ${res.subjectsCount} subjects and ${res.questionsCount} questions into ${env.DB_PATH}`,
  );
  db.close();
}
