import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  AccountProfileSchema,
  buildAccountSnapshot,
  computeReadiness,
  computeRoleMatch,
  computeSkillGaps,
  computeSmartNextStep,
  daysUntil,
  type DiscoverAssessment,
} from "../shared/careeros";
import { createSeedAccounts } from "../client/src/data/seedAccounts";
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
} from "./ai/fallbacks";
import {
  AgentReplyOutputSchema,
  DiscoverCareerOutputSchema,
  IdentityOutputSchema,
  InterviewEvalOutputSchema,
  InterviewQuestionOutputSchema,
  ProjectBlueprintOutputSchema,
  RoadmapOutputSchema,
  StudyPlanOutputSchema,
  WeeklyPlanOutputSchema,
} from "./ai/schemas";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

describe("CareerOS seed accounts, domain schemas & readiness engine", () => {
  it("validates all 3 pre-built student accounts against strict AccountProfileSchema", () => {
    const accounts = createSeedAccounts();
    expect(accounts.length).toBe(3);
    for (const acc of accounts) {
      const parsed = AccountProfileSchema.safeParse(acc);
      expect(parsed.success, `Failed validating ${acc.name}`).toBe(true);
    }
  });

  it("recalculates Readiness Score accurately when milestones, projects, and interviews progress", () => {
    const [, priya] = createSeedAccounts();
    const r0 = computeReadiness(priya);
    expect(r0.overall).toBeGreaterThan(0);
    expect(r0.overall).toBeLessThan(100);

    const upgraded = {
      ...priya,
      roadmap: priya.roadmap.map((m: (typeof priya.roadmap)[number]) => ({ ...m, completed: true })),
      projects: priya.projects.map((p: (typeof priya.projects)[number]) => ({ ...p, status: "completed" as const })),
      interviewHistory: [
        ...priya.interviewHistory,
        {
          id: "t-test",
          mode: "technical" as const,
          question: "Explain SQL indexing.",
          focusArea: "SQL",
          answer: "B-tree indexes accelerate filtered lookups with a trade-off on write overhead.",
          evaluation: {
            score: 90,
            rubric: { clarity: 92, depth: 88, evidence: 90, communication: 90 },
            strengths: ["Clear trade-off"],
            improvements: ["Mention composite index ordering"],
            sampleUpgrade: "Cite leftmost-prefix rule for multi-column indexes.",
          },
          timestampIso: new Date().toISOString(),
        },
      ],
    };

    const r1 = computeReadiness(upgraded);
    expect(r1.roadmapPct).toBe(100);
    expect(r1.overall).toBeGreaterThan(r0.overall);
  });

  it("ranks skill gaps descending and identifies matched vs missing role skills", () => {
    const [, priya] = createSeedAccounts();
    const gaps = computeSkillGaps(priya);
    expect(gaps.length).toBeGreaterThan(0);
    for (let i = 1; i < gaps.length; i++) {
      expect(gaps[i - 1].gap).toBeGreaterThanOrEqual(gaps[i].gap);
    }

    const match = computeRoleMatch(priya, priya.roles[0]);
    expect(match.matchPct).toBeGreaterThanOrEqual(0);
    expect(match.matchPct).toBeLessThanOrEqual(100);
    expect(match.matchedSkills.length + match.missingSkills.length).toBe(
      priya.roles[0].requiredSkills.length
    );
  });

  it("computes deterministic 6-part Smart Next Step across urgent deadlines, skill gaps, projects, milestones, and interview fallback", () => {
    const [, priya] = createSeedAccounts();

    // 1. Urgent saved opportunity deadline (within 5 days) takes top priority
    const soonIso = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString();
    const urgentAcc = {
      ...priya,
      opportunities: [
        {
          ...priya.opportunities[0],
          savedReminder: true,
          deadlineIso: soonIso,
        },
      ],
    };
    const urgentStep = computeSmartNextStep(urgentAcc);
    expect(urgentStep.category).toBe("opportunity");
    expect(urgentStep.actionRoute).toBe("/opportunities");
    expect(urgentStep.what.length).toBeGreaterThan(10);
    expect(urgentStep.why.length).toBeGreaterThan(10);
    expect(urgentStep.prerequisite.length).toBeGreaterThan(5);
    expect(urgentStep.estimatedEffort.length).toBeGreaterThan(3);
    expect(urgentStep.expectedOutcome.length).toBeGreaterThan(10);

    // 2. Critical skill gap >= 20 takes priority when no urgent deadline exists
    const noUrgentOpps = priya.opportunities.map(o => ({ ...o, savedReminder: false }));
    const gapAcc = {
      ...priya,
      opportunities: noUrgentOpps,
      skills: [],
    };
    const gapStep = computeSmartNextStep(gapAcc);
    expect(gapStep.category).toBe("skill_gap");
    expect(gapStep.actionRoute).toBe("/learn");

    // 3. When skills are met and an in-progress project exists, prioritizes project milestone
    const metSkills = priya.activeCareerGoal.requiredSkills.map(r => ({
      name: r.name,
      level: 100,
      category: r.category,
    }));
    const projAcc = {
      ...priya,
      opportunities: noUrgentOpps,
      skills: metSkills,
      projects: priya.projects.map((p, i) => ({
        ...p,
        status: i === 0 ? ("in_progress" as const) : ("completed" as const),
      })),
    };
    const projStep = computeSmartNextStep(projAcc);
    expect(projStep.category).toBe("project");
    expect(projStep.actionRoute).toBe("/studio");

    // 4. When all projects & milestones & skills are done, recommends mock interview
    const doneAcc = {
      ...priya,
      opportunities: noUrgentOpps,
      skills: metSkills,
      projects: priya.projects.map(p => ({ ...p, status: "completed" as const })),
      roadmap: priya.roadmap.map(m => ({ ...m, completed: true })),
    };
    const interviewStep = computeSmartNextStep(doneAcc);
    expect(interviewStep.category).toBe("interview");
    expect(interviewStep.actionRoute).toBe("/interview");
  });

  it("handles daysUntil and partial skill-token matching edge cases cleanly", () => {
    expect(daysUntil("invalid-date")).toBe(30);
    const tomorrow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
    expect(daysUntil(tomorrow)).toBeGreaterThanOrEqual(1);

    const [, priya] = createSeedAccounts();
    const emptyRole = { ...priya.roles[0], requiredSkills: [] };
    const emptyMatch = computeRoleMatch(priya, emptyRole);
    expect(emptyMatch.matchPct).toBeGreaterThanOrEqual(15);
    expect(emptyMatch.matchPct).toBeLessThanOrEqual(99);
    expect(emptyMatch.missingSkills).toEqual([]);
  });
});

describe("CareerOS strict Zod AI schemas & anti-hallucination fallbacks", () => {
  it("validates all 9 deterministic fallback outputs against strict Zod schemas", () => {
    const [aarav, priya] = createSeedAccounts();
    const snap = buildAccountSnapshot(priya);

    const assessment: DiscoverAssessment = {
      stage: priya.stage,
      favoriteSubjects: priya.favoriteSubjects,
      interests: priya.interests,
      strengths: ["Building web apps", "Systems thinking"],
      workStyle: "builder",
      weeklyHours: 12,
      constraints: "Preparing for summer SWE internships",
    };

    expect(
      DiscoverCareerOutputSchema.safeParse(fallbackDiscoverCareers(assessment, snap)).success
    ).toBe(true);
    expect(RoadmapOutputSchema.safeParse(fallbackGenerateRoadmap(snap)).success).toBe(true);
    expect(StudyPlanOutputSchema.safeParse(fallbackGenerateStudyPlan(snap)).success).toBe(true);
    expect(
      ProjectBlueprintOutputSchema.safeParse(fallbackGenerateProjectBlueprint(snap)).success
    ).toBe(true);
    expect(IdentityOutputSchema.safeParse(fallbackRefineIdentity(snap, "impact")).success).toBe(
      true
    );
    expect(
      AgentReplyOutputSchema.safeParse(fallbackAgentReply(snap, "What should I focus on?")).success
    ).toBe(true);
    expect(WeeklyPlanOutputSchema.safeParse(fallbackWeeklyPlan(snap)).success).toBe(true);

    const q = fallbackInterviewQuestion(snap, "technical", []);
    expect(InterviewQuestionOutputSchema.safeParse(q).success).toBe(true);
    const ev = fallbackEvaluateAnswer(
      snap,
      q.question,
      "In my TypeScript and React project I designed typed API contracts and validated input payloads because runtime schema checks prevented integration bugs."
    );
    expect(InterviewEvalOutputSchema.safeParse(ev).success).toBe(true);

    // Strict anti-hallucination verification on a student with ZERO completed projects
    const zeroProjectAcc = {
      ...aarav,
      projects: aarav.projects.map((p: (typeof aarav.projects)[number]) => ({ ...p, status: "planned" as const })),
    };
    const zeroSnap = buildAccountSnapshot(zeroProjectAcc);
    const zeroIdentity = fallbackRefineIdentity(zeroSnap, "early_career");
    expect(IdentityOutputSchema.safeParse(zeroIdentity).success).toBe(true);
    expect(zeroIdentity.evidenceUsed.join(" ")).toContain("No completed projects claimed");
  });
});

describe("CareerOS public tRPC procedures & security hygiene", () => {
  const publicCtx: TrpcContext = {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {} } as unknown as TrpcContext["res"],
  };

  it("exposes public diagnostics and executes AI procedures without login wall", async () => {
    const caller = appRouter.createCaller(publicCtx);
    const diag = await caller.ai.diagnostics();
    expect(diag.serverStatus).toBe("ok");
    expect(diag.securityChecks.zeroLoginWall).toBe(true);
    expect(diag.securityChecks.hardcodedSecrets).toBe(false);
    expect(diag.securityChecks.strictSchemaValidation).toBe(true);

    const [, priya] = createSeedAccounts();
    const snap = buildAccountSnapshot(priya);
    const chatRes = await caller.ai.agentChat({
      snapshot: snap,
      message: "Help me close my biggest skill gap this week.",
      aiSettings: {
        userGeminiApiKey: "",
        tone: "encouraging_mentor",
        detailLevel: "balanced",
        strictGrounding: true,
        forceFallbackMode: true,
      },
    });
    expect(chatRes.provider).toBe("deterministic_fallback");
    expect(chatRes.data.reply.length).toBeGreaterThan(20);
    expect(chatRes.data.suggestedActions.length).toBeGreaterThan(0);

    // Verify weekly plan endpoint works in deterministic fallback
    const planRes = await caller.ai.generateWeeklyPlan({
      snapshot: snap,
      aiSettings: {
        userGeminiApiKey: "",
        tone: "direct_coach",
        detailLevel: "concise",
        strictGrounding: true,
        forceFallbackMode: true,
      },
    });
    expect(planRes.provider).toBe("deterministic_fallback");
    expect(planRes.data.days.length).toBeGreaterThanOrEqual(5);

    // Reject empty/invalid chat message via Zod input validation
    await expect(
      caller.ai.agentChat({
        snapshot: snap,
        message: "",
        aiSettings: {
          userGeminiApiKey: "",
          tone: "encouraging_mentor",
          detailLevel: "balanced",
          strictGrounding: true,
          forceFallbackMode: true,
        },
      })
    ).rejects.toThrow();
  });

  it("contains zero hardcoded Gemini or OpenAI API keys across source files", () => {
    const roots = [
      path.resolve(process.cwd(), "client/src"),
      path.resolve(process.cwd(), "server"),
      path.resolve(process.cwd(), "shared"),
    ];
    const secretPattern = /(AIza[0-9A-Za-z_-]{30,}|sk-[A-Za-z0-9]{24,})/;

    const walk = (dir: string): string[] => {
      if (!fs.existsSync(dir)) return [];
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      return entries.flatMap(entry => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return walk(full);
        if (/\.(ts|tsx|js|jsx|json)$/.test(entry.name)) return [full];
        return [];
      });
    };

    for (const root of roots) {
      for (const file of walk(root)) {
        const content = fs.readFileSync(file, "utf-8");
        expect(secretPattern.test(content), `Found hardcoded secret in ${file}`).toBe(false);
      }
    }
  });
});
