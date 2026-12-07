# Antigravity prompt: "StudyQuest" exam-prep website

> **How to use:** Open Antigravity → create a new workspace folder → copy this whole project folder (`data/questions.json` must be inside it) → open **Agent Manager** → choose **Planning mode** → paste **MASTER PROMPT** below. After it finishes, paste the follow-up prompts one by one.

---

## MASTER PROMPT (copy everything between the lines)

```
You are a senior full-stack engineer and creative front-end developer. Build a complete, production-quality,
interactive exam-prep web app called **StudyQuest**. It turns a boring PDF question bank into a gamified study
experience with a 3D look, per-question timers and break-time mini games. It must feel like a real developer
built it (clean architecture, polished UI, smooth animation, zero console errors).

## 0. Ground rules
- Work in Planning mode: first write `PLAN.md` (architecture, folder tree, task list), then implement, then
  test in the browser and fix problems.
- The content already exists in `data/questions.json` (45 questions, each worth 15 marks). **Do NOT rewrite,
  shorten or "improve" any answer text.** Load it as-is. Answers are Markdown (tables, code blocks, bold).
- Never use localStorage-only persistence: save progress on the backend (see §3) and mirror it in
  localStorage as an offline fallback.
- No placeholder text, no lorem ipsum, no dead buttons.

## 1. Data shape (data/questions.json)
{ meta, subjects:[{name,count}], questions:[{ id, subject, type:"descriptive"|"coding", marks:15,
  suggestedMinutes, title, question, answerMarkdown, needsSyllabusCheck:boolean, language:"cpp"|null }] }
Subjects: Node.js + Express + MongoDB (10), Statistics & Data Analytics (10), Generative AI in Finance (10),
Data Structures & Algorithms Coding (15).

## 2. Tech stack
- Frontend: React 18 + Vite + TypeScript, Tailwind CSS, Framer Motion, Zustand (state),
  React Router, react-markdown + remark-gfm + rehype-highlight (or Shiki) for answers,
  **three.js via @react-three/fiber + @react-three/drei** for 3D.
- Backend: Node.js + Express (REST) with SQLite via better-sqlite3 (single file `studyquest.db`),
  validation with zod, CORS, helmet, morgan, dotenv. Simple JWT auth (register/login with bcrypt)
  so progress is per user; also allow "Continue as guest" (guest id stored in a cookie).
- Single command start: `npm run dev` runs client + server together (concurrently). Include `.env.example`,
  a clear README with setup steps, and ESLint/Prettier config.
- Seed script (`npm run seed`) loads `data/questions.json` into SQLite on first run.

## 3. Backend API
GET  /api/subjects                      -> subjects with counts + user's completed count
GET  /api/questions?subject=&type=&q=   -> list (no answer body), supports search + filters
GET  /api/questions/:id                 -> full question + answerMarkdown (404 if unknown)
GET  /api/progress                      -> {completedIds, bookmarks, timeSpentByQuestion, xp, level, streak, lastStudiedAt}
POST /api/progress/complete {id, seconds}
POST /api/progress/bookmark {id, on}
POST /api/game-scores {game, score}     GET /api/leaderboard?game=
POST /api/auth/register | /login | GET /api/auth/me
Use proper status codes (201, 400, 401, 404), centralised error middleware, input validation, and rate limiting.
Write at least 10 Vitest/Supertest tests for the API.

## 4. Core study experience
1. **Landing / dashboard** (route `/`): animated 3D hero (see §5), big "Continue where you left off" button,
   progress rings per subject, XP/level bar, daily streak flame, "marks covered: X / 675" counter
   (45 questions x 15 marks), and a heat-map calendar of study days.
2. **Question library** (`/library`): cards grouped by subject with filter chips (subject, descriptive/coding,
   completed/pending/bookmarked) and instant search. Each card shows title, type badge, 15-mark badge,
   suggested time and a status tick.
3. **Study view** (`/q/:id`) - the heart of the app:
   - Left: question text. Right: tabs **Answer | Code (coding only) | Notes**.
   - **Per-question countdown timer** using `suggestedMinutes` (ring + mm:ss). Start / pause / reset; +5 min
     button; when time ends show a friendly toast with confetti-free subtle pulse and offer "Mark done",
     "Add 5 more minutes" or "Take a break".
   - Answers are NOT shown all at once: add a **"Reveal in steps"** reading mode that splits the markdown at
     bold headings/`##`/paragraph groups and reveals one chunk at a time with a "Next" button (keyboard: →).
     Also a "Show full answer" toggle. This is what makes it less boring than a PDF.
   - Code blocks: syntax highlighting, copy button, line numbers, language label. For coding questions add a
     **sample-case runner panel**: static table of sample inputs/expected outputs taken from the question text
     (no code execution needed on the server).
   - If `needsSyllabusCheck` is true, show a clear amber banner: "This answer has a syllabus-specific item.
     Verify the highlighted ⚠️ line against your class notes."
   - Mark complete (+XP: 15 per question, + bonus if finished within the suggested time), bookmark,
     previous/next navigation, and keyboard shortcuts (J/K next/prev, Space start/pause timer, B bookmark).
4. **Focus & break system**: a Pomodoro-style side widget. After every 25 minutes of study (configurable
   in Settings) or whenever the user clicks the **"I'm bored 😵"** floating button, open the **Break Arcade**
   (§6) in a full-screen modal with a 5-minute break timer. When the break ends, return to the same question
   with the timer paused state preserved. Also trigger a gentle "Try a 3-min game?" suggestion if the user has
   been on one question for 2x its suggested time.
5. **Exam mode** (`/exam`): pick a subject, picks 5 random questions, one overall timer (sum of suggested
   minutes), answers hidden until "Submit"; then self-grade each question 0-15 and show a score summary.
6. **Settings**: theme (dark neon default + light), reduce-motion toggle, sound on/off, font size,
   break interval, high-contrast code theme.

## 5. 3D requirements (must be real, not fake CSS)
- **Hero scene** (react-three-fiber): a floating low-poly "knowledge planet" or rotating torus-knot/icosahedron
  cluster with subtle bloom, particles and mouse-parallax camera; lazy-loaded, 60 fps, with a graceful 2D
  gradient fallback for mobile / reduce-motion / no-WebGL.
- **3D subject cards**: tilt-on-hover cards (react-tilt style with real perspective transforms) for the four
  subjects; each has a small 3D icon (e.g. a rotating cube for DSA, DB cylinder for MongoDB, bell-curve mesh
  for Statistics, neural-node sphere for GenAI) rendered in its own tiny Canvas or as GLSL-free meshes.
- **3D progress**: a "Tower of Marks" - a 3D stack of 45 blocks that light up as questions are completed
  (orbit controls, click a block to open that question).
- Use `drei` helpers (Float, Environment, OrbitControls, Text, Stars). Dispose geometries/materials properly.

## 6. Break Arcade (all playable, keyboard + touch, built from scratch, no external game libs)
Implement these 6 mini-games as separate lazy-loaded components with a shared GameShell (score, pause, restart,
best score, sound toggle):
1. **Snake** (canvas, swipe/arrow/WASD).
2. **2048** (animated tiles).
3. **Memory Match** with tech/exam emojis, timer + move counter.
4. **Typing Sprint**: types real terms/code snippets taken from the loaded answers (so it doubles as revision);
   shows WPM + accuracy.
5. **Flappy-style "Bug Dodger"** in 3D-ish parallax canvas.
6. **3D Cube Tap / "Block Stack"** using three.js: stack moving blocks as high as possible.
Plus a **"Quiz Blitz"** (not a game shell): 30-second rapid-fire True/False built automatically from
bold key terms of the answers the user already completed.
Games award XP (cap per day so people still study), save high scores to `/api/game-scores`, and show a
leaderboard tab. Each game must be bug-free, fair, and have a clear start screen with controls.

## 7. Design system
- Dark "developer / terminal-meets-neon" look: deep navy (#0b1020), electric violet (#7c5cff), cyan (#22d3ee),
  lime accent (#a3e635), soft glass-morphism panels, 16px radius, subtle grid background, JetBrains Mono for
  code and Inter/Space Grotesk for text. Provide a matching light theme.
- Micro-interactions everywhere (Framer Motion): page transitions, hover lifts, animated counters, skeleton
  loaders, toasts, animated tabs. Respect `prefers-reduced-motion`.
- Fully responsive (mobile first; bottom nav on phones), accessible (focus rings, aria labels, contrast AA,
  keyboard operable timer and games), Lighthouse performance > 85: code-split routes and games, lazy-load
  3D, compress assets, use `Suspense`.
- Empty/loading/error states for every screen. A custom 404 page with a small game easter-egg.

## 8. Quality bar / definition of done
- `npm install && npm run seed && npm run dev` works on a clean machine; README documents it.
- All 45 questions render correctly (tables, code, bold, lists) - open at least one question per subject and
  take screenshots to verify.
- Timers are accurate (use timestamps, not setInterval drift) and survive tab switching and refresh.
- No console errors/warnings, TypeScript strict passes, ESLint passes, API tests pass.
- Provide a short `docs/ARCHITECTURE.md` with a diagram (Mermaid) of client, API and database.
- At the end, run the app in the Antigravity browser, record a walkthrough artifact (screenshots of dashboard,
  study view, 3D tower, and 3 games), and list anything you could not finish.
```

---

## FOLLOW-UP PROMPTS (paste one at a time after the master prompt finishes)

**1. Polish pass**
```
Review the running app like a picky senior designer. Fix spacing, alignment, font sizes, contrast, and
animation jank on every route at 375px, 768px and 1440px widths. Make sure the 3D hero never drops below 50 fps
on a mid-range laptop (reduce particle count / pixel ratio cap of 1.5 if needed). Add loading skeletons where
missing. Show before/after screenshots.
```

**2. Content QA**
```
Write a script `npm run check:content` that validates data/questions.json: 45 unique ids, every question has
non-empty question and answerMarkdown, all fenced code blocks are closed, and every coding question has a
```cpp block. Then open each of the 45 questions in the browser and confirm the markdown tables and code
render without overflowing the screen (horizontal scroll inside the block only). Report any failures; do not
edit the answer text itself.
```

**3. Extra fun (optional)**
```
Add: (a) achievements/badges (First Blood, 5-day streak, Subject Master, Speed Reader, Arcade Champion) with a
3D trophy shelf, (b) a spaced-repetition "Revise" queue that resurfaces completed questions after 1, 3 and 7
days, (c) a global command palette (Ctrl+K) to jump to any question or game, (d) PWA support so it works offline,
(e) an "Export my progress" button that downloads a PDF study report.
```

**4. Deploy**
```
Prepare deployment: Dockerfile + docker-compose.yml, a production build script, environment variable docs, and
step-by-step instructions to deploy the frontend on Vercel/Netlify and the API on Render/Railway. Add a GitHub
Actions workflow that runs lint, tests and build on every push.
```

---

## Tips for best results in Antigravity
- Keep **Planning mode** on for the master prompt, then switch to **Fast mode** for small fixes.
- If the agent runs long, say: "Continue from PLAN.md; do the next unchecked task only."
- If a game feels buggy, ask the agent to *"open the game in the browser, play it for 60 seconds, and fix every issue you notice."*
- Ask for **screenshots/recordings as artifacts** so you can verify visually.
