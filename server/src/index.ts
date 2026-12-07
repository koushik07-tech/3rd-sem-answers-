import { createApp } from './app.js';
import { env } from './config/env.js';
import { createDatabase } from './db/connection.js';
import { seedAdminAccount, seedDatabase } from './db/seed.js';

const db = createDatabase();

const countRow = db.prepare(`SELECT COUNT(*) AS count FROM questions`).get() as { count: number };
if (countRow.count === 0) {
  const seeded = seedDatabase(db);
  console.log(
    `[StudyQuest] Auto-seeded ${seeded.subjectsCount} subjects and ${seeded.questionsCount} questions.`,
  );
} else {
  seedAdminAccount(db);
}

const app = createApp(db);

const server = app.listen(env.PORT, () => {
  console.log(`[StudyQuest] API running on http://localhost:${env.PORT}`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
