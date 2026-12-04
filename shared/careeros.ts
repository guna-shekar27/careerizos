import { z } from "zod";

export const WORKSPACE_SCHEMA_VERSION = 1;
export const WORKSPACE_STORAGE_KEY = "careeros_workspace_v1";

export const EducationStageSchema = z.enum([
  "class_10",
  "class_11_12",
  "undergrad_early",
  "undergrad_2nd_year",
  "final_year",
  "career_switcher",
]);
export type EducationStage = z.infer<typeof EducationStageSchema>;

export const EDUCATION_STAGE_LABELS: Record<EducationStage, string> = {
  class_10: "Class 10 Explorer",
  class_11_12: "Class 11–12 Senior Secondary",
  undergrad_early: "1st-Year Undergraduate",
  undergrad_2nd_year: "2nd-Year Engineering Student",
  final_year: "Final-Year Job Seeker",
  career_switcher: "Career Switcher / Early Pro",
};

export const SkillItemSchema = z.object({
  name: z.string().min(1),
  level: z.number().min(0).max(100),
  category: z.enum(["technical", "core", "tools", "soft"]).default("technical"),
  verifiedBy: z.string().optional(),
});
export type SkillItem = z.infer<typeof SkillItemSchema>;

export const RequiredSkillSchema = z.object({
  name: z.string().min(1),
  targetLevel: z.number().min(10).max(100),
  priority: z.enum(["critical", "important", "helpful"]).default("important"),
  category: z.enum(["technical", "core", "tools", "soft"]).default("technical"),
});
export type RequiredSkill = z.infer<typeof RequiredSkillSchema>;

export const CareerPathSchema = z.object({
  id: z.string(),
  title: z.string(),
  streamOrTrack: z.string(),
  matchScore: z.number().min(0).max(100),
  whyThisFits: z.string(),
  salaryOutlook: z.string(),
  growthOutlook: z.string(),
  requiredSkills: z.array(RequiredSkillSchema),
  dayInLife: z.string(),
  recommendedDegrees: z.array(z.string()).default([]),
  stages: z.array(EducationStageSchema).default(["class_10", "undergrad_2nd_year", "final_year"]),
});
export type CareerPath = z.infer<typeof CareerPathSchema>;

export const RoadmapPhaseSchema = z.enum(["short_term", "mid_term", "long_term"]);
export type RoadmapPhase = z.infer<typeof RoadmapPhaseSchema>;

export const RoadmapMilestoneSchema = z.object({
  id: z.string(),
  phase: RoadmapPhaseSchema,
  title: z.string(),
  description: z.string(),
  timeline: z.string(),
  priority: z.enum(["high", "medium", "low"]).default("medium"),
  completed: z.boolean().default(false),
  linkedSkill: z.string().optional(),
  deliverable: z.string().optional(),
});
export type RoadmapMilestone = z.infer<typeof RoadmapMilestoneSchema>;

export const QuizQuestionSchema = z.object({
  id: z.string(),
  question: z.string(),
  options: z.array(z.string()).min(2),
  correctIndex: z.number().int().min(0),
  explanation: z.string(),
});
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;

export const StudyTopicSchema = z.object({
  id: z.string(),
  skillName: z.string(),
  title: z.string(),
  cadence: z.enum(["daily", "weekly"]).default("weekly"),
  estimatedHours: z.number().min(1).max(40),
  summary: z.string(),
  practiceTask: z.string(),
  resources: z.array(z.string()).default([]),
  completed: z.boolean().default(false),
  quizPassed: z.boolean().default(false),
  quizScore: z.number().min(0).max(100).optional(),
  quiz: z.array(QuizQuestionSchema).default([]),
});
export type StudyTopic = z.infer<typeof StudyTopicSchema>;

export const ProjectStatusSchema = z.enum(["planned", "in_progress", "completed"]);
export type ProjectStatus = z.infer<typeof ProjectStatusSchema>;

export const ProjectMilestoneSchema = z.object({
  id: z.string(),
  title: z.string(),
  completed: z.boolean().default(false),
});

export const CapstoneProjectSchema = z.object({
  id: z.string(),
  title: z.string(),
  tagline: z.string(),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
  targetSkills: z.array(z.string()),
  techStack: z.array(z.string()),
  architectureNotes: z.string(),
  deliverables: z.array(z.string()),
  status: ProjectStatusSchema.default("planned"),
  milestones: z.array(ProjectMilestoneSchema),
  readmeTemplate: z.string(),
  repoUrl: z.string().optional(),
  demoSummary: z.string().optional(),
});
export type CapstoneProject = z.infer<typeof CapstoneProjectSchema>;

export const OpportunityCategorySchema = z.enum([
  "hackathon",
  "buildathon",
  "competition",
  "workshop",
  "scholarship",
  "fellowship",
]);
export type OpportunityCategory = z.infer<typeof OpportunityCategorySchema>;

export const OpportunityItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  organizer: z.string(),
  category: OpportunityCategorySchema,
  mode: z.enum(["Online", "Hybrid", "In-Person"]),
  deadlineIso: z.string(),
  eligibility: z.string(),
  stages: z.array(EducationStageSchema),
  tags: z.array(z.string()),
  prizeOrBenefit: z.string(),
  url: z.string().optional(),
  savedReminder: z.boolean().default(false),
});
export type OpportunityItem = z.infer<typeof OpportunityItemSchema>;

export const IdentityPackSchema = z.object({
  resumeSummary: z.string(),
  linkedinHeadline: z.string(),
  linkedinAbout: z.string(),
  portfolioPitch: z.string(),
  readinessFeedback: z.array(z.string()),
  evidenceUsed: z.array(z.string()),
  lastUpdatedIso: z.string(),
});
export type IdentityPack = z.infer<typeof IdentityPackSchema>;

export const ApplicationStageSchema = z.enum([
  "untracked",
  "saved",
  "applied",
  "interviewing",
  "offer",
]);
export type ApplicationStage = z.infer<typeof ApplicationStageSchema>;

export const RoleOpportunitySchema = z.object({
  id: z.string(),
  title: z.string(),
  company: z.string(),
  type: z.enum(["Internship", "Apprenticeship", "Entry-Level", "Research Fellowship"]),
  location: z.string(),
  stipendOrComp: z.string(),
  deadlineIso: z.string(),
  requiredSkills: z.array(z.string()),
  minReadiness: z.number().min(0).max(100),
  stages: z.array(EducationStageSchema),
  pipelineStage: ApplicationStageSchema.default("untracked"),
  notes: z.string().default(""),
  appliedDateIso: z.string().optional(),
});
export type RoleOpportunity = z.infer<typeof RoleOpportunitySchema>;

export const AgentActionSchema = z.object({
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
  executed: z.boolean().default(false),
  payload: z.record(z.string(), z.unknown()),
});
export type AgentAction = z.infer<typeof AgentActionSchema>;

export const AgentMessageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  timestampIso: z.string(),
  provider: z.string().optional(),
  groundedFacts: z.array(z.string()).optional(),
  actions: z.array(AgentActionSchema).optional(),
});
export type AgentMessage = z.infer<typeof AgentMessageSchema>;

export const WeeklyPlanDaySchema = z.object({
  day: z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]),
  focus: z.string(),
  tasks: z.array(z.string()),
  durationHours: z.number().min(0.5).max(12),
});
export type WeeklyPlanDay = z.infer<typeof WeeklyPlanDaySchema>;

export const WeeklyActionPlanSchema = z.object({
  title: z.string(),
  generatedAtIso: z.string(),
  objective: z.string(),
  days: z.array(WeeklyPlanDaySchema),
  provider: z.string().optional(),
});
export type WeeklyActionPlan = z.infer<typeof WeeklyActionPlanSchema>;

export const InterviewModeSchema = z.enum([
  "technical",
  "behavioral",
  "admission_stream",
]);
export type InterviewMode = z.infer<typeof InterviewModeSchema>;

export const InterviewEvaluationSchema = z.object({
  score: z.number().min(0).max(100),
  rubric: z.object({
    clarity: z.number().min(0).max(100),
    depth: z.number().min(0).max(100),
    evidence: z.number().min(0).max(100),
    communication: z.number().min(0).max(100),
  }),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  sampleUpgrade: z.string(),
  provider: z.string().optional(),
});
export type InterviewEvaluation = z.infer<typeof InterviewEvaluationSchema>;

export const InterviewTurnSchema = z.object({
  id: z.string(),
  mode: InterviewModeSchema,
  question: z.string(),
  focusArea: z.string(),
  answer: z.string(),
  evaluation: InterviewEvaluationSchema,
  timestampIso: z.string(),
});
export type InterviewTurn = z.infer<typeof InterviewTurnSchema>;

export const NotificationItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  message: z.string(),
  type: z.enum(["deadline", "milestone", "study", "opportunity", "system"]),
  dueDateIso: z.string().optional(),
  read: z.boolean().default(false),
  snoozedUntilIso: z.string().optional(),
  linkRoute: z.string().optional(),
  createdAtIso: z.string(),
});
export type NotificationItem = z.infer<typeof NotificationItemSchema>;

export const ScheduleBlockSchema = z.object({
  id: z.string(),
  day: z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]),
  timeSlot: z.string(),
  title: z.string(),
  category: z.enum(["study", "project", "deadline", "interview", "milestone"]),
  completed: z.boolean().default(false),
});
export type ScheduleBlock = z.infer<typeof ScheduleBlockSchema>;

export const VaultItemSchema = z.object({
  id: z.string(),
  kind: z.enum(["career", "learning", "project", "opportunity"]),
  refId: z.string(),
  title: z.string(),
  subtitle: z.string(),
  tags: z.array(z.string()).default([]),
  note: z.string().default(""),
  savedAtIso: z.string(),
});
export type VaultItem = z.infer<typeof VaultItemSchema>;

export const DiscoverAssessmentSchema = z.object({
  stage: EducationStageSchema,
  favoriteSubjects: z.array(z.string()),
  strengths: z.array(z.string()),
  interests: z.array(z.string()),
  workStyle: z.enum(["builder", "analyst", "collaborator", "researcher", "creative"]),
  weeklyHours: z.number().min(2).max(40),
  constraints: z.string().default(""),
});
export type DiscoverAssessment = z.infer<typeof DiscoverAssessmentSchema>;

export const AccountProfileSchema = z.object({
  id: z.string(),
  isPreset: z.boolean().default(false),
  presetKey: z.enum(["class_10", "undergrad_2nd_year", "final_year"]).optional(),
  name: z.string().min(1),
  handle: z.string().min(1),
  email: z.string().min(1),
  pin: z.string().optional(),
  avatarColor: z.string().default("#2554D9"),
  themePreference: z.enum(["light", "dark"]).default("light"),
  stage: EducationStageSchema,
  institution: z.string(),
  bio: z.string(),
  interests: z.array(z.string()),
  favoriteSubjects: z.array(z.string()),
  strengths: z.array(z.string()),
  workStyle: z.enum(["builder", "analyst", "collaborator", "researcher", "creative"]).default("builder"),
  activeCareerGoal: CareerPathSchema,
  discoveredCareers: z.array(CareerPathSchema),
  skills: z.array(SkillItemSchema),
  roadmap: z.array(RoadmapMilestoneSchema),
  studyPlan: z.array(StudyTopicSchema),
  projects: z.array(CapstoneProjectSchema),
  opportunities: z.array(OpportunityItemSchema),
  identity: IdentityPackSchema,
  roles: z.array(RoleOpportunitySchema),
  agentMessages: z.array(AgentMessageSchema),
  weeklyPlan: WeeklyActionPlanSchema,
  interviewHistory: z.array(InterviewTurnSchema),
  notifications: z.array(NotificationItemSchema),
  schedule: z.array(ScheduleBlockSchema),
  vault: z.array(VaultItemSchema),
  createdAtIso: z.string(),
  updatedAtIso: z.string(),
});
export type AccountProfile = z.infer<typeof AccountProfileSchema>;

export const AISettingsSchema = z.object({
  userGeminiApiKey: z.string().default(""),
  tone: z.enum(["encouraging_mentor", "direct_coach", "executive_concise"]).default("encouraging_mentor"),
  detailLevel: z.enum(["concise", "balanced", "deep_technical"]).default("balanced"),
  strictGrounding: z.boolean().default(true),
  forceFallbackMode: z.boolean().default(false),
});
export type AISettings = z.infer<typeof AISettingsSchema>;

export const RecoveryEventSchema = z.object({
  timestampIso: z.string(),
  reason: z.string(),
  rawPreview: z.string().optional(),
});

export const WorkspaceStateSchema = z.object({
  schemaVersion: z.literal(WORKSPACE_SCHEMA_VERSION),
  activeAccountId: z.string(),
  guestMode: z.boolean().default(false),
  accounts: z.array(AccountProfileSchema).min(1),
  aiSettings: AISettingsSchema,
  recoveryLog: z.array(RecoveryEventSchema).default([]),
  lastSavedIso: z.string(),
});
export type WorkspaceState = z.infer<typeof WorkspaceStateSchema>;

// Compact profile snapshot sent to AI endpoints (strict grounding, small token footprint)
export const AccountSnapshotSchema = z.object({
  name: z.string(),
  stage: EducationStageSchema,
  stageLabel: z.string(),
  institution: z.string(),
  bio: z.string(),
  activeCareerTitle: z.string(),
  activeCareerTrack: z.string(),
  requiredSkills: z.array(RequiredSkillSchema),
  skills: z.array(SkillItemSchema),
  interests: z.array(z.string()),
  favoriteSubjects: z.array(z.string()),
  strengths: z.array(z.string()),
  workStyle: z.string(),
  roadmapProgressPct: z.number(),
  completedMilestones: z.array(z.string()),
  pendingMilestones: z.array(z.string()),
  completedProjects: z.array(
    z.object({
      title: z.string(),
      techStack: z.array(z.string()),
      deliverables: z.array(z.string()),
    })
  ),
  inProgressProjects: z.array(z.string()),
  savedOpportunities: z.array(z.string()),
  readinessScore: z.number(),
  interviewAverage: z.number().nullable(),
});
export type AccountSnapshot = z.infer<typeof AccountSnapshotSchema>;

// ---------- Live Calculated Metrics (Single Source of Truth) ----------

export interface SkillGapResult {
  skillName: string;
  currentLevel: number;
  targetLevel: number;
  gap: number;
  priority: "critical" | "important" | "helpful";
  status: "met" | "close" | "gap";
}

export function computeSkillGaps(account: AccountProfile): SkillGapResult[] {
  const skillMap = new Map<string, number>();
  for (const s of account.skills) {
    skillMap.set(s.name.toLowerCase().trim(), s.level);
  }
  return account.activeCareerGoal.requiredSkills.map(req => {
    const exact = skillMap.get(req.name.toLowerCase().trim());
    let current = exact ?? 0;
    if (exact === undefined) {
      // Partial token match fallback (e.g., "Python" matches "Python Programming")
      for (const [k, v] of Array.from(skillMap.entries())) {
        const reqLower = req.name.toLowerCase();
        if (k.includes(reqLower) || reqLower.includes(k)) {
          current = Math.max(current, v);
        }
      }
    }
    const gap = Math.max(0, req.targetLevel - current);
    const status: SkillGapResult["status"] =
      gap === 0 ? "met" : gap <= 15 ? "close" : "gap";
    return {
      skillName: req.name,
      currentLevel: Math.round(current),
      targetLevel: req.targetLevel,
      gap: Math.round(gap),
      priority: req.priority,
      status,
    };
  }).sort((a, b) => b.gap - a.gap);
}

export interface ReadinessBreakdown {
  overall: number;
  roadmapPct: number;
  skillMatchPct: number;
  projectProofPct: number;
  interviewPct: number;
  completedMilestones: number;
  totalMilestones: number;
  completedProjects: number;
  interviewCount: number;
}

export function computeReadiness(account: AccountProfile): ReadinessBreakdown {
  const totalMilestones = account.roadmap.length;
  const completedMilestones = account.roadmap.filter(m => m.completed).length;
  const roadmapPct =
    totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

  const gaps = computeSkillGaps(account);
  const skillMatchPct =
    gaps.length > 0
      ? Math.round(
          gaps.reduce(
            (sum, g) => sum + Math.min(1, g.currentLevel / Math.max(1, g.targetLevel)),
            0
          ) /
            gaps.length *
            100
        )
      : 50;

  const completedProjects = account.projects.filter(p => p.status === "completed").length;
  const inProgressProjects = account.projects.filter(p => p.status === "in_progress").length;
  const targetProjects = account.stage === "class_10" ? 2 : 3;
  const projectProofPct = Math.min(
    100,
    Math.round(((completedProjects + inProgressProjects * 0.45) / targetProjects) * 100)
  );

  const interviewCount = account.interviewHistory.length;
  const interviewPct =
    interviewCount > 0
      ? Math.round(
          account.interviewHistory.reduce((acc, t) => acc + t.evaluation.score, 0) /
            interviewCount
        )
      : Math.min(65, Math.round(skillMatchPct * 0.7));

  // Weighted composite readiness score
  const overall = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        roadmapPct * 0.28 +
          skillMatchPct * 0.34 +
          projectProofPct * 0.23 +
          interviewPct * 0.15
      )
    )
  );

  return {
    overall,
    roadmapPct,
    skillMatchPct,
    projectProofPct,
    interviewPct,
    completedMilestones,
    totalMilestones,
    completedProjects,
    interviewCount,
  };
}

export function computeRoleMatch(
  account: AccountProfile,
  role: RoleOpportunity
): {
  matchPct: number;
  matchedSkills: string[];
  missingSkills: string[];
  readinessMet: boolean;
} {
  const readiness = computeReadiness(account);
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const req of role.requiredSkills) {
    const reqLow = req.toLowerCase();
    const found = account.skills.find(
      s =>
        s.level >= 45 &&
        (s.name.toLowerCase() === reqLow ||
          s.name.toLowerCase().includes(reqLow) ||
          reqLow.includes(s.name.toLowerCase()))
    );
    if (found) matchedSkills.push(req);
    else missingSkills.push(req);
  }

  const skillRatio =
    role.requiredSkills.length > 0
      ? matchedSkills.length / role.requiredSkills.length
      : 0.7;
  const readinessRatio = Math.min(1, readiness.overall / Math.max(1, role.minReadiness));
  const matchPct = Math.round((skillRatio * 0.68 + readinessRatio * 0.32) * 100);

  return {
    matchPct: Math.min(99, Math.max(15, matchPct)),
    matchedSkills,
    missingSkills,
    readinessMet: readiness.overall >= role.minReadiness,
  };
}

export function buildAccountSnapshot(account: AccountProfile): AccountSnapshot {
  const readiness = computeReadiness(account);
  return {
    name: account.name,
    stage: account.stage,
    stageLabel: EDUCATION_STAGE_LABELS[account.stage],
    institution: account.institution,
    bio: account.bio,
    activeCareerTitle: account.activeCareerGoal.title,
    activeCareerTrack: account.activeCareerGoal.streamOrTrack,
    requiredSkills: account.activeCareerGoal.requiredSkills,
    skills: account.skills,
    interests: account.interests,
    favoriteSubjects: account.favoriteSubjects,
    strengths: account.strengths,
    workStyle: account.workStyle,
    roadmapProgressPct: readiness.roadmapPct,
    completedMilestones: account.roadmap.filter(m => m.completed).map(m => m.title),
    pendingMilestones: account.roadmap.filter(m => !m.completed).map(m => m.title),
    completedProjects: account.projects
      .filter(p => p.status === "completed")
      .map(p => ({
        title: p.title,
        techStack: p.techStack,
        deliverables: p.deliverables,
      })),
    inProgressProjects: account.projects
      .filter(p => p.status === "in_progress")
      .map(p => p.title),
    savedOpportunities: account.opportunities
      .filter(o => o.savedReminder)
      .map(o => o.title),
    readinessScore: readiness.overall,
    interviewAverage:
      account.interviewHistory.length > 0 ? readiness.interviewPct : null,
  };
}

export function daysUntil(isoDate: string): number {
  const target = new Date(isoDate).getTime();
  if (Number.isNaN(target)) return 30;
  const diff = target - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export interface SmartNextStep {
  what: string;
  why: string;
  prerequisite: string;
  estimatedEffort: string;
  expectedOutcome: string;
  actionLabel: string;
  actionRoute: string;
  category: "skill_gap" | "roadmap" | "project" | "opportunity" | "interview" | "teamly";
}

/**
 * Deterministic Smart Next Step Engine: prioritizes one actionable,
 * structured next step derived strictly from real student progress.
 */
export function computeSmartNextStep(account: AccountProfile): SmartNextStep {
  const gaps = computeSkillGaps(account);
  const criticalGap = gaps.find(g => g.priority === "critical" && g.gap >= 15) ?? gaps[0];
  const nextMilestone = account.roadmap.find(m => !m.completed);
  const activeProject = account.projects.find(p => p.status === "in_progress");
  const plannedProject = account.projects.find(p => p.status === "planned");
  const urgentOpp = account.opportunities
    .filter(o => o.savedReminder)
    .sort((a, b) => daysUntil(a.deadlineIso) - daysUntil(b.deadlineIso))[0];

  if (urgentOpp && daysUntil(urgentOpp.deadlineIso) <= 10 && daysUntil(urgentOpp.deadlineIso) >= 0) {
    const d = daysUntil(urgentOpp.deadlineIso);
    return {
      what: `Finalize submission for "${urgentOpp.title}" (${urgentOpp.organizer})`,
      why: `Your saved deadline is in ${d} day${d === 1 ? "" : "s"}, and completing this adds verified external experience for ${account.activeCareerGoal.title}.`,
      prerequisite: "Review eligibility requirements and confirm your project or team submission link.",
      estimatedEffort: "2–4 hours",
      expectedOutcome: "Submitted application or hackathon entry strengthening your external profile.",
      actionLabel: "Open Opportunities Radar",
      actionRoute: "/opportunities",
      category: "opportunity",
    };
  }

  if (criticalGap && criticalGap.gap >= 20) {
    return {
      what: `Close your ${criticalGap.skillName} gap (${criticalGap.currentLevel}% → ${criticalGap.targetLevel}%)`,
      why: `${criticalGap.skillName} is marked ${criticalGap.priority} for ${account.activeCareerGoal.title} and directly raises both your Readiness Score and internship match rate.`,
      prerequisite:
        account.skills.length > 0
          ? `Build on your existing foundation in ${account.skills[0].name} (${account.skills[0].level}%).`
          : "Review core fundamentals in Learn & Upskill.",
      estimatedEffort: `${Math.max(2, Math.min(8, Math.ceil(criticalGap.gap / 8)))} hours this week`,
      expectedOutcome: `Measurable proficiency gain in ${criticalGap.skillName} backed by a passed practice quiz.`,
      actionLabel: "Open Learn & Upskill",
      actionRoute: "/learn",
      category: "skill_gap",
    };
  }

  if (activeProject) {
    const remaining = activeProject.milestones.filter(m => !m.completed);
    return {
      what: `Complete next milestone on "${activeProject.title}"${remaining[0] ? `: ${remaining[0].title}` : ""}`,
      why: `Shipping a finished capstone with clear deliverables is the highest-signal proof of readiness for ${account.activeCareerGoal.title}.`,
      prerequisite: `Tech stack setup (${activeProject.techStack.slice(0, 3).join(", ")}).`,
      estimatedEffort: "3–5 hours",
      expectedOutcome: "Portfolio-ready milestone artifact that increases Build Studio & Readiness progress.",
      actionLabel: "Open Build Studio",
      actionRoute: "/studio",
      category: "project",
    };
  }

  if (nextMilestone) {
    return {
      what: `Advance roadmap milestone: "${nextMilestone.title}"`,
      why: `This ${nextMilestone.priority}-priority milestone moves your ${account.activeCareerGoal.title} roadmap forward (${nextMilestone.timeline}).`,
      prerequisite: nextMilestone.linkedSkill
        ? `Working familiarity with ${nextMilestone.linkedSkill}.`
        : "Review previous roadmap milestones.",
      estimatedEffort: "2–3 hours",
      expectedOutcome: nextMilestone.deliverable || "Completed roadmap checkpoint reflected in your Readiness Score.",
      actionLabel: "Open Dynamic Roadmap",
      actionRoute: "/roadmap",
      category: "roadmap",
    };
  }

  if (plannedProject) {
    return {
      what: `Start building "${plannedProject.title}" solo or with a Teamly squad`,
      why: "Translating roadmap skills into shipped collaborative work builds verifiable evidence for internships.",
      prerequisite: `Core concepts in ${plannedProject.targetSkills.slice(0, 2).join(" & ") || "your target stack"}.`,
      estimatedEffort: "4–6 hours for initial prototype",
      expectedOutcome: "Active project workspace with milestones and portfolio README.",
      actionLabel: "Open Teamly Collaboration",
      actionRoute: "/teamly",
      category: "teamly",
    };
  }

  return {
    what: `Run a mock interview for ${account.activeCareerGoal.title}`,
    why: "Practicing rubric-evaluated technical and behavioral answers turns strong skills into offers.",
    prerequisite: "At least one completed project or roadmap milestone to reference as evidence.",
    estimatedEffort: "30–45 minutes",
    expectedOutcome: "Scored interview rubric with actionable upgrade feedback.",
    actionLabel: "Open Mock Interview",
    actionRoute: "/interview",
    category: "interview",
  };
}
