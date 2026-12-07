# StudyQuest Architecture

StudyQuest is a full-stack interactive exam-preparation platform built around the 45-question (675-mark) Semester 3 question bank in `data/questions.json`.

## System Diagram

```mermaid
flowchart LR
    U[Student Browser] --> FE[React 18 + Vite + TS Client]
    FE -->|Three.js R3F / Drei| R3F[3D Hero, Subject Cards, Tower of Marks]
    FE -->|Zustand + Timestamp Timers| LS[(localStorage Offline Mirror)]
    FE -->|REST JSON + JWT / Guest Cookie| API[Express API Server]
    API -->|Zod Validation + Auth Middleware| SVC[Routes: auth, subjects, questions, progress, games]
    SVC -->|better-sqlite3| DB[(studyquest.db SQLite)]
    SEED[npm run seed] -->|Reads verbatim| JSON[(data/questions.json)]
    SEED --> DB
```

## Key Layers

1. **Client (`client/`)**:
   - **Routing & Code Splitting**: React Router v6 lazy-loads routes (`/`, `/library`, `/q/:id`, `/exam`, `/arcade`, `/settings`, `*`), 3D canvases (`HeroPlanet`, `TowerOfMarks`, `BlockStack3D`), and the 6 Break Arcade mini-games + Quiz Blitz.
   - **Timers**: Question countdowns, Pomodoro focus intervals, Exam Mode timers, and Break Arcade timers compute elapsed/remaining time from `Date.now()` anchors so tab switching and page refreshes never drift.
   - **Markdown & Sample Cases**: `react-markdown` + `remark-gfm` + `rehype-highlight` render tables, syntax-highlighted code with line numbers and copy buttons, `⚠️` syllabus-check highlights, and chunked step-by-step reveals (`StepRevealReader`).
   - **Offline Mirror & Static Host Fallback**: Progress is persisted via REST API to SQLite and mirrored in `localStorage`. When deployed statically without an API host, the client transparently falls back to bundled `data/questions.json` + local progress.

2. **Server (`server/`)**:
   - **Express + SQLite**: Uses `better-sqlite3` (`studyquest.db`) with tables for `users`, `subjects`, `questions`, `user_progress`, `user_stats`, `study_logs`, and `game_scores`.
   - **Auth**: Supports `bcrypt` + JWT (`register` / `login`) and zero-friction `Continue as guest` (`sq_guest_id` cookie).
   - **Security & Validation**: `helmet`, `cors`, `express-rate-limit`, `zod` request schemas, and centralised error middleware.
