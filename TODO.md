# CareerizOS × Teamly — Implementation Checklist

- [x] **1. Database Schema, Seeding & Shared Matching Engine**
  - Extended `drizzle/schema.ts` with 24 normalized Teamly MySQL tables (collaboration profiles, saved students, teams, members, invitations, join requests, team projects, milestones, tasks, comments, messages, announcements, notifications, activity logs, hackathon teams, study groups/members/challenges/resources, peer feedback, project achievements, Team AI conversations/reports, metadata) and pushed live schema (`drizzle/0001_huge_steve_rogers.sql`).
  - Implemented `shared/teamly.ts` with explainable weighted matching (30/20/15/15/10/10 configurable heuristics prioritizing complementary balance and never using protected attributes), privacy sanitizer stripping private contact fields, and RBAC helpers.
  - Seeded idempotent Demo Mode data in `server/teamly/seed.ts`: Team **AI Innovators**, project **AI-Powered Healthcare Assistant**, members **Aarav** (AI/ML), **Riya** (Frontend), **Arjun** (Backend), **Meera** (UI/UX), plus complementary students, recruiting teams, hackathon squad, study groups, Kanban tasks, comments, messages, announcements, peer feedback, and pending Career Sync achievement.

- [x] **2. Backend tRPC API & Teamly AI Services**
  - Built `server/ai/teamlyAi.ts` reusing `server/ai/engine.ts` (`runStructuredAI` with Gemini/Manus LLM + deterministic grounded fallback) for 10-section AI project planning & role distribution suggestions, AI compatibility analysis, AI task assistant, AI study group assistant, central Team AI Agent (with context grounding and explicit confirmation before mutations), and Weekly Team Report generation.
  - Built `server/routers/teamly.ts` mounted at `appRouter.teamly` with full CRUD, membership & role authorization, owner self-demotion prevention, duplicate/capacity guards, cross-entity validation, privacy enforcement, workload warnings, and activity/notification generation.

- [x] **3. Navigation, Design Tokens & Core Collaboration (Modules 1–5)**
  - Added Teamly cyan/turquoise theme tokens in `client/src/index.css` (light & dark), updated `client/index.html`, `client/public/manus-routes.json`, `AppShell.tsx` (dedicated Teamly sidebar section), and `App.tsx` lazy routes while preserving all 14 existing CareerOS modules.
  - Implemented `TeamlyContext.tsx` (Demo Mode persona switcher + CareerizOS account sync + Career Sync bridge) and `TeamlyHeaderBar.tsx`.
  - Built Module 1 (`TeamlyOverviewPage.tsx`), Module 2 (`CollaborationProfilePage.tsx`), Modules 3 & 4 (`DiscoverPeoplePage.tsx`, `MatchScoreCard.tsx`), and Module 5 (`FindTeamPage.tsx`, `MyTeamsPage.tsx`).

- [x] **4. Project Collaboration Studio & Smart Task Management (Modules 6 & 7)**
  - Built `ProjectWorkspacePage.tsx` and `KanbanBoard.tsx` (`@dnd-kit/core`) supporting project creation, lifecycle statuses, 10-section AI project planning, editable/approvable AI role distribution, milestones, 5-column drag-and-drop Kanban + List/Calendar/My Tasks views, dependencies, comments, workload warnings, and AI Task Assistant.

- [x] **5. Community, Messaging, Hackathons & Collaborative Learning (Modules 8, 9 & 10)**
  - Built Module 8 (`TeamMessagesPage.tsx`) with persisted discussions, threads, mentions, reactions, unread counters, and pinned announcements.
  - Built Module 9 (`HackathonTeamsPage.tsx`) reusing CareerizOS Opportunities hackathons, auto-provisioned workspaces, recruitment, registration tracker, and 8-item readiness checklist.
  - Built Module 10 (`CollaborativeLearningPage.tsx`) with topic study groups, weekly targets, challenges, shared resources, peer review notes, and AI study group assistant.

- [x] **6. Contribution Intelligence, Team AI Agent & CareerizOS Career Sync (Modules 11, 12 & 13)**
  - Built Module 11 & 13 (`ContributionsPage.tsx`) with real-work Recharts workload analytics, 5-dimension project-contextual peer feedback, and explicit student-approved CareerizOS Build Studio & Skill Sync (preserving higher scores, never auto-verifying skills).
  - Built Module 12 (`TeamAIAgentPage.tsx`) with quick commands, live grounding, RBAC-checked explicit confirmation actions, and persisted Weekly Team Report generator.

- [x] **7. Verification, Tests, Dev Server & Checkpoint**
  - Wrote Vitest test suite (`server/teamly.test.ts`), verified all existing CareerOS tests + Teamly tests pass, verified `pnpm check`, `pnpm build`, dev-server HTTP 200 readiness, independent read-only validation audit + remediation, and Git checkpoint on `origin/main`.
