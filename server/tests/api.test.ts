import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type Database from 'better-sqlite3';
import { createApp } from '../src/app.js';
import { REPO_ROOT, env } from '../src/config/env.js';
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

describe('StudyQuest Mandatory Auth, Study API & Admin API', () => {
  it('1. Protected API routes return 401 when no valid cookie/token is present', async () => {
    const endpoints = [
      '/api/auth/me',
      '/api/subjects',
      '/api/questions',
      '/api/questions/node-01',
      '/api/progress',
      '/api/leaderboard',
      '/api/admin/users',
    ];
    for (const ep of endpoints) {
      const res = await request(app).get(ep);
      expect(res.status, `Expected 401 on ${ep}`).toBe(401);
    }
  });

  it('2. POST /api/auth/register rejects weak password and mismatched confirmPassword with 400', async () => {
    const weakRes = await request(app).post('/api/auth/register').send({
      name: 'Bob Student',
      email: 'bob@example.com',
      password: 'short',
      confirmPassword: 'short',
    });
    expect(weakRes.status).toBe(400);

    const noNumberRes = await request(app).post('/api/auth/register').send({
      name: 'Bob Student',
      email: 'bob@example.com',
      password: 'onlyletters',
      confirmPassword: 'onlyletters',
    });
    expect(noNumberRes.status).toBe(400);

    const mismatchRes = await request(app).post('/api/auth/register').send({
      name: 'Bob Student',
      email: 'bob@example.com',
      password: 'Password123',
      confirmPassword: 'Password456',
    });
    expect(mismatchRes.status).toBe(400);
  });

  it('3. POST /api/auth/register creates student (201), sets httpOnly cookie, and never exposes password', async () => {
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/register').send({
      name: 'Alice Scholar',
      email: 'Alice@Example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      college: 'Yenepoya Institute',
      semester: '3rd Sem',
    });
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('alice@example.com');
    expect(res.body.user.role).toBe('student');
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.user.password_hash).toBeUndefined();

    const setCookie = res.headers['set-cookie'] as string[] | undefined;
    expect(setCookie?.some((c) => c.includes('sq_token=') && c.includes('HttpOnly'))).toBe(true);

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('alice@example.com');
  });

  it('4. POST /api/auth/register rejects duplicate email with 409', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Duplicate',
      email: 'alice@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    expect(res.status).toBe(409);
  });

  it('5. POST /api/auth/login succeeds with valid credentials and fails with generic 401 on wrong password', async () => {
    const wrongPass = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'WrongPassword99',
    });
    expect(wrongPass.status).toBe(401);
    expect(wrongPass.body.error).toBe('Invalid email or password');

    const unknownEmail = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'Password123',
    });
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body.error).toBe('Invalid email or password');

    const agent = request.agent(app);
    const okRes = await agent.post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123',
      rememberMe: true,
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.user.lastLoginAt).toBeTruthy();

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);

    await agent.post('/api/auth/logout');
    const afterLogout = await agent.get('/api/auth/me');
    expect(afterLogout.status).toBe(401);
  });

  it('6. Student cannot access GET /api/admin/users (403); seeded admin can (200)', async () => {
    const studentAgent = request.agent(app);
    await studentAgent.post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123',
    });
    const forbidden = await studentAgent.get('/api/admin/users');
    expect(forbidden.status).toBe(403);

    const adminAgent = request.agent(app);
    const adminLogin = await adminAgent.post('/api/auth/login').send({
      email: env.ADMIN_EMAIL,
      password: env.ADMIN_PASSWORD,
    });
    expect(adminLogin.status).toBe(200);
    expect(adminLogin.body.user.role).toBe('admin');

    const adminRes = await adminAgent.get('/api/admin/users');
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.users.length).toBeGreaterThanOrEqual(2);
    for (const u of adminRes.body.users) {
      expect(u.password_hash).toBeUndefined();
      expect(u.password).toBeUndefined();
    }
  });

  it('7. Authenticated subjects and questions endpoints return seeded 45-question bank', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123',
    });

    const subjRes = await agent.get('/api/subjects');
    expect(subjRes.status).toBe(200);
    expect(subjRes.body.subjects).toHaveLength(4);

    const listRes = await agent.get('/api/questions?type=coding');
    expect(listRes.status).toBe(200);
    expect(listRes.body.questions).toHaveLength(16);
    expect(listRes.body.questions[0].answerMarkdown).toBeUndefined();

    const detailRes = await agent.get('/api/questions/stats-01');
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.question.answerMarkdown).toContain('7.9 + 3.7X');

    const missRes = await agent.get('/api/questions/missing-id');
    expect(missRes.status).toBe(404);
  });

  it('8. Progress, bookmarks, notes, and game scores are isolated per authenticated user', async () => {
    const aliceAgent = request.agent(app);
    await aliceAgent.post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123',
    });

    const completeRes = await aliceAgent
      .post('/api/progress/complete')
      .send({ id: 'node-01', seconds: 300 });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.progress.xp).toBe(25);

    await aliceAgent.post('/api/progress/bookmark').send({ id: 'genai-01', on: true });
    await aliceAgent.post('/api/progress/notes').send({ id: 'genai-01', notes: 'Check Erica' });
    const scoreRes = await aliceAgent.post('/api/game-scores').send({ game: 'snake', score: 150 });
    expect(scoreRes.status).toBe(201);

    // Register a second student and verify their progress starts clean
    const bobAgent = request.agent(app);
    await bobAgent.post('/api/auth/register').send({
      name: 'Bob Second',
      email: 'bob2@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    const bobProg = await bobAgent.get('/api/progress');
    expect(bobProg.status).toBe(200);
    expect(bobProg.body.completedIds).toEqual([]);
    expect(bobProg.body.xp).toBe(0);
  });
});
