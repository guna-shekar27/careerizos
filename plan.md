# CareerizOS × Teamly — Architecture & Implementation Plan

## 1. Objective & Ecosystem Integration

Extend the existing **CareerizOS (CareerOS)** 14-module React + TypeScript + Express + tRPC + Drizzle application with **Teamly** ("Find your people. Build together. Grow together.") as its integrated collaborative execution layer.

- **Preserve 100% of CareerizOS**: Keep all 14 existing modules, zero-login multi-account switching (`CareerOSContext`), Observatory Ink light/dark theme, live Readiness Score, and shared AI engine (`server/ai/engine.ts`) intact and fully operational.
- **Unified Persistence**: Use the managed MySQL database (`drizzle/schema.ts` + `server/db.ts`) for all shared collaborative Teamly entities (profiles, teams, memberships, invitations, join requests, projects, milestones, Kanban tasks, comments, conversations, messages, announcements, notifications, activity logs, hackathon teams, study groups, contributions, peer feedback, career achievements, and AI agent reports), synchronized seamlessly with the active CareerizOS student workspace.
- **Zero-Login Demo Mode**: Seed a persistent, clearly labeled Demo Mode dataset featuring team **AI Innovators** (`AI-Powered Healthcare Assistant`) with fictional members **Aarav** (AI/ML Developer), **Riya** (Frontend Developer), **Arjun** (Backend Developer), and **Meera** (UI/UX Designer), plus additional complementary students, teams, hackathon teams, and study groups so all 12 demo workflow steps work immediately without external login.

## 2. Design Identity (Reusing CareerOS + Teamly Accent)

Reuses the existing CareerOS **Observatory Ink — Swiss Editorial Workbench** design system:

- **Design Movement**: Swiss Editorial Technical Workbench — clean surfaces, hairline borders, high-clarity hierarchy, structured SaaS density (never social-media clutter).
- **Color Philosophy**: Preserves CareerOS midnight-navy/slate neutrals and Observatory Cobalt primary (`--primary`) across light and dark modes, while adding Teamly's signature **Cyan / Turquoise accent** (`--teamly`: `oklch(0.56 0.145 198)` light / `oklch(0.73 0.14 195)` dark) for Teamly navigation badges, match scores, Kanban headers, and collaboration highlights.
- **Typography System**: Existing `Plus Jakarta Sans` (display headings), `Inter` (UI/body), and `JetBrains Mono` (`.font-telemetry` tabular metrics, scores, dates, and task IDs).
- **Brand Essence**: *Teamly × CareerizOS — Find your people. Build together. Grow together.* Collaborative, intelligent, trustworthy.
- **Brand Voice**: Grounded, action-oriented student execution copy (e.g., *"Let's build something meaningful together."*, *"Your React skills fill an active frontend gap on AI Innovators."*).
- **Signature Elements**: Explainable compatibility breakdown bars, cyan-accented role & skill gap pills, five-column drag-and-drop Kanban cards with workload warning indicators, and explicit "Demo Data" / "Self-Reported" provenance badges.

## 3. Project Structure

- `drizzle/schema.ts`: Existing `users` table + normalized Teamly relational tables (collaboration profiles, saved students, teams, team members, invitations, join requests, team projects, project milestones, project tasks, task comments, conversations/messages, announcements, notifications, activity logs, hackathon teams, study groups/members/challenges/resources, contributions, peer feedback, project achievements, Team AI conversations & reports).
- `shared/teamly.ts`: Shared Zod schemas, TypeScript domain types, explainable weighted matching engine (`computeTeammateMatch`, `computeTeamMatch` with configurable heuristic weights 30/20/15/15/10/10), privacy sanitizer, and RBAC permission helpers.
- `server/teamly/seed.ts`: Idempotent versioned seeding (`ensureTeamlySeeded`) creating the Demo Mode **AI Innovators** team, **AI-Powered Healthcare Assistant** project, Aarav/Riya/Arjun/Meera + complementary students, recruiting teams, hackathon team, study groups, tasks, comments, messages, announcements, peer feedback, and sample career sync achievement.
- `server/ai/teamlyAi.ts`: Structured JSON AI capabilities reusing `server/ai/engine.ts` (`runStructuredAI` — Gemini direct / Manus `gemini-3.8-flash` / `gpt-6-luna` / grounded deterministic fallback) for:
  1. AI Project Planning (10-part plan + member role distribution suggestions)
  2. AI Compatibility Deep-Dive
  3. AI Task Assistant (breakdown, priority, blockers, distribution, test checklist, summary)
  4. AI Study Group Assistant (weekly plans, practice challenges, topic breakdowns, revision schedules)
  5. Central Team AI Agent (context-aware Q&A with confirmation before mutations + Weekly Team Report)
- `server/routers/teamly.ts`: Complete tRPC router mounted at `appRouter.teamly` enforcing membership authorization, role permissions, capacity & duplicate checks, privacy filtering, and MySQL persistence.
- `client/src/modules/teamly/`:
  - `context/TeamlyContext.tsx`: Active Teamly actor/persona state (synced with active CareerOS student or 1-click Demo Mode member switch to Aarav/Riya/Arjun/Meera), tRPC queries/mutations, and bidirectional CareerizOS Career Sync hooks.
  - `components/`: `TeamlyHeaderBar.tsx` (Demo actor switcher, notifications popover, profile shortcut, clear Demo badge), `KanbanBoard.tsx` (`@dnd-kit` drag-and-drop + mobile status selector), `MatchScoreCard.tsx`, `CareerSyncModal.tsx`.
  - `pages/`:
    1. `TeamlyOverviewPage.tsx` (`/teamly`)
    2. `CollaborationProfilePage.tsx` (`/teamly/profile`)
    3. `DiscoverPeoplePage.tsx` (`/teamly/discover`)
    4. `FindTeamPage.tsx` (`/teamly/find-team`)
    5. `MyTeamsPage.tsx` (`/teamly/teams`, `/teamly/teams/:teamId`)
    6. `ProjectWorkspacePage.tsx` (`/teamly/workspace`, `/teamly/workspace/:projectId`)
    7. `HackathonTeamsPage.tsx` (`/teamly/hackathons`)
    8. `CollaborativeLearningPage.tsx` (`/teamly/learning`)
    9. `TeamMessagesPage.tsx` (`/teamly/messages`)
    10. `ContributionsPage.tsx` (`/teamly/contributions`)
    11. `TeamAIAgentPage.tsx` (`/teamly/ai-agent`)
- `client/src/components/AppShell.tsx` & `client/src/App.tsx`: Dedicated **Teamly** sidebar section (10 main modules + Collaboration Profile & Invitations badges) and lazy-loaded routes while keeping all 14 CareerOS routes untouched.
- `client/public/manus-routes.json`: Complete route manifest covering all CareerOS + Teamly routes.

## 4. Security, Privacy & Data Integrity

- Private fields (email, phone, hidden bio/location) are stripped by `sanitizeStudentProfile` based on student privacy settings and never sent to other students or AI prompts.
- Team mutations verify actor role (`owner`, `leader`, `project_manager`) and team membership on the server before updating records, preventing duplicate membership, exceeding team capacity, or unauthorized access to private team messages/tasks/reports.
- AI agents never auto-remove members, never auto-publish announcements, never fabricate contributions, and never auto-label skills as professionally verified; students explicitly review and approve achievements before syncing to CareerizOS.
