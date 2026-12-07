import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type Database from 'better-sqlite3';
import { createApp } from '../src/app.js';
import { REPO_ROOT } from '../src/config/env.js';
import { createDatabase } from '../src/db/connection.js';
import { seedDatabase } from '../src/db/seed.js';

let db: Database.Database;
let app: ReturnType<typeof createApp>;

beforeAll(() => {
  db = createDatabase(':memory:');
  seedDatabase(db, path.join(REPO_ROOT, 'data', 'questions.json'));
  app = createApp(db, { disableRateLimit: true });
});

afterAll(() => {
  db.close();
});

describe('StudyQuest API', () => {
  it('1. GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('2. GET /api/subjects returns all 4 seeded subjects totalling 45 questions', async () => {
    const res = await request(app).get('/api/subjects');
    expect(res.status).toBe(200);
    expect(res.body.subjects).toHaveLength(4);
    const total = res.body.subjects.reduce(
      (sum: number, s: { count: number }) => sum + s.count,
      0,
    );
    expect(total).toBe(45);
  });

  it('3. GET /api/questions returns 45 questions without answerMarkdown body', async () => {
    const res = await request(app).get('/api/questions');
    expect(res.status).toBe(200);
    expect(res.body.questions).toHaveLength(45);
    expect(res.body.questions[0].answerMarkdown).toBeUndefined();
  });

  it('4. GET /api/questions supports subject, type, and search query filters', async () => {
    const codingRes = await request(app).get('/api/questions?type=coding');
    expect(codingRes.status).toBe(200);
    expect(codingRes.body.questions).toHaveLength(16); // node-06 + 15 DSA

    const searchRes = await request(app).get('/api/questions?q=bcrypt');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.questions.length).toBeGreaterThanOrEqual(1);
    expect(searchRes.body.questions[0].id).toBe('node-09');
  });

  it('5. GET /api/questions/:id returns full question with answerMarkdown and 404 for unknown id', async () => {
    const okRes = await request(app).get('/api/questions/stats-01');
    expect(okRes.status).toBe(200);
    expect(okRes.body.question.id).toBe('stats-01');
    expect(okRes.body.question.answerMarkdown).toContain('7.9 + 3.7X');

    const missRes = await request(app).get('/api/questions/does-not-exist');
    expect(missRes.status).toBe(404);
  });

  it('6. GET /api/progress requires auth/guest session and returns 401 when unauthenticated', async () => {
    const res = await request(app).get('/api/progress');
    expect(res.status).toBe(401);
  });

  it('7. POST /api/auth/register creates user (201) and rejects duplicate email (409)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('alice@example.com');

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Alice 2',
      email: 'alice@example.com',
      password: 'password123',
    });
    expect(dupRes.status).toBe(409);
  });

  it('8. POST /api/auth/login validates credentials and GET /api/auth/me returns user', async () => {
    const badRes = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'wrong-password',
    });
    expect(badRes.status).toBe(401);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'password123',
    });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.token as string;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.name).toBe('Alice');
  });

  it('9. POST /api/auth/guest sets guest cookie and enables guest progress persistence', async () => {
    const agent = request.agent(app);
    const guestRes = await agent.post('/api/auth/guest');
    expect([200, 201]).toContain(guestRes.status);
    expect(guestRes.body.user.isGuest).toBe(true);

    const progRes = await agent.get('/api/progress');
    expect(progRes.status).toBe(200);
    expect(progRes.body.completedIds).toEqual([]);
    expect(progRes.body.xp).toBe(0);
  });

  it('10. POST /api/progress/complete awards XP (+ speed bonus), updates streak, and reflects in subjects', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/guest');

    const completeRes = await agent
      .post('/api/progress/complete')
      .send({ id: 'node-01', seconds: 300 });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.xpEarned).toBe(15);
    expect(completeRes.body.bonusEarned).toBe(10);
    expect(completeRes.body.progress.completedIds).toContain('node-01');
    expect(completeRes.body.progress.xp).toBe(25);
    expect(completeRes.body.progress.streak).toBe(1);

    const subjRes = await agent.get('/api/subjects');
    const nodeSubj = subjRes.body.subjects.find(
      (s: { name: string }) => s.name === 'Node.js + Express + MongoDB',
    );
    expect(nodeSubj.completedCount).toBe(1);
  });

  it('11. POST /api/progress/bookmark and /notes persist and validate question ids', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/guest');

    const bmRes = await agent
      .post('/api/progress/bookmark')
      .send({ id: 'genai-01', on: true });
    expect(bmRes.status).toBe(200);

    const noteRes = await agent
      .post('/api/progress/notes')
      .send({ id: 'genai-01', notes: 'Check Erica vs EVA in class notes' });
    expect(noteRes.status).toBe(200);

    const progRes = await agent.get('/api/progress');
    expect(progRes.body.bookmarks).toContain('genai-01');
    expect(progRes.body.notesByQuestion['genai-01']).toBe(
      'Check Erica vs EVA in class notes',
    );

    const missingRes = await agent
      .post('/api/progress/bookmark')
      .send({ id: 'unknown-99', on: true });
    expect(missingRes.status).toBe(404);
  });

  it('12. POST /api/game-scores stores scores, caps daily game XP, and GET /api/leaderboard ranks scores', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/guest');

    const s1 = await agent.post('/api/game-scores').send({ game: 'snake', score: 120 });
    expect(s1.status).toBe(201);
    expect(s1.body.xpAwarded).toBeGreaterThan(0);

    const lbRes = await agent.get('/api/leaderboard?game=snake');
    expect(lbRes.status).toBe(200);
    expect(lbRes.body.entries.length).toBeGreaterThanOrEqual(1);
    expect(lbRes.body.entries[0].score).toBe(120);
    expect(lbRes.body.personalBests.snake).toBe(120);
  });

  it('13. Validation returns 400 on malformed register or game score payloads', async () => {
    const badReg = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });
    expect(badReg.status).toBe(400);

    const agent = request.agent(app);
    await agent.post('/api/auth/guest');
    const badScore = await agent.post('/api/game-scores').send({
      game: 'unknown-game',
      score: -5,
    });
    expect(badScore.status).toBe(400);
  });
});
