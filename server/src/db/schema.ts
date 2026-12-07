import Database from 'better-sqlite3';

export function initSchema(db: Database.Database): void {
  db.pragma('foreign_keys = ON');
  try {
    db.pragma('journal_mode = WAL');
  } catch {
    // In-memory DBs ignore WAL
  }

  // Migrate legacy guest-enabled users table if present
  const existingCols = db
    .prepare(`PRAGMA table_info(users)`)
    .all() as Array<{ name: string }>;
  if (existingCols.length > 0 && existingCols.some((c) => c.name === 'is_guest')) {
    db.pragma('foreign_keys = OFF');
    db.exec(`
      DROP TABLE IF EXISTS game_scores;
      DROP TABLE IF EXISTS study_logs;
      DROP TABLE IF EXISTS user_stats;
      DROP TABLE IF EXISTS user_progress;
      DROP TABLE IF EXISTS users;
    `);
    db.pragma('foreign_keys = ON');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      college TEXT NOT NULL DEFAULT '',
      semester TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'student' CHECK(role IN ('student', 'admin')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_login_at TEXT
    );

    CREATE TABLE IF NOT EXISTS subjects (
      name TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      subject TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('descriptive', 'coding')),
      marks INTEGER NOT NULL DEFAULT 15,
      suggested_minutes INTEGER NOT NULL,
      title TEXT NOT NULL,
      question TEXT NOT NULL,
      answer_markdown TEXT NOT NULL,
      needs_syllabus_check INTEGER NOT NULL DEFAULT 0,
      language TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (subject) REFERENCES subjects(name) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_progress (
      user_id TEXT NOT NULL,
      question_id TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT,
      time_spent_seconds INTEGER NOT NULL DEFAULT 0,
      bookmarked INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, question_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_stats (
      user_id TEXT PRIMARY KEY,
      xp INTEGER NOT NULL DEFAULT 0,
      level INTEGER NOT NULL DEFAULT 1,
      streak INTEGER NOT NULL DEFAULT 0,
      last_studied_at TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS study_logs (
      user_id TEXT NOT NULL,
      study_date TEXT NOT NULL,
      seconds_studied INTEGER NOT NULL DEFAULT 0,
      questions_completed INTEGER NOT NULL DEFAULT 0,
      game_xp_earned INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, study_date),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS game_scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      game TEXT NOT NULL,
      score INTEGER NOT NULL,
      xp_awarded INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_questions_subject ON questions(subject);
    CREATE INDEX IF NOT EXISTS idx_game_scores_game ON game_scores(game, score DESC);
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
  `);
}
