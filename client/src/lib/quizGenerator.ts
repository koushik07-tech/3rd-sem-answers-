import type { QuestionDetail } from '../types';

export interface QuizBlitzItem {
  id: string;
  questionId: string;
  questionTitle: string;
  statement: string;
  isTrue: boolean;
  explanation: string;
}

const NEGATION_SWAPS: Array<[RegExp, string]> = [
  [/\btrue\b/i, 'false'],
  [/\bfalse\b/i, 'true'],
  [/\bO\(n\)/i, 'O(n³)'],
  [/\bO\(1\)/i, 'O(n²)'],
  [/\bO\(n log n\)/i, 'O(2ⁿ)'],
  [/\bmax heap\b/i, 'min queue without ordering'],
  [/\b404\b/, '200'],
  [/\b401\b/, '201'],
  [/\b201\b/, '404'],
  [/\bbcrypt\.hash\b/, 'bcrypt.decrypt'],
  [/\bbcrypt\.compare\b/, 'bcrypt.encrypt'],
  [/\bconstant\b/i, 'exponentially growing'],
  [/\bincreases\b/i, 'never changes'],
  [/\bindependent\b/i, 'always identical'],
  [/\batomic\b/i, 'non-atomic multi-step'],
  [/\bone-way\b/i, 'easily reversible'],
];

function extractFactSentences(question: QuestionDetail): Array<{ term: string; sentence: string }> {
  const facts: Array<{ term: string; sentence: string }> = [];
  const cleaned = question.answerMarkdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\|[^\n]+\|/g, ' ');

  const sentences = cleaned.split(/(?<=[.!?])\s+/);
  for (const raw of sentences) {
    const boldMatch = raw.match(/\*\*([^*]{3,45})\*\*/);
    if (!boldMatch) continue;
    const plain = raw
      .replace(/\*\*/g, '')
      .replace(/`/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (plain.length >= 35 && plain.length <= 185 && !plain.includes('⚠️')) {
      facts.push({ term: boldMatch[1], sentence: plain });
    }
  }
  return facts;
}

export function generateQuizBlitzItems(
  completedQuestions: QuestionDetail[],
  limit = 10,
): QuizBlitzItem[] {
  const pool: QuizBlitzItem[] = [];

  for (const q of completedQuestions) {
    const facts = extractFactSentences(q);
    for (let i = 0; i < facts.length; i++) {
      const fact = facts[i];
      // Deterministic mix of True and False statements
      let makeFalse = (pool.length + i) % 2 === 1;
      let statement = fact.sentence;

      if (makeFalse) {
        let swapped = false;
        for (const [pattern, replacement] of NEGATION_SWAPS) {
          if (pattern.test(statement)) {
            statement = statement.replace(pattern, replacement);
            swapped = true;
            break;
          }
        }
        if (!swapped) {
          makeFalse = false;
        }
      }

      pool.push({
        id: `${q.id}-${i}`,
        questionId: q.id,
        questionTitle: q.title,
        statement,
        isTrue: !makeFalse,
        explanation: fact.sentence,
      });
    }
  }

  // Shuffle deterministically-friendly with Math.random for replay variety
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return pool.slice(0, limit);
}
