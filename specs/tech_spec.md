# **Technical Specification Document**

**Product**: _Aura_ – AI-Powered Personal Productivity Assistant  
**Version**: 1.0  
**Date**: December 6, 2025

---

## **1. Executive Summary**

_Aura_ is an intelligent, all-in-one productivity platform that unifies task management, note-taking, and contextual AI assistance into a single, privacy-first experience. By leveraging user behavior patterns, calendar commitments, communication history, and real-time context, Aura provides proactive, personalized insights—such as auto-summarized meeting notes, dynamic task prioritization, and smart scheduling suggestions. Built for knowledge workers, remote teams, and solo creators, Aura reduces cognitive load and eliminates app-switching fatigue through deep integrations and adaptive intelligence.

The MVP targets individual professionals (B2C) with a freemium model, with enterprise (B2B) capabilities planned for V2.

---

## **2. System Overview**

### **Scope**

✅ **In Scope**:

- User onboarding & profile setup
- Task management (CRUD, due dates, tags, status)
- Rich note-taking with markdown & AI enhancement
- Meeting transcription & summarization (via audio upload or calendar sync)
- AI task prioritization engine
- Two-way sync with Google Calendar, Gmail, Notion, Trello
- Daily digest & proactive recommendations
- User analytics dashboard (productivity trends)

### **Objectives**

| Goal                     | Metric                                                              |
| ------------------------ | ------------------------------------------------------------------- |
| Reduce app-switching     | >60% users connect ≥2 external tools                                |
| Increase task completion | 25% avg. increase in weekly completed tasks (measured over 30 days) |
| User retention           | >40% Day-30 retention                                               |
| Time saved               | Avg. 1.5 hrs/week saved on admin tasks                              |

---

## **3. Core Features & Functional Requirements**

| Feature                      | Functional Requirements                                                                                                                                                            |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **User Auth & Profile**      | - Email/password + OAuth (Google, GitHub)<br>- Profile: name, timezone, work hours, productivity goals                                                                             |
| **Task Management**          | - Create/edit/delete tasks<br>- Due dates, recurring tasks, tags, priority levels (auto/manual)<br>- Drag-and-drop board view (Kanban)<br>- Subtasks & attachments                 |
| **Smart Notes**              | - Rich text + markdown editor<br>- AI: “Summarize”, “Expand”, “Translate”, “Extract Action Items”<br>- Auto-link to related tasks/meetings                                         |
| **Meeting Assistant**        | - Upload audio (.mp3, .wav) → Whisper API → transcript → OpenAI summary<br>- Auto-create from Google Meet/Zoom via calendar detection<br>- Extract decisions, owners, next steps   |
| **AI Prioritization Engine** | - Daily priority score per task based on: deadline proximity, user historical completion rate, calendar availability, email urgency signals<br>- Re-ranks tasks at 6 AM local time |
| **Integrations**             | - Google Calendar: 2-way sync<br>- Gmail: scan for deadlines/commitments (read-only)<br>- Notion/Trello: import/export tasks & pages                                               |
| **Daily Digest**             | - Email + in-app notification with: top 3 priorities, overdue tasks, meeting summaries, focus time blocks                                                                          |

---

## **4. User Flows & Wireframe Descriptions**

### **Key Flows**:

1. **Onboarding**:  
   Sign up → connect calendar/email → set work hours → import existing tasks (Notion/Trello) → create first note.

2. **Post-Meeting Workflow**:  
   User uploads meeting audio → system transcribes → AI generates summary → user edits → auto-creates tasks → tasks appear in “Today” view.

3. **Morning Routine**:  
   User opens app → sees AI-ranked task board → clicks “Focus Mode” → blocks 90-min slot in calendar → starts working.

### **Wireframe Overview (Figma-style)**:

- **Dashboard**: Left nav (Tasks, Notes, Meetings, Digest), central task board, right AI sidebar (suggestions)
- **Note Editor**: Split view—editor left, AI tools right (contextual buttons)
- **Meeting Detail**: Transcript (collapsible), AI summary (editable), “Create Tasks” CTA
- **Settings**: Integration toggles, AI behavior preferences (e.g., “Be more aggressive with deadlines”)

---

## **5. Database Schema**

**DB**: PostgreSQL (hosted on Supabase)  
**ORM**: Drizzle ORM (for TypeScript safety)

```sql
-- Users
users (
  id UUID PK,
  email TEXT UNIQUE,
  name TEXT,
  timezone TEXT,
  work_start TIME,
  work_end TIME,
  created_at TIMESTAMPTZ
)

-- Tasks
tasks (
  id UUID PK,
  user_id UUID FK → users.id,
  title TEXT,
  description TEXT,
  status ENUM('todo', 'in_progress', 'done'),
  priority_score FLOAT, -- 0.0 to 1.0 (AI-generated)
  due_date TIMESTAMPTZ,
  is_recurring BOOLEAN,
  recurrence_rule TEXT, -- iCal format
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)

-- Notes
notes (
  id UUID PK,
  user_protected BOOLEAN DEFAULT false,
  title TEXT,
  content TEXT, -- markdown
  meeting_id UUID NULL FK → meetings.id,
  created_at TIMESTAMPTZ
)

-- Meetings
meetings (
  id UUID PK,
  user_id UUID FK,
  title TEXT,
  transcript TEXT,
  summary TEXT,
  audio_url TEXT,
  start_time TIMESTAMPTZ,
  end_time TIMESTAMPTZ,
  source ENUM('upload', 'google_meet', 'zoom')
)

-- Integrations
integrations (
  id UUID PK,
  user_id UUID FK,
  service ENUM('google_calendar', 'gmail', 'notion', 'trello'),
  access_token TEXT ENCRYPTED,
  refresh_token TEXT ENCRYPTED,
  enabled BOOLEAN
)

-- Task_Notes (M:N)
task_notes (
  task_id UUID FK,
  note_id UUID FK
)
```

---

## **6. API Specifications**

**Base URL**: `https://api.aura.app/v1`  
**Auth**: Bearer JWT (issued after login)

| Endpoint                       | Method | Description             | Request                             | Response                                                     |
| ------------------------------ | ------ | ----------------------- | ----------------------------------- | ------------------------------------------------------------ |
| `/auth/login`                  | POST   | Email/password login    | `{email, password}`                 | `{token, user}`                                              |
| `/tasks`                       | GET    | List tasks (filterable) | `?status=todo&due_after=2025-12-07` | `[Task]`                                                     |
| `/tasks`                       | POST   | Create task             | `{title, due_date, ...}`            | `Task`                                                       |
| `/notes/ai/enhance`            | POST   | AI process note         | `{note_id, action: "summarize"}`    | `{enhanced_content}`                                         |
| `/meetings/transcribe`         | POST   | Upload + transcribe     | `multipart/form-data (audio)`       | `{meeting_id, status: "processing"}`                         |
| `/integrations/google/connect` | GET    | OAuth redirect          | —                                   | Redirect to Google                                           |
| `/digest/today`                | GET    | Get daily digest        | —                                   | `{priorities: [Task], overdue: [Task], meetings: [Meeting]}` |

_All responses follow: `{data: ..., error: null}` or `{data: null, error: {...}}`_

---

## **7. System Architecture**

```
[Frontend: Next.js]
        ↓ (HTTPS)
[API Gateway: Vercel Edge Functions]
        ↓
[Auth Service] ←→ [JWT → PostgreSQL]
[Task Service]
[Note Service]
[AI Orchestration Service] ←→ [OpenAI/Anthropic, Whisper API]
[Integration Service] ←→ [Google APIs, Notion API, Trello API]
        ↓
[PostgreSQL (Supabase)] ←→ [Redis (caching, rate limiting)]
        ↓
[Blob Storage: Vercel Blob / S3] ← (meeting audio)
```

- **Async Processing**: Meeting transcription → queued via **Upstash Redis Queue**
- **AI Pipeline**: Audio → Whisper → summary prompt → OpenAI → store → notify
- **Real-time**: Task updates via Supabase Realtime (WebSockets)

---

## **8. Technology Stack (Your Preferred Stack)**

| Layer                  | Technology                                             | Version / Notes                                        |
| ---------------------- | ------------------------------------------------------ | ------------------------------------------------------ |
| **Frontend Framework** | Next.js (App Router)                                   | v15 (React 19, Server Components enabled)              |
| **Styling**            | Tailwind CSS                                           | v4.0 + `@tailwindcss/typography`, `@tailwindcss/forms` |
| **UI Components**      | [shadcn/ui](https://ui.shadcn.com)                     | Customized, self-hosted (no external dependencies)     |
| **Icons**              | [Lucide React](https://lucide.dev)                     | Tree-shakable, 1:1 replacement for Feather Icons       |
| **State Management**   | Zustand                                                | v5.0 (for global UI & user session state)              |
| **Backend Runtime**    | Node.js                                                | v22.x (LTS)                                            |
| **Backend Framework**  | Express.js                                             | v4.21+                                                 |
| **Database**           | PostgreSQL                                             | v16 (hosted on Supabase or Neon)                       |
| **ORM**                | Drizzle ORM                                            | v0.30+ (with PostgreSQL driver)                        |
| **Auth**               | JWT (stateless) + bcrypt                               | `jsonwebtoken`, `bcryptjs` (or native `bcrypt`)        |
| **API Style**          | RESTful (JSON over HTTPS)                              | —                                                      |
| **Deployment**         | Frontend: Vercel<br>Backend: Render / Fly.io / AWS EC2 | —                                                      |
| **Testing**            | Vitest (unit), Playwright (E2E), Supertest (API)       | —                                                      |

> ✅ All tools are **open-source**, **TypeScript-first**, and **production-ready**.

---

## **Key Adjustments from Original Spec**

### **Backend Architecture**

- Replaced Bun/Hono with **Node.js + Express.js**
- REST API endpoints only (no GraphQL or tRPC)
- JWT stored in **HTTP-only cookies** (secure, XSS-safe)
- Password hashing: `bcrypt` with **salt rounds = 12**

### **Frontend Architecture**

- **Next.js App Router** (not Pages Router)
- **Server Components** for data fetching (e.g., dashboard, task list)
- **Client Components** only where interactivity needed (e.g., drag-and-drop, AI buttons)
- **Zustand** for:
  - Auth state (`isAuthenticated`, `user`)
  - UI state (`sidebarOpen`, `focusMode`)
  - Optimistic updates (e.g., task toggle before API response)

### **ORM & Database**

- **Drizzle ORM** schema defined in `drizzle/schema.ts`
- Migrations via **Drizzle Kit** (`drizzle-kit push` or `migrate`)
- Uses **PostgreSQL native types**: `timestamp`, `uuid`, `jsonb` (for AI metadata)

### **Auth Flow**

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant DB

    User->>Frontend: Enter email/password
    Frontend->>Backend: POST /api/auth/login {email, password}
    Backend->>DB: SELECT user WHERE email = ?
    DB-->>Backend: user (with hashed password)
    Backend->>Backend: bcrypt.compare(password, hash)
    alt valid
        Backend->>Backend: jwt.sign({id}, secret, {expiresIn: '15m'})
        Backend->>Frontend: Set-Cookie: token=xxx; HttpOnly; Secure; Path=/; SameSite=Strict
        Frontend->>User: Redirect to /dashboard
    else invalid
        Backend->>Frontend: 401 Unauthorized
    end
```

### **Folder Structure (Backend - Express)**

```
/backend
  ├── src/
  │   ├── routes/
  │   │   ├── auth.routes.ts
  │   │   ├── tasks.routes.ts
  │   │   └── ...
  │   ├── controllers/
  │   ├── middleware/
  │   │   ├── auth.middleware.ts  // verifyJWT
  │   │   └── error.middleware.ts
  │   ├── services/
  │   │   └── ai.service.ts       // OpenAI/Whisper calls
  │   ├── drizzle/
  │   │   ├── schema.ts
  │   │   └── db.ts               // db connection
  │   ├── utils/
  │   │   └── bcrypt.util.ts
  │   └── server.ts
  ├── .env
  └── package.json
```

### **Frontend State (Zustand Example)**

```ts
// stores/useAuthStore.ts
import { create } from "zustand";

interface AuthState {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  login: (token, user) => {
    set({ token, user });
    // Token already in HttpOnly cookie — no localStorage
  },
  logout: () => {
    // Frontend: clear state
    set({ user: null, token: null });
    // Backend: optional /api/auth/logout to clear cookie
  },
}));
```

---

## **API Endpoint Example (Express + REST)**

**Create Task**

```ts
// POST /api/tasks
// Protected route (requires JWT)

// Request Body
{
  "title": "Review Q4 roadmap",
  "description": "Check timeline with eng leads",
  "due_date": "2025-12-20T10:00:00Z",
  "tags": ["planning", "q4"]
}

// Success Response (201)
{
  "data": {
    "id": "uuid-123",
    "title": "Review Q4 roadmap",
    "status": "todo",
    "priority_score": 0.78,
    "due_date": "2025-12-20T10:00:00Z",
    "created_at": "2025-12-06T08:30:00Z"
  }
}
```

**Auth Middleware (Express)**

```ts
// middleware/auth.middleware.ts
import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

export const authenticateToken = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const token = req.cookies.token; // from httpOnly cookie
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
    req.userId = decoded.id; // attach to request
    next();
  } catch (err) {
    return res.status(403).json({ error: "Invalid token" });
  }
};
```

---

## **Drizzle ORM Schema Snippet**

```ts
// drizzle/schema.ts
import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  jsonb,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  password_hash: text("password_hash").notNull(), // bcrypt hash
  timezone: text("timezone").default("UTC"),
  created_at: timestamp("created_at").defaultNow(),
});

export const tasks = pgTable("tasks", {
  id: uuid("id").primaryKey().defaultRandom(),
  user_id: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status", { enum: ["todo", "in_progress", "done"] }).default(
    "todo"
  ),
  priority_score: doublePrecision("priority_score"), // AI-generated
  due_date: timestamp("due_date"),
  created_at: timestamp("created_at").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow(),
});
```

---

## **Deployment Notes**

- **Frontend**:

  - `next build` → deployed on **Vercel** (automatic SSR, ISR, Edge Config)
  - Environment variables: `NEXT_PUBLIC_*` for frontend, others secured

- **Backend**:

  - `npm start` (Node + Express) → deployed on **Render** (Web Service) or **Fly.io**
  - PostgreSQL URL injected via env var
  - CORS configured to allow only `https://aura.vercel.app`

- **Drizzle Migrations**:  
  Run `drizzle-kit migrate` during deploy (via Render deploy hook or Fly.io release command)

---

## **9. Security Requirements**

- **Auth**: OAuth 2.0 + email/password (bcrypt). JWT with 15-min expiry, refresh token (7 days).
- **AuthZ**: Row-level security (RLS) in Supabase. All queries scoped to `user_id`.
- **Data Encryption**:
  - At rest: Supabase TDE
  - In transit: TLS 1.3
  - Secrets: Vercel Environment Variables + Supabase Vault (for API keys)
- **Compliance**: GDPR-ready (data export/delete), SOC 2 Type I target by V2.
- **Audit**: Log all data access (via Supabase audit logs).

---

## **10. Performance & Scalability**

- **Target Latency**:
  - Task load: < 500ms
  - AI summary: < 8s (async, with progress UI)
- **Scalability**:
  - Stateless backend → auto-scale on Vercel/Render
  - AI queue → decouples heavy processing
  - CDN for static assets (Vercel Edge Network)
- **Rate Limiting**: 100 req/min per user (Redis token bucket)

---

## **11. Third-Party Integrations**

| Service          | Purpose                       | Auth Method               |
| ---------------- | ----------------------------- | ------------------------- |
| Google Calendar  | Sync events, detect meetings  | OAuth 2.0                 |
| Gmail            | Scan emails for deadlines     | OAuth 2.0 (read-only)     |
| Notion           | Import/export pages as notes  | OAuth 2.0                 |
| Trello           | Sync boards as task lists     | API Token                 |
| OpenAI/Anthropic | AI summarization, enhancement | API Key (rotated monthly) |
| Whisper API      | Speech-to-text                | API Key                   |

---

## **12. Testing Strategy**

| Type          | Tools                            | Coverage Target                           |
| ------------- | -------------------------------- | ----------------------------------------- |
| Unit          | Vitest                           | 80% (services, utils)                     |
| Integration   | Playwright (API routes)          | All core user flows                       |
| E2E           | Playwright (UI)                  | Onboarding, task creation, meeting upload |
| AI Validation | Custom eval suite (LLM-as-judge) | Summary accuracy > 85%                    |
| Load          | k6                               | 100 concurrent users                      |

---

## **13. Deployment & CI/CD**

- **Git Flow**: `main` (prod), `staging`, feature branches
- **CI**: Vercel Previews + GitHub Actions
  - On PR: run tests, lint, type-check
  - On merge to `staging`: deploy to staging, run E2E
  - On merge to `main`: deploy to prod, notify team
- **Infra**:
  - Frontend: Vercel
  - Backend: Vercel Edge Functions + Render (for long-running workers)
  - DB: Supabase Pro

---

## **14. Monitoring & Maintenance**

- **Error Tracking**: Sentry (frontend + backend)
- **Performance**: Vercel Analytics, Upstash Redis monitoring
- **AI Cost Control**: Daily quota alerts (OpenAI/Anthropic)
- **Backups**: Supabase daily backups (7-day retention)
- **On-call**: Developer on rotation (via Slack alerts)

---

## **15. Project Timeline (MVP: 10 Weeks)**

| Week | Milestone                                     |
| ---- | --------------------------------------------- |
| 1–2  | Auth, DB schema, core task/note CRUD          |
| 3–4  | Meeting upload + Whisper integration          |
| 5    | AI summary pipeline + prioritization engine   |
| 6    | Google Calendar & Gmail integration           |
| 7    | Notion/Trello sync                            |
| 8    | Daily digest + notification system            |
| 9    | Testing, security audit, performance tuning   |
| 10   | Soft launch (beta list), docs, marketing site |

---

## **16. Resource Allocation**

| Role                     | Responsibilities                         |
| ------------------------ | ---------------------------------------- |
| Fullstack Dev (You)      | Core app, API, integrations, AI pipeline |
| AI Consultant (Optional) | Prompt engineering, eval metrics         |
| Designer (Figma)         | UI/UX, component library                 |
| QA (You / Beta Users)    | Test plans, bug reporting                |

---

## **17. Risk Assessment**

| Risk                  | Mitigation                                          |
| --------------------- | --------------------------------------------------- |
| AI cost overrun       | Set hard daily limits; cache summaries              |
| Whisper latency       | Fallback: allow text paste if audio fails           |
| Google API changes    | Abstract integration layer; monitor changelogs      |
| Low user retention    | Build “Build in Public” feedback loop; iterate fast |
| Data privacy concerns | Clear privacy policy; opt-in for AI processing      |

---

## **18. Compliance & Regulatory**

- **GDPR**: Right to access/delete data (automated in settings)
- **CCPA**: Opt-out of data sharing (none done, so trivial)
- **COPPA**: Not applicable (13+ only, enforced at signup)
- **Accessibility**: WCAG 2.1 AA (via shadcn/ui + ARIA labels)

---

## **19. Documentation Standards**

- **Code**: Typed (TypeScript), JSDoc for public functions
- **API**: OpenAPI 3.0 spec (auto-generated via Hono)
- **User Guides**: In-app tooltips + Notion public docs
- **Internal**: Architecture Decision Records (ADRs) in `/docs`
- **Changelog**: Keep a `CHANGELOG.md` following Keep a Changelog spec

---

> ✅ **Next Step**: Approve this spec → Initialize repo → Build Week 1–2 features.  
> 💡 **Pro Tip**: Launch a waitlist page _before_ coding—validate demand in parallel.

Let me know if you'd like the **Figma wireframe templates**, **OpenAPI YAML**, or **ADR examples** next!
