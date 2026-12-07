import { Router } from 'express';
import type Database from 'better-sqlite3';
import { HttpError } from '../middleware/errorHandler.js';

interface QuestionRow {
  id: string;
  subject: string;
  type: 'descriptive' | 'coding';
  marks: number;
  suggested_minutes: number;
  title: string;
  question: string;
  answer_markdown?: string;
  needs_syllabus_check: number;
  language: string | null;
}

export function createQuestionsRouter(db: Database.Database): Router {
  const router = Router();

  router.get('/', (req, res) => {
    const subject = typeof req.query.subject === 'string' ? req.query.subject.trim() : '';
    const type = typeof req.query.type === 'string' ? req.query.type.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (subject) {
      conditions.push('subject = ?');
      params.push(subject);
    }
    if (type === 'descriptive' || type === 'coding') {
      conditions.push('type = ?');
      params.push(type);
    }
    if (q) {
      conditions.push('(LOWER(title) LIKE ? OR LOWER(question) LIKE ? OR LOWER(subject) LIKE ?)');
      const like = `%${q}%`;
      params.push(like, like, like);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const rows = db
      .prepare(
        `SELECT id, subject, type, marks, suggested_minutes, title, question, needs_syllabus_check, language
         FROM questions
         ${where}
         ORDER BY sort_order ASC`,
      )
      .all(...params) as QuestionRow[];

    const questions = rows.map((row) => ({
      id: row.id,
      subject: row.subject,
      type: row.type,
      marks: row.marks,
      suggestedMinutes: row.suggested_minutes,
      title: row.title,
      question: row.question,
      needsSyllabusCheck: row.needs_syllabus_check === 1,
      language: row.language,
    }));

    res.status(200).json({ questions, total: questions.length });
  });

  router.get('/:id', (req, res, next) => {
    const row = db
      .prepare(
        `SELECT id, subject, type, marks, suggested_minutes, title, question, answer_markdown, needs_syllabus_check, language
         FROM questions
         WHERE id = ?`,
      )
      .get(req.params.id) as QuestionRow | undefined;

    if (!row) {
      next(new HttpError(404, 'Question not found'));
      return;
    }

    res.status(200).json({
      question: {
        id: row.id,
        subject: row.subject,
        type: row.type,
        marks: row.marks,
        suggestedMinutes: row.suggested_minutes,
        title: row.title,
        question: row.question,
        answerMarkdown: row.answer_markdown ?? '',
        needsSyllabusCheck: row.needs_syllabus_check === 1,
        language: row.language,
      },
    });
  });

  return router;
}
