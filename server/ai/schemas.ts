import { z } from "zod";

// 1. Discover Careers Output
export const DiscoverCareerOutputSchema = z.object({
  summary: z.string(),
  recommendations: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        streamOrTrack: z.string(),
        matchScore: z.number().min(40).max(99),
        whyThisFits: z.string(),
        salaryOutlook: z.string(),
        growthOutlook: z.string(),
        dayInLife: z.string(),
        recommendedDegrees: z.array(z.string()).min(1).max(4),
        requiredSkills: z
          .array(
            z.object({
              name: z.string(),
              targetLevel: z.number().min(30).max(95),
              priority: z.enum(["critical", "important", "helpful"]),
              category: z.enum(["technical", "core", "tools", "soft"]),
            })
          )
          .min(3)
          .max(6),
      })
    )
    .min(3)
    .max(5),
});
export type DiscoverCareerOutput = z.infer<typeof DiscoverCareerOutputSchema>;

export const DISCOVER_JSON_SCHEMA = {
  name: "discover_careers",
  strict: true,
  schema: {
    type: "object",
    properties: {
      summary: { type: "string" },
      recommendations: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            title: { type: "string" },
            streamOrTrack: { type: "string" },
            matchScore: { type: "integer" },
            whyThisFits: { type: "string" },
            salaryOutlook: { type: "string" },
            growthOutlook: { type: "string" },
            dayInLife: { type: "string" },
            recommendedDegrees: { type: "array", items: { type: "string" } },
            requiredSkills: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  targetLevel: { type: "integer" },
                  priority: { type: "string", enum: ["critical", "important", "helpful"] },
                  category: { type: "string", enum: ["technical", "core", "tools", "soft"] },
                },
                required: ["name", "targetLevel", "priority", "category"],
                additionalProperties: false,
              },
            },
          },
          required: [
            "id",
            "title",
            "streamOrTrack",
            "matchScore",
            "whyThisFits",
            "salaryOutlook",
            "growthOutlook",
            "dayInLife",
            "recommendedDegrees",
            "requiredSkills",
          ],
          additionalProperties: false,
        },
      },
    },
    required: ["summary", "recommendations"],
    additionalProperties: false,
  },
};

// 2. Dynamic Roadmap Output
export const RoadmapOutputSchema = z.object({
  rationale: z.string(),
  milestones: z
    .array(
      z.object({
        id: z.string(),
        phase: z.enum(["short_term", "mid_term", "long_term"]),
        title: z.string(),
        description: z.string(),
        timeline: z.string(),
        priority: z.enum(["high", "medium", "low"]),
        linkedSkill: z.string(),
        deliverable: z.string(),
      })
    )
    .min(6)
    .max(12),
});
export type RoadmapOutput = z.infer<typeof RoadmapOutputSchema>;

export const ROADMAP_JSON_SCHEMA = {
  name: "career_roadmap",
  strict: true,
  schema: {
    type: "object",
    properties: {
      rationale: { type: "string" },
      milestones: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            phase: { type: "string", enum: ["short_term", "mid_term", "long_term"] },
            title: { type: "string" },
            description: { type: "string" },
            timeline: { type: "string" },
            priority: { type: "string", enum: ["high", "medium", "low"] },
            linkedSkill: { type: "string" },
            deliverable: { type: "string" },
          },
          required: [
            "id",
            "phase",
            "title",
            "description",
            "timeline",
            "priority",
            "linkedSkill",
            "deliverable",
          ],
          additionalProperties: false,
        },
      },
    },
    required: ["rationale", "milestones"],
    additionalProperties: false,
  },
};

// 3. Study Plan Output
export const StudyPlanOutputSchema = z.object({
  focusNote: z.string(),
  topics: z
    .array(
      z.object({
        id: z.string(),
        skillName: z.string(),
        title: z.string(),
        cadence: z.enum(["daily", "weekly"]),
        estimatedHours: z.number().min(1).max(20),
        summary: z.string(),
        practiceTask: z.string(),
        resources: z.array(z.string()).min(1).max(4),
        quiz: z
          .array(
            z.object({
              id: z.string(),
              question: z.string(),
              options: z.array(z.string()).min(3).max(4),
              correctIndex: z.number().int().min(0).max(3),
              explanation: z.string(),
            })
            .refine(q => q.correctIndex >= 0 && q.correctIndex < q.options.length, {
              message: "correctIndex must be within options bounds",
            })
          )
          .min(2)
          .max(3),
      })
    )
    .min(3)
    .max(6),
});
export type StudyPlanOutput = z.infer<typeof StudyPlanOutputSchema>;

export const STUDY_PLAN_JSON_SCHEMA = {
  name: "study_plan",
  strict: true,
  schema: {
    type: "object",
    properties: {
      focusNote: { type: "string" },
      topics: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            skillName: { type: "string" },
            title: { type: "string" },
            cadence: { type: "string", enum: ["daily", "weekly"] },
            estimatedHours: { type: "integer" },
            summary: { type: "string" },
            practiceTask: { type: "string" },
            resources: { type: "array", items: { type: "string" } },
            quiz: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  question: { type: "string" },
                  options: { type: "array", items: { type: "string" } },
                  correctIndex: { type: "integer" },
                  explanation: { type: "string" },
                },
                required: ["id", "question", "options", "correctIndex", "explanation"],
                additionalProperties: false,
              },
            },
          },
          required: [
            "id",
            "skillName",
            "title",
            "cadence",
            "estimatedHours",
            "summary",
            "practiceTask",
            "resources",
            "quiz",
          ],
          additionalProperties: false,
        },
      },
    },
    required: ["focusNote", "topics"],
    additionalProperties: false,
  },
};

// 4. Capstone Project Blueprint Output
export const ProjectBlueprintOutputSchema = z.object({
  id: z.string(),
  title: z.string(),
  tagline: z.string(),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
  targetSkills: z.array(z.string()).min(2).max(5),
  techStack: z.array(z.string()).min(2).max(6),
  architectureNotes: z.string(),
  deliverables: z.array(z.string()).min(3).max(5),
  milestones: z.array(z.object({ id: z.string(), title: z.string() })).min(4).max(6),
  readmeTemplate: z.string(),
});
export type ProjectBlueprintOutput = z.infer<typeof ProjectBlueprintOutputSchema>;

export const PROJECT_BLUEPRINT_JSON_SCHEMA = {
  name: "project_blueprint",
  strict: true,
  schema: {
    type: "object",
    properties: {
      id: { type: "string" },
      title: { type: "string" },
      tagline: { type: "string" },
      difficulty: { type: "string", enum: ["Beginner", "Intermediate", "Advanced"] },
      targetSkills: { type: "array", items: { type: "string" } },
      techStack: { type: "array", items: { type: "string" } },
      architectureNotes: { type: "string" },
      deliverables: { type: "array", items: { type: "string" } },
      milestones: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            title: { type: "string" },
          },
          required: ["id", "title"],
          additionalProperties: false,
        },
      },
      readmeTemplate: { type: "string" },
    },
    required: [
      "id",
      "title",
      "tagline",
      "difficulty",
      "targetSkills",
      "techStack",
      "architectureNotes",
      "deliverables",
      "milestones",
      "readmeTemplate",
    ],
    additionalProperties: false,
  },
};

// 5. Professional Identity Output
export const IdentityOutputSchema = z.object({
  resumeSummary: z.string(),
  linkedinHeadline: z.string(),
  linkedinAbout: z.string(),
  portfolioPitch: z.string(),
  readinessFeedback: z.array(z.string()).min(2).max(5),
  evidenceUsed: z.array(z.string()).min(2).max(8),
});
export type IdentityOutput = z.infer<typeof IdentityOutputSchema>;

export const IDENTITY_JSON_SCHEMA = {
  name: "identity_pack",
  strict: true,
  schema: {
    type: "object",
    properties: {
      resumeSummary: { type: "string" },
      linkedinHeadline: { type: "string" },
      linkedinAbout: { type: "string" },
      portfolioPitch: { type: "string" },
      readinessFeedback: { type: "array", items: { type: "string" } },
      evidenceUsed: { type: "array", items: { type: "string" } },
    },
    required: [
      "resumeSummary",
      "linkedinHeadline",
      "linkedinAbout",
      "portfolioPitch",
      "readinessFeedback",
      "evidenceUsed",
    ],
    additionalProperties: false,
  },
};

// 6. Autonomous AI Agent Chat + Executable Cross-Module Actions
export const AgentReplyOutputSchema = z.object({
  reply: z.string(),
  groundedFacts: z.array(z.string()).max(6),
  suggestedActions: z
    .array(
      z.object({
        id: z.string(),
        type: z.enum([
          "add_roadmap_milestone",
          "add_study_topic",
          "add_project",
          "add_schedule_block",
          "add_reminder",
        ]),
        label: z.string(),
        summary: z.string(),
        title: z.string(),
        detail: z.string(),
        phaseOrDay: z.string(),
        linkedSkill: z.string(),
      })
    )
    .max(3),
});
export type AgentReplyOutput = z.infer<typeof AgentReplyOutputSchema>;

export const AGENT_REPLY_JSON_SCHEMA = {
  name: "career_agent_reply",
  strict: true,
  schema: {
    type: "object",
    properties: {
      reply: { type: "string" },
      groundedFacts: { type: "array", items: { type: "string" } },
      suggestedActions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            type: {
              type: "string",
              enum: [
                "add_roadmap_milestone",
                "add_study_topic",
                "add_project",
                "add_schedule_block",
                "add_reminder",
              ],
            },
            label: { type: "string" },
            summary: { type: "string" },
            title: { type: "string" },
            detail: { type: "string" },
            phaseOrDay: { type: "string" },
            linkedSkill: { type: "string" },
          },
          required: [
            "id",
            "type",
            "label",
            "summary",
            "title",
            "detail",
            "phaseOrDay",
            "linkedSkill",
          ],
          additionalProperties: false,
        },
      },
    },
    required: ["reply", "groundedFacts", "suggestedActions"],
    additionalProperties: false,
  },
};

// 7. Weekly Action Plan
export const WeeklyPlanOutputSchema = z.object({
  title: z.string(),
  objective: z.string(),
  days: z
    .array(
      z.object({
        day: z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]),
        focus: z.string(),
        durationHours: z.number().min(0.5).max(8),
        tasks: z.array(z.string()).min(1).max(4),
      })
    )
    .length(7)
    .refine(days => new Set(days.map(d => d.day)).size === 7, {
      message: "Weekly plan must contain all 7 unique days Mon-Sun",
    }),
});
export type WeeklyPlanOutput = z.infer<typeof WeeklyPlanOutputSchema>;

export const WEEKLY_PLAN_JSON_SCHEMA = {
  name: "weekly_action_plan",
  strict: true,
  schema: {
    type: "object",
    properties: {
      title: { type: "string" },
      objective: { type: "string" },
      days: {
        type: "array",
        items: {
          type: "object",
          properties: {
            day: { type: "string", enum: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] },
            focus: { type: "string" },
            tasks: { type: "array", items: { type: "string" } },
            durationHours: { type: "number" },
          },
          required: ["day", "focus", "tasks", "durationHours"],
          additionalProperties: false,
        },
      },
    },
    required: ["title", "objective", "days"],
    additionalProperties: false,
  },
};

// 8. Mock Interview Question
export const InterviewQuestionOutputSchema = z.object({
  question: z.string(),
  focusArea: z.string(),
  hint: z.string(),
  groundedIn: z.string(),
});
export type InterviewQuestionOutput = z.infer<typeof InterviewQuestionOutputSchema>;

export const INTERVIEW_QUESTION_JSON_SCHEMA = {
  name: "mock_interview_question",
  strict: true,
  schema: {
    type: "object",
    properties: {
      question: { type: "string" },
      focusArea: { type: "string" },
      hint: { type: "string" },
      groundedIn: { type: "string" },
    },
    required: ["question", "focusArea", "hint", "groundedIn"],
    additionalProperties: false,
  },
};

// 9. Mock Interview Evaluation
export const InterviewEvalOutputSchema = z.object({
  score: z.number().min(0).max(100),
  rubric: z.object({
    clarity: z.number().min(0).max(100),
    depth: z.number().min(0).max(100),
    evidence: z.number().min(0).max(100),
    communication: z.number().min(0).max(100),
  }),
  strengths: z.array(z.string()).min(1).max(4),
  improvements: z.array(z.string()).min(1).max(4),
  sampleUpgrade: z.string(),
});
export type InterviewEvalOutput = z.infer<typeof InterviewEvalOutputSchema>;

export const INTERVIEW_EVAL_JSON_SCHEMA = {
  name: "mock_interview_evaluation",
  strict: true,
  schema: {
    type: "object",
    properties: {
      score: { type: "integer" },
      rubric: {
        type: "object",
        properties: {
          clarity: { type: "integer" },
          depth: { type: "integer" },
          evidence: { type: "integer" },
          communication: { type: "integer" },
        },
        required: ["clarity", "depth", "evidence", "communication"],
        additionalProperties: false,
      },
      strengths: { type: "array", items: { type: "string" } },
      improvements: { type: "array", items: { type: "string" } },
      sampleUpgrade: { type: "string" },
    },
    required: ["score", "rubric", "strengths", "improvements", "sampleUpgrade"],
    additionalProperties: false,
  },
};
