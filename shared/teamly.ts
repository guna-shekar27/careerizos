import { z } from "zod";

// ============================================================================
// TEAMLY SHARED CONTRACTS, MATCHING ENGINE, PRIVACY & RBAC
// ============================================================================

export const TEAM_ROLES = [
  "Team Owner",
  "Team Leader",
  "Project Manager",
  "Developer",
  "Designer",
  "Researcher",
  "Documentation Lead",
  "Contributor",
] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];

export const TASK_STATUSES = [
  "backlog",
  "todo",
  "in_progress",
  "in_review",
  "completed",
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  backlog: "Backlog",
  todo: "To Do",
  in_progress: "In Progress",
  in_review: "In Review",
  completed: "Completed",
};

export const PROJECT_STATUSES = [
  "Planning",
  "In Progress",
  "Under Review",
  "Completed",
  "On Hold",
] as const;
export type TeamProjectStatus = (typeof PROJECT_STATUSES)[number];

export const STUDY_GROUP_CATEGORIES = [
  "Data Structures & Algorithms",
  "Python",
  "Java",
  "Artificial Intelligence",
  "Machine Learning",
  "Web Development",
  "Cloud Computing",
  "Competitive Programming",
  "Interview Preparation",
] as const;

export const TechnicalSkillSchema = z.object({
  name: z.string().min(1),
  category: z.enum([
    "language",
    "framework",
    "database",
    "ai_ml",
    "cloud",
    "dev_tool",
    "design_tool",
  ]),
  level: z.enum(["Beginner", "Intermediate", "Advanced"]),
  selfReported: z.boolean().default(true),
});
export type TechnicalSkill = z.infer<typeof TechnicalSkillSchema>;

export const NonTechnicalSkillSchema = z.object({
  name: z.string().min(1),
  level: z.enum(["Beginner", "Intermediate", "Advanced"]),
});
export type NonTechnicalSkill = z.infer<typeof NonTechnicalSkillSchema>;

export const VisibilitySettingsSchema = z.object({
  showCity: z.boolean().default(true),
  showInstitution: z.boolean().default(true),
  showPortfolioLinks: z.boolean().default(true),
  showAvailability: z.boolean().default(true),
  discoverable: z.boolean().default(true),
});
export type VisibilitySettings = z.infer<typeof VisibilitySettingsSchema>;

export interface PublicCollaborationProfile {
  studentId: string;
  displayName: string;
  handle: string;
  avatarColor: string;
  education: string;
  institution: string;
  courseBranch: string;
  academicYear: string;
  city: string;
  bio: string;
  technicalSkills: TechnicalSkill[];
  nonTechnicalSkills: NonTechnicalSkill[];
  experienceLevel: "Beginner" | "Intermediate" | "Advanced";
  preferredTeamSize: string;
  preferredCategories: string[];
  availableHoursPerWeek: number;
  preferredWorkingDays: string[];
  collaborationMode: "Remote" | "Offline" | "Hybrid";
  communicationLanguage: string;
  leadershipPreference: "Lead" | "Co-Lead" | "Contributor" | "Flexible";
  preferredRoles: string[];
  careerGoalTitle: string;
  learningObjectives: string[];
  githubUrl: string;
  linkedinUrl: string;
  completedProjectsCount: number;
  hackathonsCount: number;
  achievements: string[];
  certificates: string[];
  seekingTeam: boolean;
  visibilitySettings: VisibilitySettings;
  isDemo: boolean;
  profileCompletionPct: number;
}

/**
 * Computes honest profile completion percentage across real fields.
 */
export function computeProfileCompletion(profile: {
  displayName?: string;
  education?: string;
  institution?: string;
  bio?: string;
  technicalSkills?: unknown[];
  nonTechnicalSkills?: unknown[];
  preferredCategories?: unknown[];
  preferredRoles?: unknown[];
  availableHoursPerWeek?: number;
  careerGoalTitle?: string;
  githubUrl?: string;
  linkedinUrl?: string;
}): number {
  const checks = [
    Boolean(profile.displayName?.trim()),
    Boolean(profile.education?.trim()),
    Boolean(profile.institution?.trim()),
    Boolean(profile.bio && profile.bio.trim().length >= 20),
    Boolean(profile.technicalSkills && profile.technicalSkills.length >= 2),
    Boolean(profile.nonTechnicalSkills && profile.nonTechnicalSkills.length >= 1),
    Boolean(profile.preferredCategories && profile.preferredCategories.length >= 1),
    Boolean(profile.preferredRoles && profile.preferredRoles.length >= 1),
    Boolean(profile.availableHoursPerWeek && profile.availableHoursPerWeek > 0),
    Boolean(profile.careerGoalTitle?.trim()),
    Boolean(profile.githubUrl?.trim() || profile.linkedinUrl?.trim()),
  ];
  const score = checks.filter(Boolean).length;
  return Math.round((score / checks.length) * 100);
}

/**
 * Strips private contact info (email, phone) and respects student visibility settings.
 * Never exposes private fields to other students or AI prompts.
 */
export function sanitizeStudentProfile<
  T extends {
    studentId: string;
    displayName: string;
    handle: string;
    avatarColor: string;
    education: string;
    institution: string;
    courseBranch: string;
    academicYear: string;
    city: string;
    bio: string;
    privateEmail?: string;
    privatePhone?: string;
    technicalSkills: TechnicalSkill[];
    nonTechnicalSkills: NonTechnicalSkill[];
    experienceLevel: "Beginner" | "Intermediate" | "Advanced";
    preferredTeamSize: string;
    preferredCategories: string[];
    availableHoursPerWeek: number;
    preferredWorkingDays: string[];
    collaborationMode: "Remote" | "Offline" | "Hybrid";
    communicationLanguage: string;
    leadershipPreference: "Lead" | "Co-Lead" | "Contributor" | "Flexible";
    preferredRoles: string[];
    careerGoalTitle: string;
    learningObjectives: string[];
    githubUrl: string;
    linkedinUrl: string;
    completedProjectsCount: number;
    hackathonsCount: number;
    achievements: string[];
    certificates: string[];
    seekingTeam: boolean;
    visibilitySettings: VisibilitySettings;
    isDemo: boolean;
  },
>(profile: T, viewerStudentId?: string): PublicCollaborationProfile {
  const isOwner = viewerStudentId === profile.studentId;
  const vis = profile.visibilitySettings ?? {
    showCity: true,
    showInstitution: true,
    showPortfolioLinks: true,
    showAvailability: true,
    discoverable: true,
  };

  return {
    studentId: profile.studentId,
    displayName: profile.displayName,
    handle: profile.handle,
    avatarColor: profile.avatarColor,
    education: profile.education,
    institution: isOwner || vis.showInstitution ? profile.institution : "Hidden by student",
    courseBranch: profile.courseBranch,
    academicYear: profile.academicYear,
    city: isOwner || vis.showCity ? profile.city : "",
    bio: profile.bio,
    technicalSkills: profile.technicalSkills,
    nonTechnicalSkills: profile.nonTechnicalSkills,
    experienceLevel: profile.experienceLevel,
    preferredTeamSize: profile.preferredTeamSize,
    preferredCategories: profile.preferredCategories,
    availableHoursPerWeek:
      isOwner || vis.showAvailability ? profile.availableHoursPerWeek : 0,
    preferredWorkingDays:
      isOwner || vis.showAvailability ? profile.preferredWorkingDays : [],
    collaborationMode: profile.collaborationMode,
    communicationLanguage: profile.communicationLanguage,
    leadershipPreference: profile.leadershipPreference,
    preferredRoles: profile.preferredRoles,
    careerGoalTitle: profile.careerGoalTitle,
    learningObjectives: profile.learningObjectives,
    githubUrl: isOwner || vis.showPortfolioLinks ? profile.githubUrl : "",
    linkedinUrl: isOwner || vis.showPortfolioLinks ? profile.linkedinUrl : "",
    completedProjectsCount: profile.completedProjectsCount,
    hackathonsCount: profile.hackathonsCount,
    achievements: profile.achievements,
    certificates: profile.certificates,
    seekingTeam: profile.seekingTeam,
    visibilitySettings: vis,
    isDemo: profile.isDemo,
    profileCompletionPct: computeProfileCompletion(profile),
  };
}

// ============================================================================
// RBAC PERMISSION HELPERS (Enforced Server-Side)
// ============================================================================

export function canManageTeam(role?: string | null): boolean {
  return role === "Team Owner" || role === "Team Leader" || role === "Project Manager";
}

export function canRemoveOrTransfer(role?: string | null): boolean {
  return role === "Team Owner" || role === "Team Leader";
}

export function canTransferOwnership(role?: string | null): boolean {
  return role === "Team Owner";
}

// ============================================================================
// EXPLAINABLE WEIGHTED TEAM MATCHING ENGINE (Module 4)
// Configurable heuristic weights (not scientifically validated measures):
//   - Required skill compatibility: 30%
//   - Complementary role fit:       20%
//   - Project interest alignment:   15%
//   - Availability compatibility:   15%
//   - Experience suitability:       10%
//   - Learning goal alignment:      10%
// ============================================================================

export interface MatchingWeights {
  requiredSkill: number;
  complementaryRole: number;
  interestAlignment: number;
  availability: number;
  experience: number;
  learningGoal: number;
}

export const DEFAULT_MATCHING_WEIGHTS: MatchingWeights = {
  requiredSkill: 0.3,
  complementaryRole: 0.2,
  interestAlignment: 0.15,
  availability: 0.15,
  experience: 0.1,
  learningGoal: 0.1,
};

export interface MatchExplanation {
  compatibilityScore: number;
  breakdown: {
    requiredSkillPct: number;
    complementaryRolePct: number;
    interestAlignmentPct: number;
    availabilityPct: number;
    experiencePct: number;
    learningGoalPct: number;
  };
  matchType: "complementary_fit" | "direct_skill_match" | "learning_stretch" | "availability_aligned";
  matchingSkills: string[];
  complementarySkills: string[];
  potentialResponsibilities: string[];
  availabilitySummary: string;
  reason: string;
  limitations: string[];
  heuristicNotice: string;
}

function norm(s: string): string {
  return s.toLowerCase().trim();
}

function skillMatches(a: string, b: string): boolean {
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return false;
  return na === nb || na.includes(nb) || nb.includes(na);
}

const EXP_RANK: Record<"Beginner" | "Intermediate" | "Advanced", number> = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
};

/**
 * Computes an explainable compatibility score between a candidate student and either
 * a target project/team requirement OR a peer student looking for a complementary teammate.
 * Never uses protected personal attributes; actively rewards complementary capability gaps.
 */
export function computeTeammateMatch(params: {
  candidate: PublicCollaborationProfile;
  requiredSkills: string[];
  existingTeamSkills: string[];
  existingTeamRoles: string[];
  projectCategories: string[];
  targetHoursPerWeek: number;
  targetMode: "Remote" | "Offline" | "Hybrid";
  targetExperience?: "Beginner" | "Intermediate" | "Advanced";
  weights?: MatchingWeights;
}): MatchExplanation {
  const w = params.weights ?? DEFAULT_MATCHING_WEIGHTS;
  const candSkills = params.candidate.technicalSkills.map(s => s.name);

  // 1. Direct required skill match (30%)
  const matchingSkills: string[] = [];
  for (const req of params.requiredSkills) {
    if (candSkills.some(cs => skillMatches(cs, req))) {
      matchingSkills.push(req);
    }
  }
  const requiredSkillPct =
    params.requiredSkills.length > 0
      ? Math.round((matchingSkills.length / params.requiredSkills.length) * 100)
      : 65;

  // 2. Complementary skill & role fit (20%) — rewards skills/roles the existing team lacks!
  const missingTeamSkills = params.requiredSkills.filter(
    req => !params.existingTeamSkills.some(es => skillMatches(es, req))
  );
  const complementarySkills = candSkills.filter(
    cs => !params.existingTeamSkills.some(es => skillMatches(es, cs))
  );
  const fillsMissingSkills = missingTeamSkills.filter(ms =>
    candSkills.some(cs => skillMatches(cs, ms))
  );
  const complementaryRoles = params.candidate.preferredRoles.filter(
    r => !params.existingTeamRoles.some(er => skillMatches(er, r))
  );

  // Avoid recommending clones who only duplicate existing skills
  const overlapRatio =
    candSkills.length > 0
      ? (candSkills.length - complementarySkills.length) / candSkills.length
      : 0;

  let complementaryRolePct = 40;
  if (fillsMissingSkills.length > 0) {
    complementaryRolePct += Math.min(40, fillsMissingSkills.length * 22);
  } else if (complementarySkills.length > 0) {
    complementaryRolePct += Math.min(32, complementarySkills.length * 10);
  }
  if (complementaryRoles.length > 0) {
    complementaryRolePct += 20;
  }
  if (overlapRatio > 0.85 && params.existingTeamSkills.length > 0) {
    complementaryRolePct = Math.max(20, complementaryRolePct - 25);
  }
  complementaryRolePct = Math.min(100, Math.max(15, Math.round(complementaryRolePct)));

  // 3. Project interest alignment (15%)
  const sharedCategories = params.candidate.preferredCategories.filter(cat =>
    params.projectCategories.some(pc => skillMatches(pc, cat))
  );
  const interestAlignmentPct =
    params.projectCategories.length > 0
      ? Math.min(100, Math.round((sharedCategories.length / Math.max(1, Math.min(2, params.projectCategories.length))) * 100))
      : 60;
  const finalInterestPct = sharedCategories.length > 0 ? Math.max(60, interestAlignmentPct) : 35;

  // 4. Availability compatibility (15%)
  const candHours = params.candidate.availableHoursPerWeek || 8;
  const hourDiff = Math.abs(candHours - params.targetHoursPerWeek);
  let availabilityPct = Math.max(30, 100 - hourDiff * 6);
  const modeCompatible =
    params.targetMode === "Hybrid" ||
    params.candidate.collaborationMode === "Hybrid" ||
    params.targetMode === params.candidate.collaborationMode;
  if (!modeCompatible) availabilityPct = Math.max(25, availabilityPct - 25);
  availabilityPct = Math.round(Math.min(100, availabilityPct));

  // 5. Experience suitability (10%)
  const targetExp = params.targetExperience ?? "Intermediate";
  const expDiff = Math.abs(EXP_RANK[params.candidate.experienceLevel] - EXP_RANK[targetExp]);
  const experiencePct = expDiff === 0 ? 95 : expDiff === 1 ? 75 : 50;

  // 6. Learning goal alignment (10%)
  const learningOverlap = params.candidate.learningObjectives.filter(
    obj =>
      params.requiredSkills.some(rs => skillMatches(rs, obj)) ||
      params.projectCategories.some(pc => skillMatches(pc, obj))
  );
  const careerAlign =
    params.projectCategories.some(pc => skillMatches(pc, params.candidate.careerGoalTitle)) ||
    params.requiredSkills.some(rs => skillMatches(rs, params.candidate.careerGoalTitle));
  const learningGoalPct = Math.min(
    100,
    45 + learningOverlap.length * 25 + (careerAlign ? 25 : 0)
  );

  const compatibilityScore = Math.min(
    98,
    Math.max(
      20,
      Math.round(
        requiredSkillPct * w.requiredSkill +
          complementaryRolePct * w.complementaryRole +
          finalInterestPct * w.interestAlignment +
          availabilityPct * w.availability +
          experiencePct * w.experience +
          learningGoalPct * w.learningGoal
      )
    )
  );

  let matchType: MatchExplanation["matchType"] = "complementary_fit";
  if (complementaryRolePct >= 75 && complementarySkills.length > 0) {
    matchType = "complementary_fit";
  } else if (requiredSkillPct >= 70) {
    matchType = "direct_skill_match";
  } else if (learningGoalPct >= 75) {
    matchType = "learning_stretch";
  } else {
    matchType = "availability_aligned";
  }

  const potentialResponsibilities = (
    complementaryRoles.length > 0 ? complementaryRoles : params.candidate.preferredRoles
  ).slice(0, 3);

  const limitations: string[] = [];
  if (matchingSkills.length === 0 && params.requiredSkills.length > 0) {
    limitations.push("Self-reported skills do not directly list every required stack item.");
  }
  if (!modeCompatible) {
    limitations.push(
      `Prefers ${params.candidate.collaborationMode} collaboration vs target ${params.targetMode}.`
    );
  }
  if (candHours < params.targetHoursPerWeek - 3) {
    limitations.push(
      `Available ${candHours} hrs/wk, slightly below target ${params.targetHoursPerWeek} hrs/wk.`
    );
  }
  if (overlapRatio > 0.8 && params.existingTeamSkills.length > 0) {
    limitations.push("High skill overlap with existing team; less cross-functional diversity.");
  }
  if (limitations.length === 0) {
    limitations.push("Skill levels are self-reported until validated through completed project deliverables.");
  }

  const reasonParts: string[] = [];
  if (fillsMissingSkills.length > 0) {
    reasonParts.push(
      `Fills key team capability gaps in ${fillsMissingSkills.slice(0, 3).join(", ")}.`
    );
  } else if (complementarySkills.length > 0) {
    reasonParts.push(
      `Brings complementary skills (${complementarySkills.slice(0, 3).join(", ")}) alongside ${potentialResponsibilities[0] || "Contributor"} focus.`
    );
  }
  if (matchingSkills.length > 0) {
    reasonParts.push(`Matches required skills: ${matchingSkills.slice(0, 3).join(", ")}.`);
  }
  if (sharedCategories.length > 0) {
    reasonParts.push(`Shared interest in ${sharedCategories.slice(0, 2).join(" & ")}.`);
  }
  if (reasonParts.length === 0) {
    reasonParts.push(
      `Aligned availability (${candHours} hrs/wk, ${params.candidate.collaborationMode}) and active learning goals.`
    );
  }

  return {
    compatibilityScore,
    breakdown: {
      requiredSkillPct,
      complementaryRolePct,
      interestAlignmentPct: finalInterestPct,
      availabilityPct,
      experiencePct,
      learningGoalPct,
    },
    matchType,
    matchingSkills: matchingSkills.slice(0, 5),
    complementarySkills: complementarySkills.slice(0, 5),
    potentialResponsibilities,
    availabilitySummary: `${candHours} hrs/wk · ${params.candidate.collaborationMode}`,
    reason: reasonParts.join(" "),
    limitations,
    heuristicNotice:
      "Score uses configurable heuristic weights (30% skills, 20% complementary role, 15% interests, 15% availability, 10% experience, 10% learning goals). Final selection is always yours.",
  };
}
