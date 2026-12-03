import { z } from "zod";
import { runStructuredAI, type AIRunResult } from "./engine";
import type { AISettings } from "../../shared/careeros";
import type { PublicCollaborationProfile } from "../../shared/teamly";

// ============================================================================
// 1. AI PROJECT PLAN & ROLE DISTRIBUTION (Module 6)
// ============================================================================

export const TeamProjectPlanSchema = z.object({
  overview: z.string(),
  problemAnalysis: z.string(),
  proposedArchitecture: z.string(),
  technologyRecommendations: z.array(z.string()).min(2),
  featureBreakdown: z
    .array(
      z.object({
        feature: z.string(),
        priority: z.string(),
        summary: z.string(),
      })
    )
    .min(3),
  developmentPhases: z
    .array(
      z.object({
        phase: z.string(),
        duration: z.string(),
        focus: z.string(),
      })
    )
    .min(3),
  taskDistribution: z
    .array(
      z.object({
        memberStudentId: z.string().optional(),
        role: z.string(),
        responsibilities: z.array(z.string()).min(1),
        suggestedTasks: z
          .array(
            z.object({
              title: z.string(),
              priority: z.enum(["low", "medium", "high", "urgent"]),
              estimatedHours: z.number().min(1).max(40),
            })
          )
          .min(1),
      })
    )
    .min(1),
  milestones: z
    .array(
      z.object({
        title: z.string(),
        targetWeek: z.string(),
        deliverable: z.string(),
      })
    )
    .min(3),
  testingStrategy: z.string(),
  deploymentStrategy: z.string(),
});
export type TeamProjectPlan = z.infer<typeof TeamProjectPlanSchema>;

const PROJECT_PLAN_JSON_SCHEMA = {
  name: "teamly_project_plan",
  strict: true,
  schema: {
    type: "object",
    properties: {
      overview: { type: "string" },
      problemAnalysis: { type: "string" },
      proposedArchitecture: { type: "string" },
      technologyRecommendations: { type: "array", items: { type: "string" } },
      featureBreakdown: {
        type: "array",
        items: {
          type: "object",
          properties: {
            feature: { type: "string" },
            priority: { type: "string" },
            summary: { type: "string" },
          },
          required: ["feature", "priority", "summary"],
          additionalProperties: false,
        },
      },
      developmentPhases: {
        type: "array",
        items: {
          type: "object",
          properties: {
            phase: { type: "string" },
            duration: { type: "string" },
            focus: { type: "string" },
          },
          required: ["phase", "duration", "focus"],
          additionalProperties: false,
        },
      },
      taskDistribution: {
        type: "array",
        items: {
          type: "object",
          properties: {
            memberStudentId: { type: "string" },
            role: { type: "string" },
            responsibilities: { type: "array", items: { type: "string" } },
            suggestedTasks: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  priority: { type: "string", enum: ["low", "medium", "high", "urgent"] },
                  estimatedHours: { type: "integer" },
                },
                required: ["title", "priority", "estimatedHours"],
                additionalProperties: false,
              },
            },
          },
          required: ["memberStudentId", "role", "responsibilities", "suggestedTasks"],
          additionalProperties: false,
        },
      },
      milestones: {
        type: "array",
        items: {
          type: "object",
          properties: {
            title: { type: "string" },
            targetWeek: { type: "string" },
            deliverable: { type: "string" },
          },
          required: ["title", "targetWeek", "deliverable"],
          additionalProperties: false,
        },
      },
      testingStrategy: { type: "string" },
      deploymentStrategy: { type: "string" },
    },
    required: [
      "overview",
      "problemAnalysis",
      "proposedArchitecture",
      "technologyRecommendations",
      "featureBreakdown",
      "developmentPhases",
      "taskDistribution",
      "milestones",
      "testingStrategy",
      "deploymentStrategy",
    ],
    additionalProperties: false,
  },
};

export async function generateTeamProjectPlan(params: {
  project: {
    name: string;
    problemStatement: string;
    proposedSolution: string;
    category: string;
    techStack: string[];
    difficulty: string;
    expectedTimeline: string;
    objectives: string[];
    deliverables: string[];
  };
  members: Array<{
    studentId: string;
    displayName: string;
    role: string;
    specialtyTitle: string;
    skills: string[];
  }>;
  aiSettings?: Partial<AISettings>;
}): Promise<AIRunResult<TeamProjectPlan>> {
  const systemPrompt = [
    "You are Teamly's AI Project Planning Architect integrated with CareerizOS.",
    "Generate a practical, structured 10-part development plan and editable role distribution grounded STRICTLY in the project details and real team member profiles provided.",
    "Do not invent nonexistent teammates or fake production metrics. Treat all assignments as editable suggestions.",
  ].join("\n");

  const userPrompt = [
    `PROJECT: ${JSON.stringify(params.project)}`,
    `TEAM MEMBERS: ${JSON.stringify(params.members)}`,
    "Return all 10 required sections: overview, problemAnalysis, proposedArchitecture, technologyRecommendations, featureBreakdown, developmentPhases, taskDistribution (mapping each real memberStudentId to responsibilities and 2-3 concrete suggestedTasks), milestones, testingStrategy, deploymentStrategy.",
  ].join("\n\n");

  return runStructuredAI({
    systemPrompt,
    userPrompt,
    jsonSchema: PROJECT_PLAN_JSON_SCHEMA,
    zodSchema: TeamProjectPlanSchema,
    aiSettings: params.aiSettings,
    fallback: () => {
      const stack = params.project.techStack.length > 0 ? params.project.techStack : ["React", "TypeScript", "Node.js", "PostgreSQL"];
      const dist =
        params.members.length > 0
          ? params.members.map(m => {
              const lower = `${m.specialtyTitle} ${m.role} ${m.skills.join(" ")}`.toLowerCase();
              if (lower.includes("ai") || lower.includes("ml") || lower.includes("python")) {
                return {
                  memberStudentId: m.studentId,
                  role: `${m.displayName} — ${m.specialtyTitle}`,
                  responsibilities: [
                    "Prepare evaluation dataset and grounded prompt/model pipeline",
                    "Enforce structured JSON schema validation and safety guardrails",
                    "Expose AI inference service for backend integration",
                  ],
                  suggestedTasks: [
                    { title: `Design AI pipeline & schema for ${params.project.name}`, priority: "high" as const, estimatedHours: 6 },
                    { title: "Create evaluation test cases and safety checks", priority: "medium" as const, estimatedHours: 4 },
                  ],
                };
              }
              if (lower.includes("front") || lower.includes("react")) {
                return {
                  memberStudentId: m.studentId,
                  role: `${m.displayName} — ${m.specialtyTitle}`,
                  responsibilities: [
                    "Build responsive web interface and state management",
                    "Integrate backend APIs with loading and error recovery states",
                    "Ensure keyboard navigation and mobile layout polish",
                  ],
                  suggestedTasks: [
                    { title: `Build responsive core dashboard for ${params.project.name}`, priority: "high" as const, estimatedHours: 7 },
                    { title: "Wire API endpoints and form validation", priority: "medium" as const, estimatedHours: 5 },
                  ],
                };
              }
              if (lower.includes("design") || lower.includes("ux") || lower.includes("figma")) {
                return {
                  memberStudentId: m.studentId,
                  role: `${m.displayName} — ${m.specialtyTitle}`,
                  responsibilities: [
                    "Prepare end-to-end wireframes and user journeys",
                    "Maintain component consistency and WCAG AA contrast",
                    "Run usability walkthroughs and capture iteration notes",
                  ],
                  suggestedTasks: [
                    { title: "Finalize user journey wireframes & design tokens", priority: "high" as const, estimatedHours: 5 },
                    { title: "Conduct 3-student usability walkthrough & accessibility audit", priority: "medium" as const, estimatedHours: 4 },
                  ],
                };
              }
              return {
                memberStudentId: m.studentId,
                role: `${m.displayName} — ${m.specialtyTitle}`,
                responsibilities: [
                  "Design normalized database schema and API contracts",
                  "Implement authentication, authorization, and validation",
                  "Manage CI checks and deployment readiness",
                ],
                suggestedTasks: [
                  { title: `Implement database tables & API routes for ${params.project.name}`, priority: "high" as const, estimatedHours: 7 },
                  { title: "Add integration tests and deployment configuration", priority: "medium" as const, estimatedHours: 5 },
                ],
              };
            })
          : [
              {
                memberStudentId: "",
                role: "Core Builder",
                responsibilities: ["Define architecture and build MVP vertical slice"],
                suggestedTasks: [
                  { title: "Scaffold vertical slice prototype", priority: "high" as const, estimatedHours: 6 },
                ],
              },
            ];

      return {
        overview: `${params.project.name} addresses a clear ${params.project.category} need over an expected ${params.project.expectedTimeline} timeline using ${stack.join(", ")}.`,
        problemAnalysis: params.project.problemStatement,
        proposedArchitecture: `Modular 3-tier architecture: responsive TypeScript frontend, typed API & validation layer (${stack.slice(0, 3).join(", ")}), relational database persistence, and isolated AI service module with schema checks and deterministic fallbacks.`,
        technologyRecommendations: [
          ...stack.slice(0, 4).map(s => `${s} — core stack component aligned to current team skills`),
          "Automated schema validation (Zod) and integration tests (Vitest) to keep deliverables verifiable",
        ],
        featureBreakdown: [
          {
            feature: "Core Workflow & Data Input",
            priority: "P0 — Must Have",
            summary: params.project.proposedSolution,
          },
          {
            feature: "Structured AI Processing & Explanations",
            priority: "P0 — Must Have",
            summary: "Grounded, schema-validated AI responses with explicit disclaimers and transparent reasoning.",
          },
          {
            feature: "Progress Tracking & Exportable Evidence",
            priority: "P1 — High Value",
            summary: "Persisted user history, status indicators, and clear documentation for demo & portfolio sync.",
          },
        ],
        developmentPhases: [
          { phase: "Phase 1 — Foundation & Contracts", duration: "Week 1", focus: "Wireframes, DB schema, and API contract freeze." },
          { phase: "Phase 2 — Core Vertical Slice", duration: "Weeks 2–3", focus: "AI service, backend endpoints, and primary React views." },
          { phase: "Phase 3 — Hardening, QA & Demo", duration: "Week 4+", focus: "Edge cases, mobile responsiveness, testing, and pitch readiness." },
        ],
        taskDistribution: dist,
        milestones: [
          { title: "Architecture & Wireframe Sign-off", targetWeek: "Week 1", deliverable: "Approved schema + Figma flows" },
          { title: "End-to-End Working Prototype", targetWeek: "Week 3", deliverable: "Integrated frontend + backend + AI flow" },
          { title: "Verified Demo & Documentation Release", targetWeek: "Final Week", deliverable: "Passing tests + README + demo deck" },
        ],
        testingStrategy:
          "Run TypeScript strict checks, unit tests for matching/validation logic, API integration tests for authorization and persistence, and mobile viewport checks before demo.",
        deploymentStrategy:
          "Containerized build with environment variables injected at runtime (never committed), health-check endpoint verification, and repeatable database migrations.",
      };
    },
  });
}

// ============================================================================
// 2. AI COMPATIBILITY DEEP-DIVE (Module 3 & 4)
// ============================================================================

const CompatibilityDeepDiveSchema = z.object({
  headline: z.string(),
  synergySummary: z.string(),
  recommendedJointRoles: z.array(z.string()).min(1),
  suggestedFirstProject: z.string(),
  collaborationTips: z.array(z.string()).min(2),
});

const COMPAT_JSON_SCHEMA = {
  name: "teamly_compatibility_deep_dive",
  strict: true,
  schema: {
    type: "object",
    properties: {
      headline: { type: "string" },
      synergySummary: { type: "string" },
      recommendedJointRoles: { type: "array", items: { type: "string" } },
      suggestedFirstProject: { type: "string" },
      collaborationTips: { type: "array", items: { type: "string" } },
    },
    required: [
      "headline",
      "synergySummary",
      "recommendedJointRoles",
      "suggestedFirstProject",
      "collaborationTips",
    ],
    additionalProperties: false,
  },
};

export async function analyzeTeammateCompatibility(params: {
  viewer: PublicCollaborationProfile;
  candidate: PublicCollaborationProfile;
  heuristicScore: number;
  complementarySkills: string[];
  aiSettings?: Partial<AISettings>;
}) {
  const systemPrompt = [
    "You are Teamly's AI Collaboration Advisor.",
    "Analyze how two students can collaborate based ONLY on their public skills, preferred roles, interests, and availability.",
    "Never use protected attributes, never guarantee project success, and clearly highlight complementary skill balance.",
  ].join("\n");

  const userPrompt = JSON.stringify({
    viewer: {
      name: params.viewer.displayName,
      skills: params.viewer.technicalSkills.map(s => `${s.name} (${s.level})`),
      roles: params.viewer.preferredRoles,
      interests: params.viewer.preferredCategories,
      availability: `${params.viewer.availableHoursPerWeek} hrs/wk (${params.viewer.collaborationMode})`,
    },
    candidate: {
      name: params.candidate.displayName,
      skills: params.candidate.technicalSkills.map(s => `${s.name} (${s.level})`),
      roles: params.candidate.preferredRoles,
      interests: params.candidate.preferredCategories,
      availability: `${params.candidate.availableHoursPerWeek} hrs/wk (${params.candidate.collaborationMode})`,
    },
    heuristicScore: params.heuristicScore,
    complementarySkills: params.complementarySkills,
  });

  return runStructuredAI({
    systemPrompt,
    userPrompt,
    jsonSchema: COMPAT_JSON_SCHEMA,
    zodSchema: CompatibilityDeepDiveSchema,
    aiSettings: params.aiSettings,
    fallback: () => ({
      headline: `${params.candidate.displayName} complements your stack with ${params.complementarySkills.slice(0, 2).join(" & ") || params.candidate.preferredRoles[0] || "cross-functional skills"}`,
      synergySummary: `${params.viewer.displayName} (${params.viewer.preferredRoles[0] || "Builder"}) and ${params.candidate.displayName} (${params.candidate.preferredRoles[0] || "Collaborator"}) form a balanced pair because ${params.candidate.displayName} brings ${params.complementarySkills.slice(0, 3).join(", ") || "distinct strengths"} while aligning on ${params.candidate.preferredCategories[0] || "student engineering"} projects.`,
      recommendedJointRoles: [
        `${params.viewer.displayName}: ${params.viewer.preferredRoles[0] || "Core Developer"}`,
        `${params.candidate.displayName}: ${params.candidate.preferredRoles[0] || "Complementary Specialist"}`,
      ],
      suggestedFirstProject: `A 2-week ${params.candidate.preferredCategories[0] || "Applied AI"} mini-prototype combining ${params.viewer.technicalSkills[0]?.name || "core engineering"} and ${params.candidate.technicalSkills[0]?.name || "product execution"}.`,
      collaborationTips: [
        `Align async check-ins around shared availability (${params.viewer.availableHoursPerWeek} vs ${params.candidate.availableHoursPerWeek} hrs/wk).`,
        "Freeze a simple 5-task Kanban board during Week 1 before expanding scope.",
      ],
    }),
  });
}

// ============================================================================
// 3. AI TASK ASSISTANT (Module 7)
// ============================================================================

const TaskAssistantOutputSchema = z.object({
  answer: z.string(),
  insights: z.array(z.string()).min(1),
  suggestedTasks: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        priority: z.enum(["low", "medium", "high", "urgent"]),
        estimatedHours: z.number().min(1).max(40),
        recommendedAssigneeName: z.string(),
      })
    )
    .default([]),
});

const TASK_ASSISTANT_JSON_SCHEMA = {
  name: "teamly_task_assistant",
  strict: true,
  schema: {
    type: "object",
    properties: {
      answer: { type: "string" },
      insights: { type: "array", items: { type: "string" } },
      suggestedTasks: {
        type: "array",
        items: {
          type: "object",
          properties: {
            title: { type: "string" },
            description: { type: "string" },
            priority: { type: "string", enum: ["low", "medium", "high", "urgent"] },
            estimatedHours: { type: "integer" },
            recommendedAssigneeName: { type: "string" },
          },
          required: ["title", "description", "priority", "estimatedHours", "recommendedAssigneeName"],
          additionalProperties: false,
        },
      },
    },
    required: ["answer", "insights", "suggestedTasks"],
    additionalProperties: false,
  },
};

export async function runTaskAssistant(params: {
  prompt: string;
  projectName: string;
  tasks: Array<{
    id: string;
    title: string;
    status: string;
    priority: string;
    assigneeName: string;
    dueDateIso: string;
    estimatedHours: number;
    dependencyCount: number;
  }>;
  members: Array<{ displayName: string; specialtyTitle: string; activeTasks: number; activeHours: number }>;
  aiSettings?: Partial<AISettings>;
}) {
  const systemPrompt = [
    "You are Teamly's AI Task Assistant.",
    "Use ONLY the real project tasks and member workloads supplied below. Never fabricate tasks or auto-reassign anyone; return editable recommendations.",
  ].join("\n");

  const userPrompt = [
    `REQUEST: ${params.prompt}`,
    `PROJECT: ${params.projectName}`,
    `CURRENT TASKS: ${JSON.stringify(params.tasks)}`,
    `TEAM WORKLOAD: ${JSON.stringify(params.members)}`,
  ].join("\n\n");

  return runStructuredAI({
    systemPrompt,
    userPrompt,
    jsonSchema: TASK_ASSISTANT_JSON_SCHEMA,
    zodSchema: TaskAssistantOutputSchema,
    aiSettings: params.aiSettings,
    fallback: () => {
      const unfinished = params.tasks.filter(t => t.status !== "completed");
      const urgentOrHigh = unfinished.filter(t => t.priority === "urgent" || t.priority === "high");
      const blocked = unfinished.filter(t => t.dependencyCount > 0 && t.status !== "in_review");
      const lightest = [...params.members].sort((a, b) => a.activeHours - b.activeHours)[0];
      const lower = params.prompt.toLowerCase();

      if (lower.includes("block")) {
        return {
          answer:
            blocked.length > 0
              ? `There are ${blocked.length} tasks with active dependencies in ${params.projectName}: ${blocked.map(b => `"${b.title}" (${b.assigneeName})`).join(", ")}.`
              : `No tasks currently list unresolved blocking dependencies in ${params.projectName}.`,
          insights: [
            `Total open tasks: ${unfinished.length} (${urgentOrHigh.length} high/urgent priority).`,
            "Resolve upstream API and schema tasks first so downstream frontend/evaluation work stays unblocked.",
          ],
          suggestedTasks: [],
        };
      }

      if (lower.includes("test") || lower.includes("checklist")) {
        return {
          answer: `Generated a focused testing checklist for ${params.projectName} based on ${params.tasks.length} tracked tasks.`,
          insights: [
            "Verify every API endpoint validates inputs and enforces team membership permissions.",
            "Test mobile responsive layout with zero horizontal overflow.",
            "Confirm AI fallback works gracefully when external API keys are unset.",
          ],
          suggestedTasks: [
            {
              title: `End-to-end QA & accessibility pass for ${params.projectName}`,
              description: "Test core user journeys across desktop and mobile viewports and verify persistence.",
              priority: "high" as const,
              estimatedHours: 4,
              recommendedAssigneeName: lightest?.displayName || "Team Member",
            },
          ],
        };
      }

      return {
        answer: `Analyzed ${params.tasks.length} tasks in ${params.projectName} (${unfinished.length} unfinished, ${urgentOrHigh.length} high/urgent). Prioritize ${urgentOrHigh[0]?.title ?? unfinished[0]?.title ?? "scoping your first milestone"} next.`,
        insights: [
          ...urgentOrHigh.slice(0, 3).map(t => `Priority ${t.priority.toUpperCase()}: "${t.title}" (${t.status}, assigned to ${t.assigneeName})`),
          lightest
            ? `Lowest current workload: ${lightest.displayName} (${lightest.activeTasks} active tasks, ~${lightest.activeHours} hrs).`
            : "Balance new tasks across available team members.",
        ],
        suggestedTasks: lower.includes("break") || lower.includes("split") || lower.includes("distribute")
          ? [
              {
                title: "Define API request/response contract & validation",
                description: "Document typed inputs/outputs and error cases before frontend wiring.",
                priority: "high" as const,
                estimatedHours: 3,
                recommendedAssigneeName: lightest?.displayName || params.members[0]?.displayName || "Unassigned",
              },
              {
                title: "Build interactive UI state & verification tests",
                description: "Implement responsive screen states (loading, empty, error) and confirm persistence.",
                priority: "medium" as const,
                estimatedHours: 4,
                recommendedAssigneeName: params.members[1]?.displayName || lightest?.displayName || "Unassigned",
              },
            ]
          : [],
      };
    },
  });
}

// ============================================================================
// 4. AI STUDY GROUP ASSISTANT (Module 10)
// ============================================================================

export const StudyGroupPlanSchema = z.object({
  weeklyPlan: z
    .array(
      z.object({
        week: z.string(),
        topic: z.string(),
        tasks: z.array(z.string()).min(1),
      })
    )
    .min(2),
  practiceChallenges: z.array(z.string()).min(2),
  revisionSchedule: z.array(z.string()).min(2),
});

const STUDY_PLAN_JSON_SCHEMA = {
  name: "teamly_study_group_plan",
  strict: true,
  schema: {
    type: "object",
    properties: {
      weeklyPlan: {
        type: "array",
        items: {
          type: "object",
          properties: {
            week: { type: "string" },
            topic: { type: "string" },
            tasks: { type: "array", items: { type: "string" } },
          },
          required: ["week", "topic", "tasks"],
          additionalProperties: false,
        },
      },
      practiceChallenges: { type: "array", items: { type: "string" } },
      revisionSchedule: { type: "array", items: { type: "string" } },
    },
    required: ["weeklyPlan", "practiceChallenges", "revisionSchedule"],
    additionalProperties: false,
  },
};

export async function generateStudyGroupPlan(params: {
  groupName: string;
  topicCategory: string;
  weeklyTarget: string;
  memberCount: number;
  aiSettings?: Partial<AISettings>;
}) {
  return runStructuredAI({
    systemPrompt:
      "You are Teamly's AI Study Group Facilitator. Design practical, collaborative 3-week study plans, hands-on group challenges, and spaced-repetition revision schedules for student cohorts.",
    userPrompt: JSON.stringify(params),
    jsonSchema: STUDY_PLAN_JSON_SCHEMA,
    zodSchema: StudyGroupPlanSchema,
    aiSettings: params.aiSettings,
    fallback: () => ({
      weeklyPlan: [
        {
          week: "Week 1",
          topic: `${params.topicCategory} Core Patterns & Foundations`,
          tasks: [
            `Kickoff sync: align all ${params.memberCount} members on weekly target (${params.weeklyTarget})`,
            "Solve 2 foundational exercises individually and post notes",
            "Peer-review one teammate's walkthrough",
          ],
        },
        {
          week: "Week 2",
          topic: `Applied ${params.topicCategory} Mini-Build`,
          tasks: [
            "Pair up to build a small working demo or timed problem set",
            "Document edge cases and trade-offs in shared study resources",
          ],
        },
        {
          week: "Week 3",
          topic: "Peer Critique & Mock Assessment",
          tasks: [
            "Run a 45-minute group review & teach-back session",
            "Log takeaways and identify topics for next sprint",
          ],
        },
      ],
      practiceChallenges: [
        `Timed 45-minute ${params.topicCategory} practical challenge with peer code review`,
        `Write a concise 1-page explainer note teaching one tricky ${params.topicCategory} concept`,
      ],
      revisionSchedule: [
        "Day 2: 20-minute flash recap of Week 1 notes",
        "Day 6: Group teach-back & Q&A session",
        "Day 14: Cumulative mini-challenge without reference notes",
      ],
    }),
  });
}

// ============================================================================
// 5. CENTRAL TEAM AI AGENT & WEEKLY REPORT (Module 12)
// ============================================================================

const TeamAgentReplySchema = z.object({
  content: z.string(),
  reasoning: z.string(),
  proposedAction: z
    .object({
      type: z.enum(["create_tasks", "draft_announcement", "create_milestone"]),
      label: z.string(),
      summary: z.string(),
      items: z.array(z.string()).min(1),
    })
    .nullable(),
});

const TEAM_AGENT_JSON_SCHEMA = {
  name: "teamly_ai_agent_reply",
  strict: true,
  schema: {
    type: "object",
    properties: {
      content: { type: "string" },
      reasoning: { type: "string" },
      proposedAction: {
        anyOf: [
          {
            type: "object",
            properties: {
              type: { type: "string", enum: ["create_tasks", "draft_announcement", "create_milestone"] },
              label: { type: "string" },
              summary: { type: "string" },
              items: { type: "array", items: { type: "string" } },
            },
            required: ["type", "label", "summary", "items"],
            additionalProperties: false,
          },
          { type: "null" },
        ],
      },
    },
    required: ["content", "reasoning", "proposedAction"],
    additionalProperties: false,
  },
};

export async function runTeamAIAgent(params: {
  prompt: string;
  teamContext: {
    teamName: string;
    objective: string;
    requiredSkills: string[];
    members: Array<{ displayName: string; role: string; specialtyTitle: string; skills: string[] }>;
    project?: {
      name: string;
      status: string;
      techStack: string[];
      milestones: Array<{ title: string; completed: boolean; dueDateIso: string }>;
      tasks: Array<{ title: string; status: string; priority: string; assigneeName: string; dueDateIso: string }>;
    };
  };
  aiSettings?: Partial<AISettings>;
}) {
  const systemPrompt = [
    "You are Teamly's Central Team AI Agent inside CareerizOS.",
    "STRICT RESTRICTIONS:",
    "- Use ONLY the real team members, skills, tasks, and milestones supplied below.",
    "- NEVER fabricate member contributions or invent fake project progress.",
    "- NEVER suggest auto-removing members or publishing announcements without user confirmation.",
    "- NEVER expose private personal contact information.",
    "- If proposing tasks, an announcement draft, or a milestone, return it in proposedAction so the user can explicitly confirm before applying.",
  ].join("\n");

  const userPrompt = [
    `TEAM COMMAND: ${params.prompt}`,
    `LIVE TEAM CONTEXT: ${JSON.stringify(params.teamContext)}`,
  ].join("\n\n");

  return runStructuredAI({
    systemPrompt,
    userPrompt,
    jsonSchema: TEAM_AGENT_JSON_SCHEMA,
    zodSchema: TeamAgentReplySchema,
    aiSettings: params.aiSettings,
    fallback: () => {
      const ctx = params.teamContext;
      const lower = params.prompt.toLowerCase();
      const allSkills = Array.from(new Set(ctx.members.flatMap(m => m.skills)));
      const missingSkills = ctx.requiredSkills.filter(
        req => !allSkills.some(s => s.toLowerCase().includes(req.toLowerCase()) || req.toLowerCase().includes(s.toLowerCase()))
      );
      const tasks = ctx.project?.tasks ?? [];
      const done = tasks.filter(t => t.status === "completed");
      const open = tasks.filter(t => t.status !== "completed");

      if (lower.includes("missing") || lower.includes("skill")) {
        return {
          content: `**Team Skill Analysis for ${ctx.teamName}**\n\n- **Covered Capabilities (${allSkills.length}):** ${allSkills.slice(0, 10).join(", ") || "None recorded yet"}\n- **Missing / Gap Skills:** ${missingSkills.length > 0 ? missingSkills.join(", ") : "All listed required skills are covered across current members."}\n- **Roster Coverage:** ${ctx.members.map(m => `${m.displayName} (${m.specialtyTitle})`).join(", ")}.`,
          reasoning: `Compared ${ctx.requiredSkills.length} team required skills against ${ctx.members.length} active member profiles.`,
          proposedAction: null,
        };
      }

      if (lower.includes("presentation") || lower.includes("outline") || lower.includes("hackathon")) {
        return {
          content: `**Presentation & Submission Outline for ${ctx.project?.name || ctx.teamName}**\n\n1. **Problem & User Pain:** Grounded in your project problem statement.\n2. **Solution & Live Demo:** Walk through the ${ctx.project?.techStack.join(", ") || "core"} prototype.\n3. **Architecture & Safety Guardrails:** Highlight schema validation, privacy, and role-based access.\n4. **Team Execution Proof:** ${done.length} of ${tasks.length} tasks completed across ${ctx.members.length} members.\n5. **Next Milestones:** ${(ctx.project?.milestones.filter(m => !m.completed).map(m => m.title).join("; ")) || "Final QA & submission"}.`,
          reasoning: "Synthesized directly from active project stack, completed task count, and remaining milestones.",
          proposedAction: {
            type: "create_tasks" as const,
            label: "Create Hackathon Presentation Tasks",
            summary: "Add 2 concrete slide-deck & demo rehearsal tasks to the Kanban board (requires your confirmation).",
            items: [
              "Draft 6-slide architecture & live demo deck",
              "Run 5-minute timed team demo rehearsal",
            ],
          },
        };
      }

      if (lower.includes("break") || lower.includes("plan") || lower.includes("two-week")) {
        return {
          content: `**Structured Action Plan for ${ctx.project?.name || ctx.teamName}**\n\n- **Week 1 Focus:** Complete high-priority in-progress tasks (${open.slice(0, 2).map(t => t.title).join("; ") || "core API & UI"}). \n- **Week 2 Focus:** Integration QA, accessibility verification, and milestone closure.\n- **Active Workload:** ${ctx.members.map(m => `${m.displayName} (${m.specialtyTitle})`).join(" · ")}.`,
          reasoning: `Built from ${open.length} open tasks and ${ctx.project?.milestones.length ?? 0} tracked milestones.`,
          proposedAction: {
            type: "create_tasks" as const,
            label: "Add Recommended Sprint Tasks",
            summary: "Create 2 follow-up integration & QA tasks on the project board upon your confirmation.",
            items: [
              "Verify end-to-end API + UI integration with test fixtures",
              "Finalize user documentation & demo walkthrough script",
            ],
          },
        };
      }

      return {
        content: `**${ctx.teamName} Live Status Summary**\n\n- **Active Project:** ${ctx.project?.name || "Not created yet"} (${ctx.project?.status || "N/A"})\n- **Progress:** ${done.length}/${tasks.length} tasks completed; ${ctx.project?.milestones.filter(m => m.completed).length ?? 0}/${ctx.project?.milestones.length ?? 0} milestones reached.\n- **Open Priorities:** ${open.slice(0, 3).map(t => `${t.title} (${t.assigneeName})`).join(" · ") || "All tracked tasks complete!"}\n- **Recommended Next Step:** Focus on closing the highest-priority In Progress item and reviewing open pull requests.`,
        reasoning: `Grounded strictly in live database records (${tasks.length} tasks, ${ctx.members.length} members). No fabricated progress included.`,
        proposedAction: null,
      };
    },
  });
}

export const WeeklyTeamReportSchema = z.object({
  weekLabel: z.string(),
  executiveSummary: z.string(),
  completedTasks: z.array(z.string()),
  pendingTasks: z.array(z.string()),
  upcomingDeadlines: z.array(
    z.object({
      title: z.string(),
      dueDateIso: z.string(),
      owner: z.string(),
    })
  ),
  currentBlockers: z.array(z.string()),
  teamWorkload: z.array(
    z.object({
      memberName: z.string(),
      activeTasks: z.number(),
      estimatedHours: z.number(),
      status: z.string(),
    })
  ),
  milestoneProgressPct: z.number().min(0).max(100),
  recommendedNextActions: z.array(z.string()).min(1),
});
export type WeeklyTeamReport = z.infer<typeof WeeklyTeamReportSchema>;

const WEEKLY_REPORT_JSON_SCHEMA = {
  name: "teamly_weekly_report",
  strict: true,
  schema: {
    type: "object",
    properties: {
      weekLabel: { type: "string" },
      executiveSummary: { type: "string" },
      completedTasks: { type: "array", items: { type: "string" } },
      pendingTasks: { type: "array", items: { type: "string" } },
      upcomingDeadlines: {
        type: "array",
        items: {
          type: "object",
          properties: {
            title: { type: "string" },
            dueDateIso: { type: "string" },
            owner: { type: "string" },
          },
          required: ["title", "dueDateIso", "owner"],
          additionalProperties: false,
        },
      },
      currentBlockers: { type: "array", items: { type: "string" } },
      teamWorkload: {
        type: "array",
        items: {
          type: "object",
          properties: {
            memberName: { type: "string" },
            activeTasks: { type: "integer" },
            estimatedHours: { type: "integer" },
            status: { type: "string" },
          },
          required: ["memberName", "activeTasks", "estimatedHours", "status"],
          additionalProperties: false,
        },
      },
      milestoneProgressPct: { type: "integer" },
      recommendedNextActions: { type: "array", items: { type: "string" } },
    },
    required: [
      "weekLabel",
      "executiveSummary",
      "completedTasks",
      "pendingTasks",
      "upcomingDeadlines",
      "currentBlockers",
      "teamWorkload",
      "milestoneProgressPct",
      "recommendedNextActions",
    ],
    additionalProperties: false,
  },
};

export async function generateWeeklyTeamReport(params: {
  teamName: string;
  projectName: string;
  completedTasks: string[];
  pendingTasks: string[];
  upcomingDeadlines: Array<{ title: string; dueDateIso: string; owner: string }>;
  currentBlockers: string[];
  teamWorkload: Array<{ memberName: string; activeTasks: number; estimatedHours: number; status: string }>;
  milestoneProgressPct: number;
  aiSettings?: Partial<AISettings>;
}): Promise<AIRunResult<WeeklyTeamReport>> {
  const weekLabel = `Week of ${new Date().toISOString().slice(0, 10)}`;
  return runStructuredAI({
    systemPrompt:
      "You are Teamly's Weekly Report Generator. Summarize ONLY the factual project telemetry below. Preserve exact task titles, workload numbers, and milestoneProgressPct without inventing any work.",
    userPrompt: JSON.stringify({ weekLabel, ...params }),
    jsonSchema: WEEKLY_REPORT_JSON_SCHEMA,
    zodSchema: WeeklyTeamReportSchema,
    aiSettings: params.aiSettings,
    fallback: () => ({
      weekLabel,
      executiveSummary: `${params.teamName} (${params.projectName}) has completed ${params.completedTasks.length} tasks with ${params.pendingTasks.length} open items and ${params.milestoneProgressPct}% milestone completion.`,
      completedTasks: params.completedTasks,
      pendingTasks: params.pendingTasks,
      upcomingDeadlines: params.upcomingDeadlines,
      currentBlockers:
        params.currentBlockers.length > 0
          ? params.currentBlockers
          : ["No explicit task blockers flagged this week."],
      teamWorkload: params.teamWorkload,
      milestoneProgressPct: params.milestoneProgressPct,
      recommendedNextActions: [
        params.upcomingDeadlines[0]
          ? `Prioritize upcoming deadline: "${params.upcomingDeadlines[0].title}" (${params.upcomingDeadlines[0].owner}).`
          : "Review backlog items and assign next sprint targets.",
        "Conduct a quick peer review on tasks currently in In Review to keep momentum high.",
        "Log approved deliverables so members can sync verified achievements into CareerizOS.",
      ],
    }),
  });
}
