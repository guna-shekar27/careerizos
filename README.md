# CareerizOS × Teamly — AI-Powered Career Operating System

**CareerizOS × Teamly** is a unified, end-to-end AI-powered career operating system for students — bridging personal career readiness (**14 CareerOS modules**) with collaborative student execution (**13 integrated Teamly modules**) inside one cohesive platform.

Built for **Google PromptWars (Hack2Skill)** with real MySQL persistence, deterministic scoring engines, structured LLM orchestration with transparent deterministic fallbacks, WCAG 2.2 AA accessibility alignment, and defense-in-depth security controls.

---

## Core Architecture

```text
client/ (React 19 + TypeScript + Vite 7 + Tailwind CSS v4 + Wouter + Radix UI + Recharts + @dnd-kit)
  ├── src/pages/                  # 14 CareerOS modules (Dashboard, Discover, Roadmap, Learn, Studio, Opportunities, Identity, Internships, Agent, Interview, Notifications, Vault, Settings, Docs)
  ├── src/modules/teamly/         # 13 integrated Teamly collaboration modules (Hub, Profile, Discover People, Find a Team, My Teams, Project Workspace, Hackathons, Learning, Messages, Contributions, Team AI Agent, Career Sync)
  └── src/contexts/               # CareerOS workspace state, multi-account switcher & demo profiles

shared/
  ├── careeros.ts                 # Zod schemas, Readiness Score, Skill Gap Analyzer, Role Match, deterministic 6-part Smart Next Step Engine
  └── teamly.ts                   # Explainable team/person compatibility engine, skill-gap coverage scoring, RBAC helpers, privacy projection

server/ (Node.js + Express 4 + tRPC v11 + Drizzle ORM + MySQL)
  ├── _core/index.ts              # Express server, security headers, 2MB payload limit, API/AI rate limiting, safe error handler
  ├── ai/engine.ts                # Structured JSON AI orchestration (Gemini / Manus LLM + deterministic grounded fallback)
  ├── ai/security.ts              # Prompt-injection sanitizer, safe URL validator, sliding-window API/AI rate limiter
  ├── routers/ai.ts               # CareerOS structured AI endpoints
  └── routers/teamly.ts           # Teamly persistence, team/study-group authorization, matching, Kanban, chat, peer feedback & Career Sync

drizzle/
  └── schema.ts                   # 25 relational MySQL tables covering users, student profiles, teams, memberships, invites, projects, tasks, comments, milestones, hackathons, study groups, messages, peer feedback & AI logs
```

---

## Key Capabilities

### CareerOS (14 Core Modules)
1. **Command Dashboard** — Live Readiness Score ring, **Smart Next Step Engine** (what, why, prerequisite, effort, expected outcome, direct CTA), Skill Gap analytics, and upcoming deadlines.
2. **Career Discovery** — Multi-stage assessment across Class 10, Class 11–12, Undergrad, Final-Year, and Career Switcher profiles.
3. **Dynamic Roadmap** — Short-, mid-, and long-term milestones synced live with Readiness Score.
4. **Learn & Upskill** — Skill gap comparison chart, curated study plans, and interactive Knowledge Checks.
5. **Project Build Studio** — Capstone blueprints, milestones, architecture notes, and README generation.
6. **Opportunities Radar** — Hackathons, scholarships, fellowships, and competitions with saved deadline reminders.
7. **Career Identity Studio** — Grounded resume summary, LinkedIn headline/about, and portfolio pitch derived strictly from verified student progress.
8. **Internship & Role Pipeline** — Match scoring and application tracker (`saved` → `applied` → `interviewing` → `offer`).
9. **AI Career Copilot & Weekly Action Plan** — Structured planning grounded in real account telemetry.
10. **Mock Interview Simulator** — Rubric-evaluated technical, behavioral, and admission Q&A.
11. **Notifications, Smart Schedule, Saved Vault & Workspace Settings** — Multi-profile switching, optional PIN lock, theme toggle, JSON export/import, and AI provider settings.

### Teamly Collaboration Suite (13 Integrated Modules)
- **Teamly Hub & Collaboration Profile** — Public collaboration profiles with skills, availability, goals, and strict privacy stripping (private email/phone never returned in discovery APIs).
- **Discover People & Find a Team** — Deterministic, explainable compatibility matching (complementary skills, goal overlap, availability, collaboration mode) with human-readable match rationales.
- **My Teams, Invites & Join Requests** — Role-based access control (`Team Owner`, `Team Leader`, `Project Manager`, `Developer`, `Designer`, `Contributor`), team capacity limits, duplicate invite prevention, and invite/request workflows.
- **Project Workspace** — Drag-and-drop Kanban board (`To Do`, `In Progress`, `Review`, `Done`), validated teammate assignment, task comments, and milestone tracking.
- **Hackathon Teams** — Dedicated sprint mode, checklist milestones, and role recruitment.
- **Collaborative Learning** — Study groups with membership-gated challenges, shared resources, and peer reviews.
- **Team Messages** — Dedicated team channels and project threads.
- **Activity, Contributions & Constructive Peer Feedback** — Transparent deliverable tracking (no vanity leaderboards) and teammate-only 5-dimension peer feedback.
- **Team AI Agent & Career Sync** — Human-in-the-loop AI recommendations requiring explicit leader confirmation before mutating tasks/milestones, plus verified Career Sync linking completed team deliverables back into CareerOS.

---

## Quick Start & Demo Mode

### 1. Prerequisites
- Node.js 20+ and `pnpm` 10+
- MySQL 8+ database (connection string in `DATABASE_URL`)

### 2. Environment Configuration
Copy `.env.example` to `.env` and fill in your local values (never commit `.env`):

```bash
cp .env.example .env
```

### 3. Install, Migrate, and Run
```bash
pnpm install
pnpm db:push
pnpm dev
```

Open `http://localhost:3000`. **Demo Mode works immediately out of the box** with seeded CareerOS personas and Teamly collaboration workspaces — no mandatory signup or paid API key required.

### 4. AI Providers & Deterministic Fallback
- If `GEMINI_API_KEY` (or a user-supplied key in Settings) or built-in LLM credentials are configured, CareerizOS invokes structured JSON generation with strict Zod validation.
- If no external AI key is configured (or when **Deterministic Fallback Mode** is enabled in Settings), every AI workflow transparently runs the grounded deterministic engine (`provider: "deterministic_fallback"`) with clear provider attribution and zero broken flows.

---

## Security & Privacy Highlights
- **Server-side authorization**: Team leadership/membership checks on invites, join approvals, tasks, comments, milestones, channels, and AI action confirmations; task assignee validation ensures tasks can only be assigned to active team members; study-group membership checks gate challenge completions, resource sharing, and peer reviews.
- **Privacy by design**: Public discovery profiles strip private `email` and `phone` fields at the server projection layer.
- **Prompt-injection & URL hygiene**: Untrusted user text passed to LLMs is sanitized and bounded (`server/ai/security.ts`); dangerous URL protocols (`javascript:`, `data:`, `vbscript:`) are blocked.
- **Transport & abuse protection**: Express removes `X-Powered-By`, sets `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`, caps JSON request bodies at `2mb`, applies sliding-window rate limiting on `/api/trpc` (with stricter limits on AI endpoints), and returns stack-trace-free JSON errors.

---

## Accessibility (WCAG 2.2 AA)
- Keyboard **Skip to Main Content** link and semantic `<nav>`, `<aside>`, and `<main id="main-content">` landmarks.
- `aria-current="page"` on active navigation links, Escape-to-close mobile drawer with `role="dialog"` and `aria-modal="true"`.
- High-contrast `:focus-visible` outlines and `prefers-reduced-motion: reduce` support.
- Programmatic `aria-label` attributes on form `<select>` filters/controls and accessible textual summaries on data visualization charts.

---

## Scripts & Verification

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Run development server (Express + Vite HMR on port `3000`) |
| `pnpm check` | TypeScript typecheck across `client/`, `server/`, and `shared/` |
| `pnpm test` | Run Vitest unit, security, isolated DB integration, and E2E journey suites |
| `pnpm build` | Build production client (with Vite vendor chunk splitting) and server bundle |
| `pnpm start` | Start compiled production server (`dist/index.js`) |
| `pnpm db:push` | Generate and apply Drizzle MySQL schema migrations |
