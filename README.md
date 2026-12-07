# StudyQuest — Interactive 3D Exam-Prep Platform

StudyQuest turns the 45-question (15 marks each, 675 total marks) Semester 3 exam bank (`data/questions.json`) into a gamified study application with mandatory JWT cookie authentication, 3D visualizations, timestamp-accurate per-question timers, step-by-step answer reveals, Mock Exam mode, a Break Arcade, and an Admin users dashboard.

## Subjects Included
- **Node.js + Express + MongoDB** (10 questions: 9 descriptive, 1 coding)
- **Statistics & Data Analytics** (10 descriptive questions)
- **Generative AI in Finance** (10 descriptive questions; 5 marked `⚠️` for syllabus verification)
- **Data Structures & Algorithms (Coding)** (15 C++ coding questions)

---

## Quick Start (Clean Machine)

```bash
# 1. Install root, client, and server workspace dependencies
npm install

# 2. Configure environment variables (edit JWT_SECRET & admin credentials as needed)
cp .env.example .env

# 3. Seed SQLite (studyquest.db) verbatim from data/questions.json + seed admin account
npm run seed

# 4. Start both the Express API (:5000) and Vite web client (:5173)
npm run dev
```

Open **http://localhost:5173** in your browser. Unauthenticated visitors are redirected to `/login` (with `/register` for creating a student account).

### Environment Variables
Copy `.env.example` to `.env`:

```env
PORT=5000
NODE_ENV=development
JWT_SECRET=change-this-to-a-long-random-secret-in-production
DB_PATH=./studyquest.db
CLIENT_URL=http://localhost:5173
QUESTIONS_PATH=./data/questions.json
ADMIN_EMAIL=admin@studyquest.local
ADMIN_PASSWORD=Admin1234
ADMIN_NAME=StudyQuest Admin
```

- `JWT_SECRET`: Secret key used to sign JWTs stored in the `httpOnly` `sq_token` cookie (7 days default, 30 days with Remember me).
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME`: Credentials for the seeded administrator account (`role: 'admin'`) created by `npm run seed` and on API startup. Admins can access `/admin` and `GET /api/admin/users`.

---

## Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Runs Express API + Vite React frontend concurrently |
| `npm run seed` | Loads `data/questions.json` verbatim & seeds admin into `studyquest.db` |
| `npm test` | Runs Vitest + Supertest API & auth integration tests |
| `npm run typecheck` | Runs strict `tsc --noEmit` across server & client |
| `npm run lint` | Runs ESLint across all TypeScript/TSX sources |
| `npm run build` | Builds server and client for production |

---

## Content Pack Files
| File | What it is |
|---|---|
| `data/questions.json` | 45 questions (15 marks each) with full answers, timers and metadata (loaded verbatim) |
| `content/*.md` | Editable Markdown sources (`node`, `stats`, `genai`, `coding`) |
| `solutions/*.cpp` | 15 C++ reference solutions tested on sample inputs |
| `docs/ARCHITECTURE.md` | System architecture & Mermaid diagram |
