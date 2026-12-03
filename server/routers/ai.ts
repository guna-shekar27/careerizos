import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import {
  AISettingsSchema,
  AccountSnapshotSchema,
  DiscoverAssessmentSchema,
  InterviewModeSchema,
} from "../../shared/careeros";
import {
  buildGroundingSystemPreamble,
  getSystemDiagnostics,
  runStructuredAI,
  testUserGeminiKey,
} from "../ai/engine";
import {
  AGENT_REPLY_JSON_SCHEMA,
  AgentReplyOutputSchema,
  DISCOVER_JSON_SCHEMA,
  DiscoverCareerOutputSchema,
  IDENTITY_JSON_SCHEMA,
  INTERVIEW_EVAL_JSON_SCHEMA,
  INTERVIEW_QUESTION_JSON_SCHEMA,
  IdentityOutputSchema,
  InterviewEvalOutputSchema,
  InterviewQuestionOutputSchema,
  PROJECT_BLUEPRINT_JSON_SCHEMA,
  ProjectBlueprintOutputSchema,
  ROADMAP_JSON_SCHEMA,
  RoadmapOutputSchema,
  STUDY_PLAN_JSON_SCHEMA,
  StudyPlanOutputSchema,
  WEEKLY_PLAN_JSON_SCHEMA,
  WeeklyPlanOutputSchema,
} from "../ai/schemas";
import {
  fallbackAgentReply,
  fallbackDiscoverCareers,
  fallbackEvaluateAnswer,
  fallbackGenerateProjectBlueprint,
  fallbackGenerateRoadmap,
  fallbackGenerateStudyPlan,
  fallbackInterviewQuestion,
  fallbackRefineIdentity,
  fallbackWeeklyPlan,
} from "../ai/fallbacks";

const OptionalSettings = AISettingsSchema.partial().optional();

export const aiRouter = router({
  diagnostics: publicProcedure.query(async () => {
    return getSystemDiagnostics();
  }),

  testGeminiKey: publicProcedure
    .input(z.object({ apiKey: z.string() }))
    .mutation(async ({ input }) => {
      return testUserGeminiKey(input.apiKey);
    }),

  discoverCareers: publicProcedure
    .input(
      z.object({
        snapshot: AccountSnapshotSchema,
        assessment: DiscoverAssessmentSchema,
        aiSettings: OptionalSettings,
      })
    )
    .mutation(async ({ input }) => {
      const systemPrompt = buildGroundingSystemPreamble(input.snapshot, input.aiSettings);
      const userPrompt = [
        "Run the Discover Career & Stream Finder assessment for this student.",
        "Return 3 to 4 ranked career/stream paths tailored specifically to their education stage, favorite subjects, strengths, interests, and work style.",
        "For Class 10 / 11-12 students, explicitly include stream selection guidance (e.g., Science PCM+CS, Commerce+Math, Design) in streamOrTrack.",
        "Each rationale must reference their actual answers without inventing credentials.",
        `ASSESSMENT INPUT: ${JSON.stringify(input.assessment)}`,
      ].join("\n");

      return runStructuredAI({
        systemPrompt,
        userPrompt,
        jsonSchema: DISCOVER_JSON_SCHEMA,
        zodSchema: DiscoverCareerOutputSchema,
        aiSettings: input.aiSettings,
        fallback: () => fallbackDiscoverCareers(input.assessment, input.snapshot),
      });
    }),

  generateRoadmap: publicProcedure
    .input(
      z.object({
        snapshot: AccountSnapshotSchema,
        focusNotes: z.string().optional(),
        aiSettings: OptionalSettings,
      })
    )
    .mutation(async ({ input }) => {
      const systemPrompt = buildGroundingSystemPreamble(input.snapshot, input.aiSettings);
      const userPrompt = [
        `Build a phased career roadmap (short_term, mid_term, long_term) with 7 to 9 concrete milestones for ${input.snapshot.activeCareerTitle}.`,
        "Account for the student's current education stage, existing skills, and largest skill gaps.",
        input.focusNotes ? `Additional user goal/constraint: ${input.focusNotes}` : "",
        "Every milestone must have a specific timeline, linkedSkill, and measurable deliverable.",
      ]
        .filter(Boolean)
        .join("\n");

      return runStructuredAI({
        systemPrompt,
        userPrompt,
        jsonSchema: ROADMAP_JSON_SCHEMA,
        zodSchema: RoadmapOutputSchema,
        aiSettings: input.aiSettings,
        fallback: () => fallbackGenerateRoadmap(input.snapshot),
      });
    }),

  generateStudyPlan: publicProcedure
    .input(
      z.object({
        snapshot: AccountSnapshotSchema,
        targetSkill: z.string().optional(),
        aiSettings: OptionalSettings,
      })
    )
    .mutation(async ({ input }) => {
      const systemPrompt = buildGroundingSystemPreamble(input.snapshot, input.aiSettings);
      const userPrompt = [
        "Generate a structured daily/weekly upskilling plan (3 to 4 topics) targeting the student's biggest verified skill gaps.",
        input.targetSkill ? `Prioritize skill: ${input.targetSkill}` : "",
        "Each topic MUST include a concrete hands-on practiceTask and 2 to 3 multiple-choice knowledge check quiz questions with accurate correctIndex and clear explanation.",
      ]
        .filter(Boolean)
        .join("\n");

      return runStructuredAI({
        systemPrompt,
        userPrompt,
        jsonSchema: STUDY_PLAN_JSON_SCHEMA,
        zodSchema: StudyPlanOutputSchema,
        aiSettings: input.aiSettings,
        fallback: () => fallbackGenerateStudyPlan(input.snapshot),
      });
    }),

  generateProjectBlueprint: publicProcedure
    .input(
      z.object({
        snapshot: AccountSnapshotSchema,
        focusSkill: z.string().optional(),
        themePrompt: z.string().optional(),
        aiSettings: OptionalSettings,
      })
    )
    .mutation(async ({ input }) => {
      const systemPrompt = buildGroundingSystemPreamble(input.snapshot, input.aiSettings);
      const userPrompt = [
        "Design 1 tailored capstone/build project matched to this student's education stage and skill gaps.",
        input.focusSkill ? `Primary skill to build: ${input.focusSkill}` : "",
        input.themePrompt ? `User interest/idea: ${input.themePrompt}` : "",
        "Provide step-by-step milestones, architectureNotes, deliverables, and a clean GitHub README markdown template grounded strictly in real tech stack and deliverables.",
      ]
        .filter(Boolean)
        .join("\n");

      return runStructuredAI({
        systemPrompt,
        userPrompt,
        jsonSchema: PROJECT_BLUEPRINT_JSON_SCHEMA,
        zodSchema: ProjectBlueprintOutputSchema,
        aiSettings: input.aiSettings,
        fallback: () => fallbackGenerateProjectBlueprint(input.snapshot, input.focusSkill),
      });
    }),

  refineIdentity: publicProcedure
    .input(
      z.object({
        snapshot: AccountSnapshotSchema,
        style: z.enum(["concise", "impact", "early_career"]).default("impact"),
        aiSettings: OptionalSettings,
      })
    )
    .mutation(async ({ input }) => {
      const systemPrompt = buildGroundingSystemPreamble(input.snapshot, input.aiSettings);
      const userPrompt = [
        `Generate an evidence-backed Professional Identity Pack in "${input.style}" style.`,
        "Include: resumeSummary, linkedinHeadline, linkedinAbout, portfolioPitch, readinessFeedback, and evidenceUsed.",
        "CRITICAL RULE: Only cite skills, institution, stage, and COMPLETED projects present in the snapshot. Do NOT claim in-progress projects as shipped or invent internships, GPAs, or metrics.",
      ].join("\n");

      return runStructuredAI({
        systemPrompt,
        userPrompt,
        jsonSchema: IDENTITY_JSON_SCHEMA,
        zodSchema: IdentityOutputSchema,
        aiSettings: input.aiSettings,
        fallback: () => fallbackRefineIdentity(input.snapshot, input.style),
      });
    }),

  agentChat: publicProcedure
    .input(
      z.object({
        snapshot: AccountSnapshotSchema,
        message: z.string().min(1).max(2000),
        recentHistory: z
          .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() }))
          .max(8)
          .default([]),
        aiSettings: OptionalSettings,
      })
    )
    .mutation(async ({ input }) => {
      const systemPrompt = buildGroundingSystemPreamble(input.snapshot, input.aiSettings);
      const historyBlock =
        input.recentHistory.length > 0
          ? `RECENT CONVERSATION:\n${input.recentHistory.map(m => `${m.role.toUpperCase()}: ${m.content.slice(0, 400)}`).join("\n")}\n\n`
          : "";

      const userPrompt = [
        historyBlock,
        `STUDENT MESSAGE: ${input.message}`,
        "",
        "Respond as the student's Autonomous AI Career Companion.",
        "Cite real facts from their profile in groundedFacts.",
        "Include 1 to 3 concrete suggestedActions the user can execute in one click across modules (add_roadmap_milestone, add_study_topic, add_project, add_schedule_block, or add_reminder).",
        "For add_roadmap_milestone set phaseOrDay to short_term|mid_term|long_term. For add_schedule_block set phaseOrDay to Mon|Tue|Wed|Thu|Fri|Sat|Sun. For add_study_topic set phaseOrDay to daily|weekly.",
      ].join("\n");

      return runStructuredAI({
        systemPrompt,
        userPrompt,
        jsonSchema: AGENT_REPLY_JSON_SCHEMA,
        zodSchema: AgentReplyOutputSchema,
        aiSettings: input.aiSettings,
        fallback: () => fallbackAgentReply(input.snapshot, input.message),
      });
    }),

  generateWeeklyPlan: publicProcedure
    .input(
      z.object({
        snapshot: AccountSnapshotSchema,
        aiSettings: OptionalSettings,
      })
    )
    .mutation(async ({ input }) => {
      const systemPrompt = buildGroundingSystemPreamble(input.snapshot, input.aiSettings);
      const userPrompt = [
        "Generate a personalized 7-day Weekly Action Plan (Mon through Sun) grounded in the student's actual pending milestones, top skill gaps, active projects, and stage.",
        "Keep hours realistic for their education stage.",
      ].join("\n");

      return runStructuredAI({
        systemPrompt,
        userPrompt,
        jsonSchema: WEEKLY_PLAN_JSON_SCHEMA,
        zodSchema: WeeklyPlanOutputSchema,
        aiSettings: input.aiSettings,
        fallback: () => fallbackWeeklyPlan(input.snapshot),
      });
    }),

  mockInterviewNext: publicProcedure
    .input(
      z.object({
        snapshot: AccountSnapshotSchema,
        mode: InterviewModeSchema,
        previousQuestions: z.array(z.string()).max(15).default([]),
        aiSettings: OptionalSettings,
      })
    )
    .mutation(async ({ input }) => {
      const systemPrompt = buildGroundingSystemPreamble(input.snapshot, input.aiSettings);
      const userPrompt = [
        `Generate ONE realistic ${input.mode} mock interview question tailored strictly to this student's education stage (${input.snapshot.stageLabel}), active career goal (${input.snapshot.activeCareerTitle}), and real skills/projects.`,
        input.previousQuestions.length > 0
          ? `Do NOT repeat these already-asked questions: ${JSON.stringify(input.previousQuestions)}`
          : "",
        "Provide focusArea, a helpful structural hint, and groundedIn (which profile element inspired the question).",
      ]
        .filter(Boolean)
        .join("\n");

      return runStructuredAI({
        systemPrompt,
        userPrompt,
        jsonSchema: INTERVIEW_QUESTION_JSON_SCHEMA,
        zodSchema: InterviewQuestionOutputSchema,
        aiSettings: input.aiSettings,
        fallback: () =>
          fallbackInterviewQuestion(input.snapshot, input.mode, input.previousQuestions),
      });
    }),

  mockInterviewEvaluate: publicProcedure
    .input(
      z.object({
        snapshot: AccountSnapshotSchema,
        mode: InterviewModeSchema,
        question: z.string().min(5),
        answer: z.string().min(5).max(5000),
        aiSettings: OptionalSettings,
      })
    )
    .mutation(async ({ input }) => {
      const systemPrompt = buildGroundingSystemPreamble(input.snapshot, input.aiSettings);
      const userPrompt = [
        `Evaluate the student's ${input.mode} mock interview response fairly for a ${input.snapshot.stageLabel}.`,
        `QUESTION: ${input.question}`,
        `STUDENT ANSWER: ${input.answer}`,
        "Return an objective overall score (0-100), rubric breakdown (clarity, depth, evidence, communication), specific strengths, concrete improvement advice, and a concise sampleUpgrade showing how to elevate their answer without fabricating credentials.",
      ].join("\n");

      return runStructuredAI({
        systemPrompt,
        userPrompt,
        jsonSchema: INTERVIEW_EVAL_JSON_SCHEMA,
        zodSchema: InterviewEvalOutputSchema,
        aiSettings: input.aiSettings,
        fallback: () =>
          fallbackEvaluateAnswer(input.snapshot, input.question, input.answer),
      });
    }),
});
