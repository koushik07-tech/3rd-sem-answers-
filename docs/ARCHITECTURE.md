# StudyQuest Architecture

StudyQuest is a full-stack interactive exam-preparation platform built around the 45-question (675-mark) Semester 3 question bank in `data/questions.json`, protected by mandatory JWT `httpOnly` cookie authentication.

## System Diagram

```mermaid
flowchart LR
    U[Student / Admin Browser] --> GATE{ProtectedRoute}
    GATE -->|Unauthenticated| AUTH["/login & /register (3D AuthLayout)"]
    GATE -->|Authenticated| FE[React 18 + Vite + TS Client]
    GATE -->|role === admin| ADMIN["/admin Registered Users + CSV"]
    FE -->|Three.js R3F / Drei| R3F[3D Hero, Subject Cards, Tower of Marks]
    FE -->|Zustand + Timestamp Timers| LS[(localStorage Mirror)]
    FE -->|httpOnly JWT Cookie sq_token| API[Express API Server]
    API -->|Zod + Rate Limit + Lockout| AUTH_R["/api/auth/register & /login & /me & /logout"]
    API -->|requireAuth 401 Gate| SVC[Routes: subjects, questions, progress, games]
    API -->|requireAdmin 403 Gate| ADM_R["/api/admin/users"]
    SVC -->|better-sqlite3| DB[(studyquest.db SQLite)]
    ADM_R -->|better-sqlite3| DB
    SEED[npm run seed] -->|Reads verbatim + bcrypt cost 12 admin| DB
```

## Key Layers

1. **Authentication & Role Gate**:
   - **Frontend**: `ProtectedRoute` waits for `GET /api/auth/me` and redirects unauthenticated visitors to `/login` (preserving `location.state.from`). `/admin` requires `user.role === 'admin'`. Any `401` response triggers auto-logout and a `"Session expired"` toast.
   - **Backend**: Passwords are hashed with `bcrypt` (cost 12). JWTs (7d or 30d with Remember me) are issued in `httpOnly`, `sameSite=lax`, `secure` (in production) cookies. `/api/auth/login` and `/api/auth/register` are rate-limited (10 requests / 15 min / IP) with temporary per-email lockout after repeated failed logins. All non-auth API routes return `401` when unauthenticated; `/api/admin/users` returns `403` for non-admin students.
2. **Client (`client/`)**:
   - Lazy-loaded routes, 3D scenes (`HeroPlanet`, `TowerOfMarks`, `BlockStack3D`), and 6 Break Arcade mini-games + Quiz Blitz.
   - Timestamp-based timers (`Date.now()` anchors) for questions, Pomodoro, Exam Mode, and breaks.
3. **Server (`server/`)**:
   - Express + `better-sqlite3` (`studyquest.db`) linking `user_progress`, `user_stats`, `study_logs`, and `game_scores` to `users.id`.
