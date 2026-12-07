# StudyQuest — Architecture & Implementation Plan

> Exam-prep web application transforming `data/questions.json` (45 questions × 15 marks = 675 marks across 4 subjects) into an interactive, gamified 3D study experience with accurate timers, step-by-step answer reveal, and break-time mini-games.

---

## 1. Core Architectural Decisions & Constraints

1. **Content Integrity (Non-negotiable)**
   - `data/questions.json` (45 questions, 675 total marks) is loaded verbatim into SQLite via `npm run seed`.
   - No `question` or `answerMarkdown` text is ever rewritten, shortened, or mutated.
   - Exact subject names from `data/questions.json`:
     1. `Node.js + Express + MongoDB` (10: 9 descriptive, 1 coding `node-06`)
     2. `Statistics & Data Analytics` (10 descriptive)
     3. `Generative AI in Finance` (10 descriptive, 5 with `needsSyllabusCheck: true`)
     4. `Data Structures & Algorithms (Coding)` (15 coding, `language: "cpp"`)
   - Note on `node-06`: Marked `type: "coding"`, `language: "cpp"` in `data/questions.json`, while its `answerMarkdown` contains `js` code blocks. The UI will honor fenced block language tags (`js`, `cpp`, `json`, etc.) first and fall back to `question.language`.

2. **Persistence Strategy (Backend Primary + Offline Mirror)**
   - Primary source of truth: Express REST API backed by SQLite (`studyquest.db` via `better-sqlite3`).
   - Authentication: JWT (`register`/`login` with `bcrypt`) + seamless **"Continue as guest"** mode (`sq_guest_id` HTTP cookie + guest user record in SQLite).
   - Offline fallback: Zustand `persist` mirrors progress (`completedIds`, `bookmarks`, `timeSpentByQuestion`, `notesByQuestion`, `xp`, `level`, `streak`) and active timer state in `localStorage`. When API requests succeed, state reconciles with the backend; if offline, writes queue/apply locally without losing state.

3. **Timestamp-Accurate Timers**
   - Question countdown timers, the Pomodoro focus clock, the Break Arcade 5-minute countdown, and Exam Mode timers all store `{ status, anchorTimestampMs, elapsedBeforeAnchorMs, durationMs }` rather than relying on `setInterval` tick accumulation.
   - Tab switching, background throttling, and page refreshes preserve exact elapsed/remaining time.

4. **Performance & 3D Strategy**
   - Routes, the 6 mini-games, and heavy 3D canvases (`HeroPlanet`, `TowerOfMarks`, `BlockStack`, subject mini-icons) are lazy-loaded via `React.lazy` + `Suspense`.
   - Pixel ratio capped (`dpr={[1, 1.5]}`), WebGL context / `prefers-reduced-motion` / mobile capability checked upfront with graceful 2D gradient/SVG fallbacks, and all Three.js geometries/materials disposed on unmount.

---

## 2. System Architecture & Folder Structure

```text
3rd sem answers/
├── package.json                  # Root scripts: dev (concurrently), seed, test, lint, build
├── .env.example                  # PORT, JWT_SECRET, DB_PATH, CLIENT_URL
├── .eslintrc.cjs / eslint.config.js
├── .prettierrc
├── README.md                     # Setup, scripts, architecture summary
├── PLAN.md                       # This plan
├── docs/
│   └── ARCHITECTURE.md           # System overview + Mermaid diagram (client, API, SQLite)
├── data/
│   └── questions.json            # Verbatim 45-question bank (untouched)
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── vitest.config.ts
│   ├── src/
│   │   ├── index.ts              # Server bootstrap
│   │   ├── app.ts                # Express app (helmet, cors, morgan, cookie-parser, rate-limit, routes, error handler)
│   │   ├── config/
│   │   │   └── env.ts            # Zod-validated environment variables
│   │   ├── db/
│   │   │   ├── connection.ts     # SQLite connection (better-sqlite3) + PRAGMAs
│   │   │   ├── schema.ts         # DDL migrations (users, subjects, questions, user_progress, study_logs, user_stats, game_scores)
│   │   │   └── seed.ts           # Idempotent seeder reading data/questions.json verbatim
│   │   ├── middleware/
│   │   │   ├── auth.ts           # JWT Bearer + sq_guest_id cookie resolver & requireAuth
│   │   │   ├── validate.ts       # Zod request validation helper
│   │   │   └── errorHandler.ts   # Centralised error middleware (400, 401, 404, 409, 500)
│   │   ├── routes/
│   │   │   ├── auth.ts           # POST /register, /login, /guest, /logout; GET /me
│   │   │   ├── subjects.ts       # GET /api/subjects
│   │   │   ├── questions.ts      # GET /api/questions, GET /api/questions/:id
│   │   │   ├── progress.ts       # GET /api/progress, POST /complete, /bookmark, /time, /notes
│   │   │   └── games.ts          # POST /api/game-scores, GET /api/leaderboard
│   │   └── utils/
│   │       └── xp.ts             # Level & streak calculation + daily game XP cap helper
│   └── tests/
│       └── api.test.ts           # 12+ Vitest + Supertest integration tests
└── client/
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── tailwind.config.js
    ├── index.html                # Inter, Space Grotesk, JetBrains Mono fonts + title
    └── src/
        ├── main.tsx
        ├── App.tsx               # Router, Theme/Settings provider, Suspense, Global Focus/Break overlays
        ├── index.css             # Dark neon (#0b1020, #7c5cff, #22d3ee, #a3e635) + Light theme CSS vars & grid bg
        ├── types/
        │   └── index.ts          # Shared TypeScript interfaces
        ├── lib/
        │   ├── api.ts            # Typed fetch wrapper with credentials + auth header + offline detection
        │   ├── sound.ts          # Web Audio API synth effects (timer chime, XP ping, game SFX) gated by settings
        │   ├── markdownSteps.ts  # Splits answerMarkdown at ## / **Heading** / paragraphs without mutating text
        │   ├── sampleParser.ts   # Extracts static sample input/output pairs from coding question text
        │   └── quizGenerator.ts  # Builds True/False statements from bold terms in completed answers
        ├── store/
        │   ├── useAuthStore.ts   # Current user (JWT or guest), login/register/guest actions
        │   ├── useStudyStore.ts  # Progress, bookmarks, timers, Pomodoro focus clock, settings, offline sync
        │   └── useUiStore.ts     # Toasts, Break Arcade modal state, active break timer
        ├── components/
        │   ├── layout/
        │   │   ├── AppShell.tsx  # Top bar, sidebar/desktop nav, mobile bottom nav, "I'm bored 😵" FAB
        │   │   ├── PomodoroWidget.tsx # Persistent focus timer widget (configurable interval, break trigger)
        │   │   └── AuthModal.tsx # Sign in / Register / Continue as Guest
        │   ├── common/
        │   │   ├── Skeleton.tsx
        │   │   ├── ToastContainer.tsx
        │   │   ├── ProgressRing.tsx
        │   │   └── WebGLErrorBoundary.tsx
        │   ├── three/
        │   │   ├── HeroPlanet.tsx     # Lazy R3F low-poly knowledge planet + particles + parallax + 2D fallback
        │   │   ├── SubjectCard3D.tsx  # Perspective-tilt card with mini 3D subject mesh (cube/cylinder/bell/neural)
        │   │   └── TowerOfMarks.tsx   # Interactive 45-block 3D stack; click block -> /q/:id
        │   ├── study/
        │   │   ├── MarkdownRenderer.tsx # react-markdown + remark-gfm + rehype-highlight + ⚠️ highlight + copy/line numbers
        │   │   ├── StepRevealReader.tsx # "Reveal in steps" chunker (→ shortcut) + "Show full answer" toggle
        │   │   ├── QuestionTimer.tsx    # Timestamp-accurate ring + mm:ss, Start/Pause/Reset/+5m, end toast
        │   │   └── SampleCasePanel.tsx  # Static sample input/expected output table for coding questions
        │   └── games/
        │       ├── BreakArcadeModal.tsx # Full-screen break modal with 5-min timer + game switcher + Quiz Blitz + Leaderboard
        │       ├── GameShell.tsx        # Shared wrapper: start screen, controls, score, best score, pause, restart, sound
        │       ├── SnakeGame.tsx        # Canvas Snake (WASD/Arrows/Swipe)
        │       ├── Game2048.tsx         # Animated 2048 (Arrows/Swipe)
        │       ├── MemoryMatchGame.tsx  # Tech/exam emoji cards + timer + moves
        │       ├── TypingSprintGame.tsx # Code & key-term snippets from loaded answers (WPM + accuracy)
        │       ├── BugDodgerGame.tsx    # Flappy-style 3D-ish parallax canvas
        │       ├── BlockStack3D.tsx     # Three.js moving block stacker
        │       └── QuizBlitz.tsx        # 30s rapid-fire True/False from completed bold key terms
        └── pages/
            ├── DashboardPage.tsx  # `/` — 3D Hero, Continue CTA, Marks 0/675, XP/Streak, 3D Subject Cards, 3D Tower, Heat-map
            ├── LibraryPage.tsx    # `/library` — Grouped by subject, chips (subject, type, status), instant search
            ├── StudyPage.tsx      # `/q/:id` — Split layout, Answer/Code/Notes tabs, Timer, Step Reveal, Shortcuts
            ├── ExamPage.tsx       # `/exam` — Pick subject, 5 random Qs, overall timer, Submit & self-grade 0-15
            ├── ArcadePage.tsx     # `/arcade` — Standalone Break Arcade hub + Leaderboard
            ├── SettingsPage.tsx   # `/settings` — Theme, reduce-motion, sound, font size, break interval, code theme
            └── NotFoundPage.tsx   # `*` — Custom 404 with mini easter-egg catcher game
```

---

## 3. Database Schema (SQLite via `better-sqlite3`)

- **`users`**: `id TEXT PK`, `name TEXT`, `email TEXT UNIQUE`, `password_hash TEXT`, `is_guest INTEGER`, `created_at TEXT`
- **`subjects`**: `name TEXT PK`, `count INTEGER`, `sort_order INTEGER`
- **`questions`**: `id TEXT PK`, `subject TEXT`, `type TEXT`, `marks INTEGER`, `suggested_minutes INTEGER`, `title TEXT`, `question TEXT`, `answer_markdown TEXT`, `needs_syllabus_check INTEGER`, `language TEXT`, `sort_order INTEGER`
- **`user_progress`**: `(user_id, question_id) PK`, `completed INTEGER`, `completed_at TEXT`, `time_spent_seconds INTEGER`, `bookmarked INTEGER`, `notes TEXT`, `updated_at TEXT`
- **`user_stats`**: `user_id PK`, `xp INTEGER`, `level INTEGER`, `streak INTEGER`, `last_studied_at TEXT`
- **`study_logs`**: `(user_id, study_date) PK`, `seconds_studied INTEGER`, `questions_completed INTEGER`, `game_xp_earned INTEGER`
- **`game_scores`**: `id INTEGER PK AUTOINCREMENT`, `user_id TEXT`, `game TEXT`, `score INTEGER`, `xp_awarded INTEGER`, `created_at TEXT`

---

## 4. API Specification

| Method & Path | Purpose | Status Codes |
|---|---|---|
| `POST /api/auth/register` | Create user (`name`, `email`, `password`), issue JWT | `201`, `400`, `409` |
| `POST /api/auth/login` | Verify credentials, issue JWT | `200`, `400`, `401` |
| `POST /api/auth/guest` | Create/reuse guest session via `sq_guest_id` cookie | `200`/`201` |
| `GET /api/auth/me` | Return current user (JWT or guest) | `200`, `401` |
| `GET /api/subjects` | Subjects with total count + user's completed count | `200` |
| `GET /api/questions` | List questions without `answerMarkdown`; filter by `subject`, `type`, `q` | `200` |
| `GET /api/questions/:id` | Full question including `answerMarkdown` | `200`, `404` |
| `GET /api/progress` | `{ completedIds, bookmarks, timeSpentByQuestion, notesByQuestion, xp, level, streak, lastStudiedAt, studyDays }` | `200`, `401` |
| `POST /api/progress/complete` | `{ id, seconds }` -> mark done, award 15 XP (+5 speed bonus if `seconds <= suggestedMinutes*60`), update streak/heatmap | `200`, `400`, `404` |
| `POST /api/progress/bookmark` | `{ id, on }` -> toggle bookmark | `200`, `400`, `404` |
| `POST /api/progress/time` | `{ id, seconds }` -> persist incremental time spent | `200`, `400`, `404` |
| `POST /api/progress/notes` | `{ id, notes }` -> save per-question personal notes | `200`, `400`, `404` |
| `POST /api/game-scores` | `{ game, score }` -> store score, award capped daily arcade XP | `201`, `400` |
| `GET /api/leaderboard` | `?game=` -> top scores per game + user's personal best | `200` |

---

## 5. Task List

### Phase 1: Workspace & Backend Foundation
- [ ] **1.1** Initialize root `package.json` (`concurrently`, `seed`, `dev`, `build`, `test`, `lint`), `.env.example`, `.prettierrc`, and ESLint configuration.
- [ ] **1.2** Scaffold `server/` (TypeScript, Express, `better-sqlite3`, `zod`, `bcrypt`, `jsonwebtoken`, `cookie-parser`, `cors`, `helmet`, `morgan`, `express-rate-limit`).
- [ ] **1.3** Implement SQLite schema (`server/src/db/schema.ts`) and idempotent seeder (`server/src/db/seed.ts`) loading `data/questions.json` verbatim.
- [ ] **1.4** Implement auth routes (`/register`, `/login`, `/guest`, `/me`), subjects/questions routes, progress/notes routes, and game-scores/leaderboard routes with centralised error handling.
- [ ] **1.5** Write 12+ Vitest + Supertest integration tests (`server/tests/api.test.ts`) covering auth, guest cookie, subjects, question filters, 404s, progress/XP/streak, bookmarks, and game scores/leaderboard; run and verify all pass.

### Phase 2: Frontend Shell, Design System & Core Study Flow
- [ ] **2.1** Scaffold `client/` (Vite + React 18 + TypeScript strict + Tailwind CSS + Framer Motion + Zustand + React Router v6 + `react-markdown` + `remark-gfm` + `rehype-highlight` + Three.js / R3F / Drei).
- [ ] **2.2** Build design tokens & themes (Dark Neon default `#0b1020`, `#7c5cff`, `#22d3ee`, `#a3e635`, glassmorphism, 16px radius, grid background, JetBrains Mono + Space Grotesk/Inter, plus matching Light theme) and Settings support (reduce-motion, sound, font size, high-contrast code).
- [ ] **2.3** Implement Zustand stores (`useAuthStore`, `useStudyStore`, `useUiStore`) with API sync + `localStorage` offline mirror, toast system, and Web Audio sound utility.
- [ ] **2.4** Build `AppShell` (top nav, mobile bottom nav, auth modal, persistent Pomodoro side widget, floating **"I'm bored 😵"** button).
- [ ] **2.5** Build Question Library (`/library`) with subject grouping, filter chips (subject, type, completed/pending/bookmarked), instant search, badges, and skeleton/empty/error states.
- [ ] **2.6** Build Study View (`/q/:id`):
  - Left question pane + `needsSyllabusCheck` amber banner & ⚠️ line highlighting.
  - Right tabs (`Answer` | `Code` for coding | `Notes` saved to backend).
  - Markdown renderer with GFM tables, line-numbered syntax-highlighted code blocks, copy button, and high-contrast theme toggle.
  - `markdownSteps.ts` **"Reveal in steps"** mode (`→` key) + **"Show full answer"** toggle.
  - Static **Sample Case Runner Panel** parsed from coding prompts.
  - Timestamp-accurate `QuestionTimer` (ring + `mm:ss`, Start/Pause/Reset/+5m, end toast with subtle pulse, 2× time gentle game nudge).
  - Keyboard shortcuts (`J`/`K` prev/next, `Space` timer, `B` bookmark, `→` next step).

### Phase 3: 3D Experiences & Dashboard
- [ ] **3.1** Build `HeroPlanet` (lazy-loaded `@react-three/fiber` + `@react-three/drei` low-poly floating cluster, particles, mouse-parallax camera, subtle bloom/glow, 60fps cap, WebGL/mobile/reduce-motion 2D fallback).
- [ ] **3.2** Build 4 `SubjectCard3D` perspective-tilt cards with distinct 3D meshes (DB cylinder, Bell-curve bars/mesh, Neural-node sphere, Rotating DSA cube) and proper disposal.
- [ ] **3.3** Build `TowerOfMarks` (interactive 45-block 3D stack that lights up completed questions, OrbitControls, click block to navigate to `/q/:id`).
- [ ] **3.4** Build Dashboard (`/`) integrating 3D Hero, "Continue where you left off" CTA, Marks Covered (`X / 675`), XP/level bar, daily streak flame, Subject Cards, Tower of Marks, and Study Heat-Map Calendar.

### Phase 4: Exam Mode, Break Arcade (6 Games + Quiz Blitz) & 404
- [ ] **4.1** Build Exam Mode (`/exam`): subject selector, 5 random questions, timestamp-accurate overall timer, hidden answers until Submit, 0–15 self-grading per question, score breakdown.
- [ ] **4.2** Build `GameShell` + `BreakArcadeModal` (5-min break timer preserving paused study timer) + `/arcade` route + Leaderboard tab + daily arcade XP cap.
- [ ] **4.3** Implement the 6 lazy-loaded mini-games + Quiz Blitz:
  1. `SnakeGame` (canvas, WASD/Arrows/Swipe)
  2. `Game2048` (animated tiles, keyboard/swipe)
  3. `MemoryMatchGame` (tech/exam emojis, timer + moves)
  4. `TypingSprintGame` (real terms/code from loaded answers, WPM + accuracy)
  5. `BugDodgerGame` (Flappy-style 3D-ish parallax canvas)
  6. `BlockStack3D` (Three.js moving block stacker)
  7. `QuizBlitz` (30s rapid-fire True/False from bold terms in completed answers)
- [ ] **4.4** Build Settings (`/settings`) and custom 404 (`/404` / `*`) with a playable mini easter-egg game.

### Phase 5: Documentation, QA & Browser Verification
- [ ] **5.1** Write `docs/ARCHITECTURE.md` (with Mermaid diagram of Client, API, SQLite) and update `README.md` with clean-machine setup steps (`npm install && npm run seed && npm run dev`).
- [ ] **5.2** Run `npx tsc --noEmit` (strict), ESLint, `npm test` (API tests), and production `npm run build` — verify zero errors/warnings.
- [ ] **5.3** Launch the app via `npm run dev` outside/inside browser verification, test Dashboard, Library, at least one question from each of the 4 subjects (checking tables, code, ⚠️ banner, timers, step reveal), Exam Mode, 3D Tower, and 3+ mini-games; verify zero console errors and capture screenshots into a walkthrough artifact.
