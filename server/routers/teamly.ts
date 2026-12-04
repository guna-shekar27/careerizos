import crypto from "crypto";
import { TRPCError } from "@trpc/server";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import {
  collaborationProfiles,
  hackathonTeams,
  peerFeedback,
  projectAchievements,
  projectMilestones,
  projectTasks,
  savedStudents,
  studyChallenges,
  studyGroupMembers,
  studyGroups,
  studyResources,
  taskComments,
  teamActivityLogs,
  teamAiConversations,
  teamAiReports,
  teamAnnouncements,
  teamInvitations,
  teamJoinRequests,
  teamMembers,
  teamMessages,
  teamNotifications,
  teamProjects,
  teams,
} from "../../drizzle/schema";
import { AISettingsSchema } from "../../shared/careeros";
import {
  NonTechnicalSkillSchema,
  PROJECT_STATUSES,
  TASK_STATUSES,
  TEAM_ROLES,
  TechnicalSkillSchema,
  VisibilitySettingsSchema,
  canManageTeam,
  canRemoveOrTransfer,
  canTransferOwnership,
  computeTeammateMatch,
  sanitizeStudentProfile,
  type PublicCollaborationProfile,
} from "../../shared/teamly";
import { publicProcedure, router } from "../_core/trpc";
import {
  analyzeTeammateCompatibility,
  generateStudyGroupPlan,
  generateTeamProjectPlan,
  generateWeeklyTeamReport,
  runTaskAssistant,
  runTeamAIAgent,
} from "../ai/teamlyAi";
import { getDb } from "../db";
import { ensureTeamlySeeded } from "../teamly/seed";

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(6).toString("hex")}`;
}

async function requireDb() {
  await ensureTeamlySeeded();
  const db = await getDb();
  if (!db) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Database connection unavailable",
    });
  }
  return db;
}

async function getMemberRecord(db: Awaited<ReturnType<typeof requireDb>>, teamId: string, studentId: string) {
  const rows = await db
    .select()
    .from(teamMembers)
    .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.studentId, studentId)))
    .limit(1);
  return rows[0] ?? null;
}

async function requireTeamMembership(
  db: Awaited<ReturnType<typeof requireDb>>,
  teamId: string,
  studentId: string
) {
  const member = await getMemberRecord(db, teamId, studentId);
  if (!member) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "You must be a member of this team to perform this action.",
    });
  }
  return member;
}

async function logActivity(
  db: Awaited<ReturnType<typeof requireDb>>,
  params: {
    teamId: string;
    projectId?: string | null;
    actorStudentId: string;
    actionType: string;
    summary: string;
  }
) {
  await db.insert(teamActivityLogs).values({
    id: makeId("act"),
    teamId: params.teamId,
    projectId: params.projectId ?? null,
    actorStudentId: params.actorStudentId,
    actionType: params.actionType,
    summary: params.summary,
  });
}

async function pushNotification(
  db: Awaited<ReturnType<typeof requireDb>>,
  params: {
    recipientStudentId: string;
    teamId?: string | null;
    type:
      | "invitation"
      | "join_approved"
      | "task_assigned"
      | "task_comment"
      | "milestone"
      | "announcement"
      | "project_status"
      | "career_sync";
    title: string;
    message: string;
    linkRoute?: string;
  }
) {
  await db.insert(teamNotifications).values({
    id: makeId("tn"),
    recipientStudentId: params.recipientStudentId,
    teamId: params.teamId ?? null,
    type: params.type,
    title: params.title,
    message: params.message,
    linkRoute: params.linkRoute ?? "/teamly",
    isRead: false,
  });
}

async function syncTeamRecruitmentStatus(
  db: Awaited<ReturnType<typeof requireDb>>,
  teamId: string
) {
  const [team] = await db.select().from(teams).where(eq(teams.id, teamId)).limit(1);
  if (!team || team.recruitmentStatus === "closed") return;
  const members = await db.select().from(teamMembers).where(eq(teamMembers.teamId, teamId));
  const nextStatus = members.length >= team.preferredSize ? "full" : "recruiting";
  if (nextStatus !== team.recruitmentStatus) {
    await db
      .update(teams)
      .set({ recruitmentStatus: nextStatus })
      .where(eq(teams.id, teamId));
  }
}

export const teamlyRouter = router({
  // ============================================================================
  // 1. OVERVIEW & COLLABORATION PROFILES (Modules 1 & 2)
  // ============================================================================
  ensureProfile: publicProcedure
    .input(
      z.object({
        studentId: z.string().min(1),
        displayName: z.string().min(1),
        handle: z.string().min(1),
        avatarColor: z.string().default("#0891B2"),
        education: z.string().default("Undergraduate Student"),
        institution: z.string().default("University"),
        bio: z.string().default(""),
        careerGoalTitle: z.string().default(""),
        skills: z
          .array(
            z.object({
              name: z.string(),
              level: z.enum(["Beginner", "Intermediate", "Advanced"]),
            })
          )
          .default([]),
        interests: z.array(z.string()).default([]),
        githubUrl: z.string().default(""),
        linkedinUrl: z.string().default(""),
        completedProjectsCount: z.number().int().min(0).default(0),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const existing = await db
        .select()
        .from(collaborationProfiles)
        .where(eq(collaborationProfiles.studentId, input.studentId))
        .limit(1);

      if (existing.length > 0) {
        return sanitizeStudentProfile(existing[0], input.studentId);
      }

      const newProfile: typeof collaborationProfiles.$inferInsert = {
        studentId: input.studentId,
        displayName: input.displayName,
        handle: input.handle.startsWith("@") ? input.handle : `@${input.handle}`,
        avatarColor: input.avatarColor || "#0891B2",
        education: input.education || "Undergraduate Student",
        institution: input.institution || "University",
        courseBranch: "Computer Science",
        academicYear: "Student",
        city: "",
        bio:
          input.bio ||
          `Collaborating on projects aligned with ${input.careerGoalTitle || "career growth"} via CareerizOS & Teamly.`,
        privateEmail: "",
        privatePhone: "",
        technicalSkills:
          input.skills.length > 0
            ? input.skills.map(s => ({
                name: s.name,
                category: "dev_tool" as const,
                level: s.level,
                selfReported: true,
              }))
            : [{ name: "Problem Solving", category: "dev_tool" as const, level: "Intermediate" as const, selfReported: true }],
        nonTechnicalSkills: [
          { name: "Communication", level: "Intermediate" },
          { name: "Problem-solving", level: "Intermediate" },
        ],
        experienceLevel: "Intermediate",
        preferredTeamSize: "3-5",
        preferredCategories: input.interests.length > 0 ? input.interests.slice(0, 4) : ["Web Development", "AI/ML"],
        availableHoursPerWeek: 10,
        preferredWorkingDays: ["Mon", "Wed", "Sat"],
        collaborationMode: "Remote",
        communicationLanguage: "English",
        leadershipPreference: "Flexible",
        preferredRoles: ["Developer", "Contributor"],
        careerGoalTitle: input.careerGoalTitle || "",
        learningObjectives: input.interests.slice(0, 3),
        githubUrl: input.githubUrl || "",
        linkedinUrl: input.linkedinUrl || "",
        completedProjectsCount: input.completedProjectsCount,
        hackathonsCount: 0,
        achievements: [],
        certificates: [],
        seekingTeam: true,
        visibilitySettings: {
          showCity: true,
          showInstitution: true,
          showPortfolioLinks: true,
          showAvailability: true,
          discoverable: true,
        },
        isDemo: false,
      };

      await db.insert(collaborationProfiles).values(newProfile);
      const [created] = await db
        .select()
        .from(collaborationProfiles)
        .where(eq(collaborationProfiles.studentId, input.studentId))
        .limit(1);

      return sanitizeStudentProfile(created, input.studentId);
    }),

  getProfile: publicProcedure
    .input(z.object({ studentId: z.string().min(1), viewerStudentId: z.string().optional() }))
    .query(async ({ input }) => {
      const db = await requireDb();
      const [row] = await db
        .select()
        .from(collaborationProfiles)
        .where(eq(collaborationProfiles.studentId, input.studentId))
        .limit(1);
      if (!row) return null;
      return sanitizeStudentProfile(row, input.viewerStudentId);
    }),

  updateProfile: publicProcedure
    .input(
      z.object({
        studentId: z.string().min(1),
        displayName: z.string().min(1).optional(),
        education: z.string().optional(),
        institution: z.string().optional(),
        courseBranch: z.string().optional(),
        academicYear: z.string().optional(),
        city: z.string().optional(),
        bio: z.string().optional(),
        technicalSkills: z.array(TechnicalSkillSchema).optional(),
        nonTechnicalSkills: z.array(NonTechnicalSkillSchema).optional(),
        experienceLevel: z.enum(["Beginner", "Intermediate", "Advanced"]).optional(),
        preferredTeamSize: z.string().optional(),
        preferredCategories: z.array(z.string()).optional(),
        availableHoursPerWeek: z.number().int().min(1).max(60).optional(),
        preferredWorkingDays: z.array(z.string()).optional(),
        collaborationMode: z.enum(["Remote", "Offline", "Hybrid"]).optional(),
        communicationLanguage: z.string().optional(),
        leadershipPreference: z.enum(["Lead", "Co-Lead", "Contributor", "Flexible"]).optional(),
        preferredRoles: z.array(z.string()).optional(),
        careerGoalTitle: z.string().optional(),
        learningObjectives: z.array(z.string()).optional(),
        githubUrl: z.string().optional(),
        linkedinUrl: z.string().optional(),
        achievements: z.array(z.string()).optional(),
        certificates: z.array(z.string()).optional(),
        seekingTeam: z.boolean().optional(),
        visibilitySettings: VisibilitySettingsSchema.optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const { studentId, ...patch } = input;
      const existing = await db
        .select()
        .from(collaborationProfiles)
        .where(eq(collaborationProfiles.studentId, studentId))
        .limit(1);

      if (existing.length === 0) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Collaboration profile not found" });
      }

      await db
        .update(collaborationProfiles)
        .set({
          ...patch,
          technicalSkills: patch.technicalSkills?.map(s => ({ ...s, selfReported: true })),
        })
        .where(eq(collaborationProfiles.studentId, studentId));

      const [updated] = await db
        .select()
        .from(collaborationProfiles)
        .where(eq(collaborationProfiles.studentId, studentId))
        .limit(1);
      return sanitizeStudentProfile(updated, studentId);
    }),

  getOverview: publicProcedure
    .input(z.object({ studentId: z.string().min(1) }))
    .query(async ({ input }) => {
      const db = await requireDb();

      const [
        allProfiles,
        allTeams,
        allMembers,
        allProjects,
        allTasks,
        pendingInvites,
        notifs,
        activities,
        pendingAchievements,
      ] = await Promise.all([
        db.select().from(collaborationProfiles),
        db.select().from(teams),
        db.select().from(teamMembers),
        db.select().from(teamProjects),
        db.select().from(projectTasks),
        db
          .select()
          .from(teamInvitations)
          .where(
            and(
              eq(teamInvitations.inviteeStudentId, input.studentId),
              eq(teamInvitations.status, "pending")
            )
          ),
        db
          .select()
          .from(teamNotifications)
          .where(eq(teamNotifications.recipientStudentId, input.studentId))
          .orderBy(desc(teamNotifications.createdAt))
          .limit(20),
        db
          .select()
          .from(teamActivityLogs)
          .orderBy(desc(teamActivityLogs.createdAt))
          .limit(25),
        db
          .select()
          .from(projectAchievements)
          .where(
            and(
              eq(projectAchievements.studentId, input.studentId),
              eq(projectAchievements.approvalStatus, "pending_review")
            )
          ),
      ]);

      const profileMap = new Map<string, PublicCollaborationProfile>();
      for (const p of allProfiles) {
        profileMap.set(p.studentId, sanitizeStudentProfile(p, input.studentId));
      }
      const viewerProfile = profileMap.get(input.studentId) ?? null;

      const myMemberships = allMembers.filter(m => m.studentId === input.studentId);
      const myTeamIds = new Set(myMemberships.map(m => m.teamId));
      const myTeams = allTeams
        .filter(t => myTeamIds.has(t.id))
        .map(t => {
          const members = allMembers
            .filter(m => m.teamId === t.id)
            .map(m => ({
              ...m,
              profile: profileMap.get(m.studentId) ?? null,
            }));
          const projects = allProjects.filter(p => p.teamId === t.id);
          const teamTasks = allTasks.filter(tk => tk.teamId === t.id);
          return {
            ...t,
            memberCount: members.length,
            members,
            projects,
            openTaskCount: teamTasks.filter(tk => tk.status !== "completed").length,
            completedTaskCount: teamTasks.filter(tk => tk.status === "completed").length,
          };
        });

      const myProjects = allProjects.filter(p => myTeamIds.has(p.teamId));
      const myAssignedTasks = allTasks.filter(t => t.assigneeStudentId === input.studentId);
      const myTeamTasks = allTasks.filter(t => myTeamIds.has(t.teamId));

      const now = Date.now();
      const inSevenDays = now + 7 * 24 * 60 * 60 * 1000;
      const upcomingDeadlines = myTeamTasks
        .filter(t => {
          if (t.status === "completed") return false;
          const ts = new Date(t.dueDateIso).getTime();
          return !Number.isNaN(ts) && ts <= inSevenDays;
        })
        .sort((a, b) => new Date(a.dueDateIso).getTime() - new Date(b.dueDateIso).getTime())
        .slice(0, 6)
        .map(t => ({
          ...t,
          assigneeName: t.assigneeStudentId
            ? profileMap.get(t.assigneeStudentId)?.displayName ?? "Team Member"
            : "Unassigned",
        }));

      // Recommended teammates via explainable heuristic engine
      const viewerSkills = viewerProfile?.technicalSkills.map(s => s.name) ?? [];
      const viewerRoles = viewerProfile?.preferredRoles ?? [];
      const recommendedTeammates = allProfiles
        .filter(p => p.studentId !== input.studentId && p.visibilitySettings?.discoverable !== false)
        .map(p => {
          const sanitized = sanitizeStudentProfile(p, input.studentId);
          const match = computeTeammateMatch({
            candidate: sanitized,
            requiredSkills:
              myTeams[0]?.requiredSkills ??
              ["React", "TypeScript", "Python", "Node.js", "Figma"],
            existingTeamSkills: viewerSkills,
            existingTeamRoles: viewerRoles,
            projectCategories: viewerProfile?.preferredCategories ?? ["AI/ML", "Healthcare"],
            targetHoursPerWeek: viewerProfile?.availableHoursPerWeek ?? 10,
            targetMode: viewerProfile?.collaborationMode ?? "Remote",
            targetExperience: viewerProfile?.experienceLevel ?? "Intermediate",
          });
          return { profile: sanitized, match };
        })
        .sort((a, b) => b.match.compatibilityScore - a.match.compatibilityScore)
        .slice(0, 4);

      // Recommended recruiting teams the student is not yet in
      const recommendedTeams = allTeams
        .filter(t => !myTeamIds.has(t.id) && t.recruitmentStatus === "recruiting")
        .map(t => {
          const teamMembersList = allMembers.filter(m => m.teamId === t.id);
          const existingSkills = teamMembersList.flatMap(
            m => profileMap.get(m.studentId)?.technicalSkills.map(s => s.name) ?? []
          );
          const existingRoles = teamMembersList.map(m => m.specialtyTitle);
          const match = viewerProfile
            ? computeTeammateMatch({
                candidate: viewerProfile,
                requiredSkills: t.requiredSkills,
                existingTeamSkills: existingSkills,
                existingTeamRoles: existingRoles,
                projectCategories: [t.category],
                targetHoursPerWeek: 10,
                targetMode: t.collaborationMode,
              })
            : null;
          return {
            ...t,
            memberCount: teamMembersList.length,
            match,
          };
        })
        .sort((a, b) => (b.match?.compatibilityScore ?? 0) - (a.match?.compatibilityScore ?? 0))
        .slice(0, 4);

      const recentActivity = activities
        .filter(a => myTeamIds.size === 0 || myTeamIds.has(a.teamId))
        .slice(0, 8)
        .map(a => ({
          ...a,
          actorName: profileMap.get(a.actorStudentId)?.displayName ?? "Team Member",
          teamName: allTeams.find(t => t.id === a.teamId)?.name ?? "Team",
        }));

      // Contextual AI action recommendation (grounded strictly in real state)
      let contextualRecommendation: {
        title: string;
        detail: string;
        actionLabel: string;
        actionRoute: string;
      };
      if (pendingAchievements.length > 0) {
        contextualRecommendation = {
          title: `Sync ${pendingAchievements[0].projectName} to CareerizOS`,
          detail: `You have ${pendingAchievements.length} collaborative project achievement(s) ready for review and optional CareerizOS portfolio sync.`,
          actionLabel: "Review & Sync",
          actionRoute: "/teamly/contributions",
        };
      } else if (pendingInvites.length > 0) {
        const invTeam = allTeams.find(t => t.id === pendingInvites[0].teamId);
        contextualRecommendation = {
          title: `Respond to team invitation from ${invTeam?.name ?? "a peer team"}`,
          detail: `You were invited as ${pendingInvites[0].proposedRole}. Review the team objective and accept or decline.`,
          actionLabel: "View Invitations",
          actionRoute: "/teamly/teams",
        };
      } else if (myTeams.length === 0) {
        contextualRecommendation = {
          title: "Join a recruiting team or assemble your first project squad",
          detail:
            "Explore complementary teammates whose skills fill your gaps, or apply to a recruiting team aligned with your career goal.",
          actionLabel: "Discover People",
          actionRoute: "/teamly/discover",
        };
      } else if (upcomingDeadlines.length > 0) {
        contextualRecommendation = {
          title: `Prioritize "${upcomingDeadlines[0].title}"`,
          detail: `Due soon on your active team Kanban board. Open the Project Workspace or ask the Team AI Agent to break down blockers.`,
          actionLabel: "Open Workspace",
          actionRoute: `/teamly/workspace/${upcomingDeadlines[0].projectId}`,
        };
      } else {
        contextualRecommendation = {
          title: "Run a Weekly Team Intelligence Report",
          detail:
            "Use Team AI Agent to summarize completed tasks, balance team workloads, and plan next sprint milestones.",
          actionLabel: "Open Team AI Agent",
          actionRoute: "/teamly/agent",
        };
      }

      return {
        viewerProfile,
        stats: {
          activeTeams: myTeams.length,
          activeProjects: myProjects.filter(p => p.status !== "Completed").length,
          pendingInvitations: pendingInvites.length,
          openTasks: myAssignedTasks.filter(t => t.status !== "completed").length,
          completedTasks: myAssignedTasks.filter(t => t.status === "completed").length,
          upcomingDeadlinesCount: upcomingDeadlines.length,
          unreadNotifications: notifs.filter(n => !n.isRead).length,
          pendingCareerSyncCount: pendingAchievements.length,
        },
        myTeams,
        myProjects,
        upcomingDeadlines,
        recommendedTeammates,
        recommendedTeams,
        recentActivity,
        notifications: notifs,
        pendingInvitations: pendingInvites.map(inv => ({
          ...inv,
          teamName: allTeams.find(t => t.id === inv.teamId)?.name ?? "Team",
          inviterName: profileMap.get(inv.inviterStudentId)?.displayName ?? "Student",
        })),
        contextualRecommendation,
      };
    }),

  // ============================================================================
  // 2. TEAMMATE DISCOVERY & AI MATCHING (Modules 3 & 4)
  // ============================================================================
  discoverPeople: publicProcedure
    .input(
      z.object({
        viewerStudentId: z.string().min(1),
        search: z.string().optional(),
        skill: z.string().optional(),
        role: z.string().optional(),
        category: z.string().optional(),
        experienceLevel: z.enum(["All", "Beginner", "Intermediate", "Advanced"]).default("All"),
        collaborationMode: z.enum(["All", "Remote", "Offline", "Hybrid"]).default("All"),
        seekingOnly: z.boolean().default(false),
        minHours: z.number().int().min(0).default(0),
        targetTeamId: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      const db = await requireDb();
      const [allProfiles, savedRows, allTeams, allMembers] = await Promise.all([
        db.select().from(collaborationProfiles),
        db
          .select()
          .from(savedStudents)
          .where(eq(savedStudents.ownerStudentId, input.viewerStudentId)),
        db.select().from(teams),
        db.select().from(teamMembers),
      ]);

      const savedSet = new Set(savedRows.map(s => s.targetStudentId));
      const viewerRow = allProfiles.find(p => p.studentId === input.viewerStudentId);
      const viewerProfile = viewerRow
        ? sanitizeStudentProfile(viewerRow, input.viewerStudentId)
        : null;

      let requiredSkills = viewerProfile?.learningObjectives.length
        ? viewerProfile.learningObjectives
        : ["React", "Node.js", "Python", "Figma", "Docker"];
      let existingTeamSkills = viewerProfile?.technicalSkills.map(s => s.name) ?? [];
      let existingTeamRoles = viewerProfile?.preferredRoles ?? [];
      let projectCategories = viewerProfile?.preferredCategories ?? ["AI/ML", "Healthcare"];
      let targetHours = viewerProfile?.availableHoursPerWeek ?? 10;
      let targetMode: "Remote" | "Offline" | "Hybrid" =
        viewerProfile?.collaborationMode ?? "Remote";

      if (input.targetTeamId) {
        const targetTeam = allTeams.find(t => t.id === input.targetTeamId);
        if (targetTeam) {
          requiredSkills = targetTeam.requiredSkills;
          projectCategories = [targetTeam.category];
          targetMode = targetTeam.collaborationMode;
          const tMembers = allMembers.filter(m => m.teamId === targetTeam.id);
          const profileLookup = new Map(allProfiles.map(p => [p.studentId, p]));
          existingTeamSkills = tMembers.flatMap(
            m => profileLookup.get(m.studentId)?.technicalSkills.map(s => s.name) ?? []
          );
          existingTeamRoles = tMembers.map(m => m.specialtyTitle);
        }
      }

      const q = (input.search ?? "").trim().toLowerCase();
      const skillFilter = (input.skill ?? "").trim().toLowerCase();
      const roleFilter = (input.role ?? "").trim().toLowerCase();
      const catFilter = (input.category ?? "").trim().toLowerCase();

      const results = allProfiles
        .filter(p => p.studentId !== input.viewerStudentId)
        .filter(p => p.visibilitySettings?.discoverable !== false)
        .map(p => sanitizeStudentProfile(p, input.viewerStudentId))
        .filter(p => {
          if (input.seekingOnly && !p.seekingTeam) return false;
          if (input.experienceLevel !== "All" && p.experienceLevel !== input.experienceLevel) {
            return false;
          }
          if (input.collaborationMode !== "All" && p.collaborationMode !== input.collaborationMode) {
            return false;
          }
          if (input.minHours > 0 && p.availableHoursPerWeek < input.minHours) return false;
          if (
            skillFilter &&
            !p.technicalSkills.some(s => s.name.toLowerCase().includes(skillFilter))
          ) {
            return false;
          }
          if (
            roleFilter &&
            !p.preferredRoles.some(r => r.toLowerCase().includes(roleFilter))
          ) {
            return false;
          }
          if (
            catFilter &&
            !p.preferredCategories.some(c => c.toLowerCase().includes(catFilter))
          ) {
            return false;
          }
          if (q) {
            const haystack = [
              p.displayName,
              p.handle,
              p.institution,
              p.bio,
              p.careerGoalTitle,
              ...p.technicalSkills.map(s => s.name),
              ...p.preferredRoles,
              ...p.preferredCategories,
            ]
              .join(" ")
              .toLowerCase();
            if (!haystack.includes(q)) return false;
          }
          return true;
        })
        .map(candidate => ({
          profile: candidate,
          isSaved: savedSet.has(candidate.studentId),
          match: computeTeammateMatch({
            candidate,
            requiredSkills,
            existingTeamSkills,
            existingTeamRoles,
            projectCategories,
            targetHoursPerWeek: targetHours,
            targetMode,
            targetExperience: viewerProfile?.experienceLevel ?? "Intermediate",
          }),
        }))
        .sort((a, b) => b.match.compatibilityScore - a.match.compatibilityScore);

      return results;
    }),

  toggleSaveStudent: publicProcedure
    .input(z.object({ ownerStudentId: z.string().min(1), targetStudentId: z.string().min(1) }))
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const existing = await db
        .select()
        .from(savedStudents)
        .where(
          and(
            eq(savedStudents.ownerStudentId, input.ownerStudentId),
            eq(savedStudents.targetStudentId, input.targetStudentId)
          )
        )
        .limit(1);

      if (existing.length > 0) {
        await db.delete(savedStudents).where(eq(savedStudents.id, existing[0].id));
        return { saved: false };
      }

      await db.insert(savedStudents).values({
        id: makeId("save"),
        ownerStudentId: input.ownerStudentId,
        targetStudentId: input.targetStudentId,
      });
      return { saved: true };
    }),

  askAICompatibility: publicProcedure
    .input(
      z.object({
        viewerStudentId: z.string().min(1),
        candidateStudentId: z.string().min(1),
        aiSettings: AISettingsSchema.partial().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const rows = await db
        .select()
        .from(collaborationProfiles)
        .where(
          inArray(collaborationProfiles.studentId, [
            input.viewerStudentId,
            input.candidateStudentId,
          ])
        );
      const viewerRow = rows.find(r => r.studentId === input.viewerStudentId);
      const candRow = rows.find(r => r.studentId === input.candidateStudentId);
      if (!viewerRow || !candRow) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Student profile not found" });
      }
      const viewer = sanitizeStudentProfile(viewerRow, input.viewerStudentId);
      const candidate = sanitizeStudentProfile(candRow, input.viewerStudentId);

      const match = computeTeammateMatch({
        candidate,
        requiredSkills: viewer.learningObjectives.length
          ? viewer.learningObjectives
          : ["React", "Node.js", "Python", "Figma"],
        existingTeamSkills: viewer.technicalSkills.map(s => s.name),
        existingTeamRoles: viewer.preferredRoles,
        projectCategories: viewer.preferredCategories,
        targetHoursPerWeek: viewer.availableHoursPerWeek,
        targetMode: viewer.collaborationMode,
        targetExperience: viewer.experienceLevel,
      });

      const aiRes = await analyzeTeammateCompatibility({
        viewer,
        candidate,
        heuristicScore: match.compatibilityScore,
        complementarySkills: match.complementarySkills,
        aiSettings: input.aiSettings,
      });

      return { match, analysis: aiRes.data, provider: aiRes.provider };
    }),

  // ============================================================================
  // 3. FIND A TEAM & TEAM MANAGEMENT (Module 5)
  // ============================================================================
  listTeams: publicProcedure
    .input(
      z.object({
        viewerStudentId: z.string().min(1),
        filter: z.enum(["all", "mine", "recruiting"]).default("all"),
        category: z.string().optional(),
        search: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      const db = await requireDb();
      const [allTeams, allMembers, allProfiles, allProjects, myRequests] = await Promise.all([
        db.select().from(teams).orderBy(desc(teams.createdAt)),
        db.select().from(teamMembers),
        db.select().from(collaborationProfiles),
        db.select().from(teamProjects),
        db
          .select()
          .from(teamJoinRequests)
          .where(eq(teamJoinRequests.applicantStudentId, input.viewerStudentId)),
      ]);

      const profileMap = new Map(
        allProfiles.map(p => [p.studentId, sanitizeStudentProfile(p, input.viewerStudentId)])
      );
      const viewerProfile = profileMap.get(input.viewerStudentId) ?? null;

      const q = (input.search ?? "").trim().toLowerCase();
      const cat = (input.category ?? "").trim().toLowerCase();

      return allTeams
        .map(t => {
          const members = allMembers
            .filter(m => m.teamId === t.id)
            .map(m => ({ ...m, profile: profileMap.get(m.studentId) ?? null }));
          const myMembership = members.find(m => m.studentId === input.viewerStudentId) ?? null;
          const pendingReq = myRequests.find(r => r.teamId === t.id && r.status === "pending");
          const projects = allProjects.filter(p => p.teamId === t.id);

          const existingSkills = members.flatMap(
            m => m.profile?.technicalSkills.map(s => s.name) ?? []
          );
          const existingRoles = members.map(m => m.specialtyTitle);
          const match = viewerProfile
            ? computeTeammateMatch({
                candidate: viewerProfile,
                requiredSkills: t.requiredSkills,
                existingTeamSkills: existingSkills,
                existingTeamRoles: existingRoles,
                projectCategories: [t.category],
                targetHoursPerWeek: 10,
                targetMode: t.collaborationMode,
              })
            : null;

          return {
            ...t,
            members,
            memberCount: members.length,
            myMembership,
            hasPendingRequest: Boolean(pendingReq),
            projects,
            match,
          };
        })
        .filter(t => {
          if (input.filter === "mine" && !t.myMembership) return false;
          if (input.filter === "recruiting" && t.recruitmentStatus !== "recruiting") return false;
          if (cat && cat !== "all" && !t.category.toLowerCase().includes(cat)) return false;
          if (q) {
            const hay = `${t.name} ${t.description} ${t.objective} ${t.category} ${t.requiredSkills.join(" ")} ${t.openPositions.join(" ")}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
    }),

  getTeamDetail: publicProcedure
    .input(z.object({ teamId: z.string().min(1), viewerStudentId: z.string().min(1) }))
    .query(async ({ input }) => {
      const db = await requireDb();
      const [team] = await db.select().from(teams).where(eq(teams.id, input.teamId)).limit(1);
      if (!team) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Team not found" });
      }

      const [members, allProfiles, projects, invites, joinReqs, activities, announcements] =
        await Promise.all([
          db.select().from(teamMembers).where(eq(teamMembers.teamId, input.teamId)),
          db.select().from(collaborationProfiles),
          db.select().from(teamProjects).where(eq(teamProjects.teamId, input.teamId)),
          db
            .select()
            .from(teamInvitations)
            .where(eq(teamInvitations.teamId, input.teamId))
            .orderBy(desc(teamInvitations.createdAt)),
          db
            .select()
            .from(teamJoinRequests)
            .where(eq(teamJoinRequests.teamId, input.teamId))
            .orderBy(desc(teamJoinRequests.createdAt)),
          db
            .select()
            .from(teamActivityLogs)
            .where(eq(teamActivityLogs.teamId, input.teamId))
            .orderBy(desc(teamActivityLogs.createdAt))
            .limit(30),
          db
            .select()
            .from(teamAnnouncements)
            .where(eq(teamAnnouncements.teamId, input.teamId))
            .orderBy(desc(teamAnnouncements.pinned), desc(teamAnnouncements.createdAt)),
        ]);

      const profileMap = new Map(
        allProfiles.map(p => [p.studentId, sanitizeStudentProfile(p, input.viewerStudentId)])
      );
      const myMembership = members.find(m => m.studentId === input.viewerStudentId) ?? null;
      const isMember = Boolean(myMembership);

      return {
        team,
        myMembership,
        members: members.map(m => ({ ...m, profile: profileMap.get(m.studentId) ?? null })),
        projects: isMember ? projects : projects.map(p => ({ ...p, aiPlan: null })),
        invitations: isMember
          ? invites.map(inv => ({
              ...inv,
              inviteeName: profileMap.get(inv.inviteeStudentId)?.displayName ?? inv.inviteeStudentId,
              inviterName: profileMap.get(inv.inviterStudentId)?.displayName ?? inv.inviterStudentId,
            }))
          : [],
        joinRequests: isMember
          ? joinReqs.map(jr => ({
              ...jr,
              applicantProfile: profileMap.get(jr.applicantStudentId) ?? null,
            }))
          : [],
        activities: isMember
          ? activities.map(a => ({
              ...a,
              actorName: profileMap.get(a.actorStudentId)?.displayName ?? "Team Member",
            }))
          : [],
        announcements: isMember
          ? announcements.map(a => ({
              ...a,
              authorName: profileMap.get(a.authorStudentId)?.displayName ?? "Team Lead",
            }))
          : [],
      };
    }),

  createTeam: publicProcedure
    .input(
      z.object({
        ownerStudentId: z.string().min(1),
        name: z.string().min(2).max(120),
        description: z.string().min(5),
        category: z.string().min(2),
        objective: z.string().min(5),
        requiredSkills: z.array(z.string()).default([]),
        preferredSize: z.number().int().min(2).max(12).default(4),
        openPositions: z.array(z.string()).default([]),
        collaborationMode: z.enum(["Remote", "Offline", "Hybrid"]).default("Remote"),
        availabilityRequirement: z.string().default("8-12 hrs/week"),
        ownerSpecialtyTitle: z.string().default("Team Lead & Builder"),
        avatarColor: z.string().default("#0891B2"),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const teamId = makeId("team");
      await db.insert(teams).values({
        id: teamId,
        name: input.name.trim(),
        description: input.description.trim(),
        avatarColor: input.avatarColor,
        category: input.category.trim(),
        objective: input.objective.trim(),
        requiredSkills: input.requiredSkills,
        preferredSize: input.preferredSize,
        openPositions: input.openPositions,
        collaborationMode: input.collaborationMode,
        availabilityRequirement: input.availabilityRequirement,
        recruitmentStatus: "recruiting",
        ownerStudentId: input.ownerStudentId,
        isHackathonTeam: false,
        isDemo: false,
      });

      await db.insert(teamMembers).values({
        id: makeId("tm"),
        teamId,
        studentId: input.ownerStudentId,
        role: "Team Owner",
        specialtyTitle: input.ownerSpecialtyTitle,
        customResponsibilities: ["Define project vision and coordinate milestones"],
      });

      await logActivity(db, {
        teamId,
        actorStudentId: input.ownerStudentId,
        actionType: "team_created",
        summary: `Created team "${input.name.trim()}" (${input.category})`,
      });

      const [created] = await db.select().from(teams).where(eq(teams.id, teamId)).limit(1);
      return created;
    }),

  updateTeamSettings: publicProcedure
    .input(
      z.object({
        teamId: z.string().min(1),
        actorStudentId: z.string().min(1),
        name: z.string().min(2).max(120).optional(),
        description: z.string().optional(),
        objective: z.string().optional(),
        requiredSkills: z.array(z.string()).optional(),
        openPositions: z.array(z.string()).optional(),
        preferredSize: z.number().int().min(2).max(12).optional(),
        collaborationMode: z.enum(["Remote", "Offline", "Hybrid"]).optional(),
        availabilityRequirement: z.string().optional(),
        recruitmentStatus: z.enum(["recruiting", "full", "closed"]).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const actor = await requireTeamMembership(db, input.teamId, input.actorStudentId);
      if (!canManageTeam(actor.role)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only Team Owner, Team Leader, or Project Manager can update team settings.",
        });
      }

      const { teamId, actorStudentId, ...patch } = input;
      const currentMembers = await db
        .select()
        .from(teamMembers)
        .where(eq(teamMembers.teamId, teamId));
      if (patch.preferredSize !== undefined && patch.preferredSize < currentMembers.length) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Team size (${patch.preferredSize}) cannot be smaller than current member count (${currentMembers.length}).`,
        });
      }
      const nextPatch = { ...patch };
      if (patch.preferredSize !== undefined && patch.recruitmentStatus === undefined) {
        nextPatch.recruitmentStatus =
          currentMembers.length >= patch.preferredSize ? "full" : "recruiting";
      }
      await db.update(teams).set(nextPatch).where(eq(teams.id, teamId));
      await logActivity(db, {
        teamId,
        actorStudentId,
        actionType: "team_updated",
        summary: "Updated team settings & recruitment parameters",
      });
      const [updated] = await db.select().from(teams).where(eq(teams.id, teamId)).limit(1);
      return updated;
    }),

  inviteToTeam: publicProcedure
    .input(
      z.object({
        teamId: z.string().min(1),
        inviterStudentId: z.string().min(1),
        inviteeStudentId: z.string().min(1),
        proposedRole: z.string().default("Developer"),
        message: z.string().min(2),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const inviter = await requireTeamMembership(db, input.teamId, input.inviterStudentId);
      if (!canManageTeam(inviter.role)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only Team Owner, Team Leader, or Project Manager can send invitations.",
        });
      }

      const [team] = await db.select().from(teams).where(eq(teams.id, input.teamId)).limit(1);
      if (!team) throw new TRPCError({ code: "NOT_FOUND", message: "Team not found" });

      const currentMembers = await db
        .select()
        .from(teamMembers)
        .where(eq(teamMembers.teamId, input.teamId));

      if (currentMembers.some(m => m.studentId === input.inviteeStudentId)) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "This student is already a member of the team.",
        });
      }
      if (currentMembers.length >= team.preferredSize) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Team is at capacity (${currentMembers.length}/${team.preferredSize}). Increase team capacity in settings first.`,
        });
      }

      const existingPending = await db
        .select()
        .from(teamInvitations)
        .where(
          and(
            eq(teamInvitations.teamId, input.teamId),
            eq(teamInvitations.inviteeStudentId, input.inviteeStudentId),
            eq(teamInvitations.status, "pending")
          )
        )
        .limit(1);

      if (existingPending.length > 0) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "An active invitation is already pending for this student.",
        });
      }

      const invId = makeId("inv");
      await db.insert(teamInvitations).values({
        id: invId,
        teamId: input.teamId,
        inviterStudentId: input.inviterStudentId,
        inviteeStudentId: input.inviteeStudentId,
        proposedRole: input.proposedRole,
        message: input.message.trim(),
        status: "pending",
      });

      await pushNotification(db, {
        recipientStudentId: input.inviteeStudentId,
        teamId: input.teamId,
        type: "invitation",
        title: `Invitation to join ${team.name}`,
        message: `Proposed role: ${input.proposedRole}. "${input.message.trim()}"`,
        linkRoute: "/teamly/teams",
      });

      await logActivity(db, {
        teamId: input.teamId,
        actorStudentId: input.inviterStudentId,
        actionType: "invitation_sent",
        summary: `Sent team invitation (${input.proposedRole})`,
      });

      return { id: invId, status: "pending" as const };
    }),

  respondInvitation: publicProcedure
    .input(
      z.object({
        invitationId: z.string().min(1),
        studentId: z.string().min(1),
        decision: z.enum(["accepted", "rejected"]),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [inv] = await db
        .select()
        .from(teamInvitations)
        .where(eq(teamInvitations.id, input.invitationId))
        .limit(1);

      if (!inv || inv.inviteeStudentId !== input.studentId) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Invitation not found" });
      }
      if (inv.status !== "pending") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Invitation already processed" });
      }

      if (input.decision === "accepted") {
        const [team] = await db.select().from(teams).where(eq(teams.id, inv.teamId)).limit(1);
        const currentMembers = await db
          .select()
          .from(teamMembers)
          .where(eq(teamMembers.teamId, inv.teamId));

        if (currentMembers.some(m => m.studentId === input.studentId)) {
          throw new TRPCError({ code: "CONFLICT", message: "Already a member of this team" });
        }
        if (team && currentMembers.length >= team.preferredSize) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Team has reached its maximum capacity.",
          });
        }

        const safeRole = (TEAM_ROLES as readonly string[]).includes(inv.proposedRole)
          ? (inv.proposedRole as (typeof TEAM_ROLES)[number])
          : "Contributor";

        await db.insert(teamMembers).values({
          id: makeId("tm"),
          teamId: inv.teamId,
          studentId: input.studentId,
          role: safeRole === "Team Owner" ? "Developer" : safeRole,
          specialtyTitle: inv.proposedRole,
          customResponsibilities: [],
        });

        await syncTeamRecruitmentStatus(db, inv.teamId);

        await logActivity(db, {
          teamId: inv.teamId,
          actorStudentId: input.studentId,
          actionType: "member_joined",
          summary: `Accepted invitation and joined as ${inv.proposedRole}`,
        });

        await pushNotification(db, {
          recipientStudentId: inv.inviterStudentId,
          teamId: inv.teamId,
          type: "join_approved",
          title: `Invitation accepted on ${team?.name ?? "your team"}`,
          message: `A teammate accepted your invitation and joined as ${inv.proposedRole}.`,
          linkRoute: `/teamly/teams`,
        });
      }

      await db
        .update(teamInvitations)
        .set({ status: input.decision })
        .where(eq(teamInvitations.id, inv.id));

      return { ok: true, status: input.decision };
    }),

  requestToJoinTeam: publicProcedure
    .input(
      z.object({
        teamId: z.string().min(1),
        applicantStudentId: z.string().min(1),
        desiredRole: z.string().default("Developer"),
        message: z.string().min(3),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [team] = await db.select().from(teams).where(eq(teams.id, input.teamId)).limit(1);
      if (!team) throw new TRPCError({ code: "NOT_FOUND", message: "Team not found" });
      if (team.recruitmentStatus !== "recruiting") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "This team is not currently recruiting." });
      }

      const existingMember = await getMemberRecord(db, input.teamId, input.applicantStudentId);
      if (existingMember) {
        throw new TRPCError({ code: "CONFLICT", message: "You are already a member of this team." });
      }

      const existingReq = await db
        .select()
        .from(teamJoinRequests)
        .where(
          and(
            eq(teamJoinRequests.teamId, input.teamId),
            eq(teamJoinRequests.applicantStudentId, input.applicantStudentId),
            eq(teamJoinRequests.status, "pending")
          )
        )
        .limit(1);

      if (existingReq.length > 0) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "You already have a pending join request for this team.",
        });
      }

      const reqId = makeId("jr");
      await db.insert(teamJoinRequests).values({
        id: reqId,
        teamId: input.teamId,
        applicantStudentId: input.applicantStudentId,
        desiredRole: input.desiredRole,
        message: input.message.trim(),
        status: "pending",
      });

      await pushNotification(db, {
        recipientStudentId: team.ownerStudentId,
        teamId: team.id,
        type: "announcement",
        title: `New join request for ${team.name}`,
        message: `Requested role: ${input.desiredRole}. "${input.message.trim()}"`,
        linkRoute: "/teamly/teams",
      });

      return { id: reqId, status: "pending" as const };
    }),

  respondJoinRequest: publicProcedure
    .input(
      z.object({
        requestId: z.string().min(1),
        reviewerStudentId: z.string().min(1),
        decision: z.enum(["approved", "rejected"]),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [reqRow] = await db
        .select()
        .from(teamJoinRequests)
        .where(eq(teamJoinRequests.id, input.requestId))
        .limit(1);
      if (!reqRow) throw new TRPCError({ code: "NOT_FOUND", message: "Join request not found" });

      const reviewer = await requireTeamMembership(db, reqRow.teamId, input.reviewerStudentId);
      if (!canManageTeam(reviewer.role)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only Team Owner, Team Leader, or Project Manager can review join requests.",
        });
      }
      if (reqRow.status !== "pending") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Join request already processed" });
      }

      const [team] = await db.select().from(teams).where(eq(teams.id, reqRow.teamId)).limit(1);

      if (input.decision === "approved") {
        const members = await db
          .select()
          .from(teamMembers)
          .where(eq(teamMembers.teamId, reqRow.teamId));

        if (members.some(m => m.studentId === reqRow.applicantStudentId)) {
          throw new TRPCError({ code: "CONFLICT", message: "Applicant is already a member." });
        }
        if (team && members.length >= team.preferredSize) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `Team capacity (${team.preferredSize}) reached.`,
          });
        }

        const safeRole = (TEAM_ROLES as readonly string[]).includes(reqRow.desiredRole)
          ? (reqRow.desiredRole as (typeof TEAM_ROLES)[number])
          : "Contributor";

        await db.insert(teamMembers).values({
          id: makeId("tm"),
          teamId: reqRow.teamId,
          studentId: reqRow.applicantStudentId,
          role: safeRole === "Team Owner" ? "Developer" : safeRole,
          specialtyTitle: reqRow.desiredRole,
          customResponsibilities: [],
        });

        await syncTeamRecruitmentStatus(db, reqRow.teamId);

        await logActivity(db, {
          teamId: reqRow.teamId,
          actorStudentId: input.reviewerStudentId,
          actionType: "join_request_approved",
          summary: `Approved join request for ${reqRow.desiredRole}`,
        });

        await pushNotification(db, {
          recipientStudentId: reqRow.applicantStudentId,
          teamId: reqRow.teamId,
          type: "join_approved",
          title: `Welcome to ${team?.name ?? "the team"}!`,
          message: `Your request to join as ${reqRow.desiredRole} was approved.`,
          linkRoute: "/teamly/teams",
        });
      }

      await db
        .update(teamJoinRequests)
        .set({ status: input.decision })
        .where(eq(teamJoinRequests.id, reqRow.id));

      return { ok: true, status: input.decision };
    }),

  updateMemberRole: publicProcedure
    .input(
      z.object({
        teamId: z.string().min(1),
        actorStudentId: z.string().min(1),
        targetStudentId: z.string().min(1),
        role: z.enum(TEAM_ROLES),
        specialtyTitle: z.string().min(1).optional(),
        customResponsibilities: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const actor = await requireTeamMembership(db, input.teamId, input.actorStudentId);
      if (!canManageTeam(actor.role)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only Team Owner, Team Leader, or Project Manager can update roles.",
        });
      }
      if (input.role === "Team Owner") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Use ownership transfer to assign Team Owner.",
        });
      }
      const target = await getMemberRecord(db, input.teamId, input.targetStudentId);
      if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "Member not found" });
      if (target.role === "Team Owner") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Team Owner role cannot be changed directly; use ownership transfer first.",
        });
      }

      await db
        .update(teamMembers)
        .set({
          role: input.role,
          ...(input.specialtyTitle ? { specialtyTitle: input.specialtyTitle } : {}),
          ...(input.customResponsibilities
            ? { customResponsibilities: input.customResponsibilities }
            : {}),
        })
        .where(eq(teamMembers.id, target.id));

      await logActivity(db, {
        teamId: input.teamId,
        actorStudentId: input.actorStudentId,
        actionType: "role_updated",
        summary: `Updated member role to ${input.role}`,
      });

      return { ok: true };
    }),

  removeOrLeaveMember: publicProcedure
    .input(
      z.object({
        teamId: z.string().min(1),
        actorStudentId: z.string().min(1),
        targetStudentId: z.string().min(1),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const actor = await requireTeamMembership(db, input.teamId, input.actorStudentId);
      const target = await getMemberRecord(db, input.teamId, input.targetStudentId);
      if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "Member not found" });

      const isSelf = input.actorStudentId === input.targetStudentId;
      if (!isSelf && !canRemoveOrTransfer(actor.role)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only Team Owner or Team Leader can remove another member.",
        });
      }
      if (target.role === "Team Owner") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Transfer ownership to another member before leaving the team.",
        });
      }

      await db.delete(teamMembers).where(eq(teamMembers.id, target.id));
      await syncTeamRecruitmentStatus(db, input.teamId);

      await logActivity(db, {
        teamId: input.teamId,
        actorStudentId: input.actorStudentId,
        actionType: isSelf ? "member_left" : "member_removed",
        summary: isSelf ? "Left the team" : "Removed a team member",
      });

      return { ok: true };
    }),

  transferOwnership: publicProcedure
    .input(
      z.object({
        teamId: z.string().min(1),
        actorStudentId: z.string().min(1),
        newOwnerStudentId: z.string().min(1),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const actor = await requireTeamMembership(db, input.teamId, input.actorStudentId);
      if (!canTransferOwnership(actor.role)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only the current Team Owner can transfer ownership.",
        });
      }
      const nextOwner = await getMemberRecord(db, input.teamId, input.newOwnerStudentId);
      if (!nextOwner) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "New owner must already be an active team member.",
        });
      }

      await db
        .update(teamMembers)
        .set({ role: "Team Leader" })
        .where(eq(teamMembers.id, actor.id));
      await db
        .update(teamMembers)
        .set({ role: "Team Owner" })
        .where(eq(teamMembers.id, nextOwner.id));
      await db
        .update(teams)
        .set({ ownerStudentId: input.newOwnerStudentId })
        .where(eq(teams.id, input.teamId));

      await logActivity(db, {
        teamId: input.teamId,
        actorStudentId: input.actorStudentId,
        actionType: "ownership_transferred",
        summary: "Transferred Team Owner role to another member",
      });

      return { ok: true };
    }),

  // ============================================================================
  // 4. PROJECT COLLABORATION STUDIO & SMART TASK MANAGEMENT (Modules 6 & 7)
  // ============================================================================
  listProjects: publicProcedure
    .input(z.object({ studentId: z.string().min(1) }))
    .query(async ({ input }) => {
      const db = await requireDb();
      const [allMembers, allProjects, allTeams, allTasks] = await Promise.all([
        db.select().from(teamMembers),
        db.select().from(teamProjects).orderBy(desc(teamProjects.createdAt)),
        db.select().from(teams),
        db.select().from(projectTasks),
      ]);

      const myTeamIds = new Set(
        allMembers.filter(m => m.studentId === input.studentId).map(m => m.teamId)
      );

      return allProjects
        .filter(p => myTeamIds.has(p.teamId))
        .map(p => {
          const tasks = allTasks.filter(t => t.projectId === p.id);
          const done = tasks.filter(t => t.status === "completed").length;
          return {
            ...p,
            teamName: allTeams.find(t => t.id === p.teamId)?.name ?? "Team",
            isMember: true,
            taskCount: tasks.length,
            completedTaskCount: done,
            progressPct: tasks.length > 0 ? Math.round((done / tasks.length) * 100) : 0,
          };
        });
    }),

  getProjectWorkspace: publicProcedure
    .input(z.object({ projectId: z.string().min(1), viewerStudentId: z.string().min(1) }))
    .query(async ({ input }) => {
      const db = await requireDb();
      const [project] = await db
        .select()
        .from(teamProjects)
        .where(eq(teamProjects.id, input.projectId))
        .limit(1);
      if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
      await requireTeamMembership(db, project.teamId, input.viewerStudentId);

      const [team] = await db.select().from(teams).where(eq(teams.id, project.teamId)).limit(1);
      const [members, allProfiles, milestones, tasks, comments] = await Promise.all([
        db.select().from(teamMembers).where(eq(teamMembers.teamId, project.teamId)),
        db.select().from(collaborationProfiles),
        db
          .select()
          .from(projectMilestones)
          .where(eq(projectMilestones.projectId, project.id)),
        db
          .select()
          .from(projectTasks)
          .where(eq(projectTasks.projectId, project.id))
          .orderBy(projectTasks.position),
        db.select().from(taskComments).orderBy(taskComments.createdAt),
      ]);

      const profileMap = new Map(
        allProfiles.map(p => [p.studentId, sanitizeStudentProfile(p, input.viewerStudentId)])
      );
      const taskIdSet = new Set(tasks.map(t => t.id));
      const projectComments = comments
        .filter(c => taskIdSet.has(c.taskId))
        .map(c => ({
          ...c,
          authorName: profileMap.get(c.authorStudentId)?.displayName ?? "Team Member",
          authorColor: profileMap.get(c.authorStudentId)?.avatarColor ?? "#0891B2",
        }));

      // Compute honest member workload warnings (without auto-reassignment)
      const workload = members.map(m => {
        const active = tasks.filter(
          t => t.assigneeStudentId === m.studentId && t.status !== "completed"
        );
        const completed = tasks.filter(
          t => t.assigneeStudentId === m.studentId && t.status === "completed"
        );
        const activeHours = active.reduce((acc, t) => acc + (t.estimatedHours || 0), 0);
        const avail = profileMap.get(m.studentId)?.availableHoursPerWeek ?? 10;
        const overloaded = activeHours > avail * 1.25 || active.length >= 4;
        return {
          studentId: m.studentId,
          displayName: profileMap.get(m.studentId)?.displayName ?? m.studentId,
          role: m.role,
          specialtyTitle: m.specialtyTitle,
          activeTasks: active.length,
          completedTasks: completed.length,
          activeHours,
          availableHoursPerWeek: avail,
          overloaded,
        };
      });

      return {
        project,
        team,
        myMembership: members.find(m => m.studentId === input.viewerStudentId) ?? null,
        members: members.map(m => ({ ...m, profile: profileMap.get(m.studentId) ?? null })),
        milestones,
        tasks: tasks.map(t => ({
          ...t,
          assigneeName: t.assigneeStudentId
            ? profileMap.get(t.assigneeStudentId)?.displayName ?? "Team Member"
            : "Unassigned",
          assigneeColor: t.assigneeStudentId
            ? profileMap.get(t.assigneeStudentId)?.avatarColor ?? "#0891B2"
            : "#64748B",
          comments: projectComments.filter(c => c.taskId === t.id),
        })),
        workload,
      };
    }),

  createProject: publicProcedure
    .input(
      z.object({
        teamId: z.string().min(1),
        actorStudentId: z.string().min(1),
        name: z.string().min(2).max(160),
        problemStatement: z.string().min(5),
        proposedSolution: z.string().min(5),
        category: z.string().min(2),
        techStack: z.array(z.string()).default([]),
        difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]).default("Intermediate"),
        expectedTimeline: z.string().default("4 Weeks"),
        objectives: z.array(z.string()).default([]),
        deliverables: z.array(z.string()).default([]),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      await requireTeamMembership(db, input.teamId, input.actorStudentId);
      const projectId = makeId("proj");

      await db.insert(teamProjects).values({
        id: projectId,
        teamId: input.teamId,
        name: input.name.trim(),
        problemStatement: input.problemStatement.trim(),
        proposedSolution: input.proposedSolution.trim(),
        category: input.category.trim(),
        techStack: input.techStack,
        difficulty: input.difficulty,
        expectedTimeline: input.expectedTimeline,
        objectives: input.objectives,
        deliverables: input.deliverables,
        status: "Planning",
        aiPlan: null,
        isDemo: false,
      });

      await logActivity(db, {
        teamId: input.teamId,
        projectId,
        actorStudentId: input.actorStudentId,
        actionType: "project_created",
        summary: `Created project "${input.name.trim()}"`,
      });

      const [created] = await db
        .select()
        .from(teamProjects)
        .where(eq(teamProjects.id, projectId))
        .limit(1);
      return created;
    }),

  updateProjectStatus: publicProcedure
    .input(
      z.object({
        projectId: z.string().min(1),
        actorStudentId: z.string().min(1),
        status: z.enum(PROJECT_STATUSES),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [project] = await db
        .select()
        .from(teamProjects)
        .where(eq(teamProjects.id, input.projectId))
        .limit(1);
      if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
      await requireTeamMembership(db, project.teamId, input.actorStudentId);

      await db
        .update(teamProjects)
        .set({ status: input.status })
        .where(eq(teamProjects.id, project.id));

      const members = await db
        .select()
        .from(teamMembers)
        .where(eq(teamMembers.teamId, project.teamId));

      await logActivity(db, {
        teamId: project.teamId,
        projectId: project.id,
        actorStudentId: input.actorStudentId,
        actionType: "project_status_changed",
        summary: `Updated project status to ${input.status}`,
      });

      // When marked Completed, generate pending CareerizOS achievement records for review (never auto-synced!)
      if (input.status === "Completed") {
        const tasks = await db
          .select()
          .from(projectTasks)
          .where(eq(projectTasks.projectId, project.id));

        for (const m of members) {
          const existingAch = await db
            .select()
            .from(projectAchievements)
            .where(
              and(
                eq(projectAchievements.projectId, project.id),
                eq(projectAchievements.studentId, m.studentId)
              )
            )
            .limit(1);

          if (existingAch.length === 0) {
            const memberCompletedTaskRows = tasks.filter(
              t => t.assigneeStudentId === m.studentId && t.status === "completed"
            );
            if (memberCompletedTaskRows.length === 0) {
              continue;
            }
            const memberDoneTasks = memberCompletedTaskRows.map(t => t.title);
            const taskTags = Array.from(
              new Set(
                memberCompletedTaskRows
                  .flatMap(t => t.tags ?? [])
                  .filter(tag => tag && tag !== "AI Proposal" && tag !== "AI Plan")
              )
            );
            const memberProfile = (
              await db
                .select()
                .from(collaborationProfiles)
                .where(eq(collaborationProfiles.studentId, m.studentId))
                .limit(1)
            )[0];
            const matchingStackSkills = project.techStack.filter(stackItem =>
              (memberProfile?.technicalSkills ?? []).some(
                s => s.name.toLowerCase() === stackItem.toLowerCase()
              )
            );
            const honestSkills = Array.from(new Set([...taskTags, ...matchingStackSkills])).slice(
              0,
              4
            );

            await db.insert(projectAchievements).values({
              id: makeId("ach"),
              studentId: m.studentId,
              projectId: project.id,
              teamId: project.teamId,
              projectName: project.name,
              roleTitle: m.specialtyTitle || m.role,
              completedTasks: memberDoneTasks,
              approvedDeliverables: memberDoneTasks.slice(0, 3),
              demonstratedSkills: honestSkills,
              recommendationText: `You completed ${memberDoneTasks.length} task(s) as ${m.specialtyTitle || m.role} on ${project.name}. Review and approve to add this collaborative project to your CareerizOS portfolio.`,
              approvalStatus: "pending_review",
              syncedToCareerOS: false,
              syncedAtIso: null,
            });

            await pushNotification(db, {
              recipientStudentId: m.studentId,
              teamId: project.teamId,
              type: "career_sync",
              title: `Project completed: ${project.name}`,
              message: "Review and optionally sync your collaborative achievement to CareerizOS.",
              linkRoute: "/teamly/contributions",
            });
          }
        }
      }

      return { ok: true, status: input.status };
    }),

  generateAIProjectPlan: publicProcedure
    .input(
      z.object({
        projectId: z.string().min(1),
        actorStudentId: z.string().min(1),
        aiSettings: AISettingsSchema.partial().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [project] = await db
        .select()
        .from(teamProjects)
        .where(eq(teamProjects.id, input.projectId))
        .limit(1);
      if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
      await requireTeamMembership(db, project.teamId, input.actorStudentId);

      const [members, allProfiles] = await Promise.all([
        db.select().from(teamMembers).where(eq(teamMembers.teamId, project.teamId)),
        db.select().from(collaborationProfiles),
      ]);
      const pMap = new Map(allProfiles.map(p => [p.studentId, p]));

      const aiRes = await generateTeamProjectPlan({
        project: {
          name: project.name,
          problemStatement: project.problemStatement,
          proposedSolution: project.proposedSolution,
          category: project.category,
          techStack: project.techStack,
          difficulty: project.difficulty,
          expectedTimeline: project.expectedTimeline,
          objectives: project.objectives,
          deliverables: project.deliverables,
        },
        members: members.map(m => ({
          studentId: m.studentId,
          displayName: pMap.get(m.studentId)?.displayName ?? m.studentId,
          role: m.role,
          specialtyTitle: m.specialtyTitle,
          skills: pMap.get(m.studentId)?.technicalSkills.map(s => s.name) ?? [],
        })),
        aiSettings: input.aiSettings,
      });

      const savedPlan = {
        ...aiRes.data,
        generatedAtIso: new Date().toISOString(),
        provider: aiRes.provider,
      };

      await db
        .update(teamProjects)
        .set({ aiPlan: savedPlan })
        .where(eq(teamProjects.id, project.id));

      await logActivity(db, {
        teamId: project.teamId,
        projectId: project.id,
        actorStudentId: input.actorStudentId,
        actionType: "ai_plan_generated",
        summary: `Generated 10-part AI development plan (${aiRes.provider})`,
      });

      return savedPlan;
    }),

  applyAIPlanTasks: publicProcedure
    .input(
      z.object({
        projectId: z.string().min(1),
        actorStudentId: z.string().min(1),
        tasksToCreate: z
          .array(
            z.object({
              title: z.string().min(2),
              description: z.string().default(""),
              assigneeStudentId: z.string().nullable().optional(),
              priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
              estimatedHours: z.number().int().min(1).max(40).default(4),
              tags: z.array(z.string()).default(["AI Plan"]),
            })
          )
          .min(1),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [project] = await db
        .select()
        .from(teamProjects)
        .where(eq(teamProjects.id, input.projectId))
        .limit(1);
      if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
      await requireTeamMembership(db, project.teamId, input.actorStudentId);

      const dueBase = Date.now() + 7 * 24 * 60 * 60 * 1000;
      const createdIds: string[] = [];
      for (let i = 0; i < input.tasksToCreate.length; i++) {
        const item = input.tasksToCreate[i];
        const taskId = makeId("task");
        createdIds.push(taskId);
        await db.insert(projectTasks).values({
          id: taskId,
          projectId: project.id,
          teamId: project.teamId,
          title: item.title.trim(),
          description: item.description || "Created from approved AI project plan suggestion.",
          assigneeStudentId: item.assigneeStudentId || null,
          priority: item.priority,
          status: "todo",
          dueDateIso: new Date(dueBase + i * 24 * 60 * 60 * 1000).toISOString(),
          estimatedHours: item.estimatedHours,
          tags: item.tags,
          dependencyTaskIds: [],
          attachments: [],
          position: i,
          createdByStudentId: input.actorStudentId,
        });
      }

      await logActivity(db, {
        teamId: project.teamId,
        projectId: project.id,
        actorStudentId: input.actorStudentId,
        actionType: "tasks_created_from_plan",
        summary: `Approved and added ${createdIds.length} task(s) from AI plan`,
      });

      return { createdCount: createdIds.length, createdIds };
    }),

  createTask: publicProcedure
    .input(
      z.object({
        projectId: z.string().min(1),
        actorStudentId: z.string().min(1),
        title: z.string().min(2).max(180),
        description: z.string().default(""),
        assigneeStudentId: z.string().nullable().optional(),
        priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
        status: z.enum(TASK_STATUSES).default("todo"),
        dueDateIso: z.string(),
        estimatedHours: z.number().int().min(1).max(60).default(4),
        tags: z.array(z.string()).default([]),
        dependencyTaskIds: z.array(z.string()).default([]),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [project] = await db
        .select()
        .from(teamProjects)
        .where(eq(teamProjects.id, input.projectId))
        .limit(1);
      if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
      await requireTeamMembership(db, project.teamId, input.actorStudentId);

      if (input.assigneeStudentId) {
        const assigneeMember = await getMemberRecord(db, project.teamId, input.assigneeStudentId);
        if (!assigneeMember) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Tasks can only be assigned to active members of this team.",
          });
        }
      }

      const existingInCol = await db
        .select()
        .from(projectTasks)
        .where(
          and(eq(projectTasks.projectId, project.id), eq(projectTasks.status, input.status))
        );

      const id = makeId("task");
      await db.insert(projectTasks).values({
        id,
        projectId: project.id,
        teamId: project.teamId,
        title: input.title.trim(),
        description: input.description.trim(),
        assigneeStudentId: input.assigneeStudentId ?? null,
        priority: input.priority,
        status: input.status,
        dueDateIso: input.dueDateIso,
        estimatedHours: input.estimatedHours,
        tags: input.tags,
        dependencyTaskIds: input.dependencyTaskIds,
        attachments: [],
        position: existingInCol.length,
        createdByStudentId: input.actorStudentId,
      });

      if (input.assigneeStudentId && input.assigneeStudentId !== input.actorStudentId) {
        await pushNotification(db, {
          recipientStudentId: input.assigneeStudentId,
          teamId: project.teamId,
          type: "task_assigned",
          title: `Task assigned: ${input.title.trim()}`,
          message: `Assigned in ${project.name} (${input.priority} priority).`,
          linkRoute: `/teamly/workspace/${project.id}`,
        });
      }

      await logActivity(db, {
        teamId: project.teamId,
        projectId: project.id,
        actorStudentId: input.actorStudentId,
        actionType: "task_created",
        summary: `Created task "${input.title.trim()}"`,
      });

      const [created] = await db.select().from(projectTasks).where(eq(projectTasks.id, id)).limit(1);
      return created;
    }),

  updateTask: publicProcedure
    .input(
      z.object({
        taskId: z.string().min(1),
        actorStudentId: z.string().min(1),
        title: z.string().min(2).max(180).optional(),
        description: z.string().optional(),
        assigneeStudentId: z.string().nullable().optional(),
        priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
        status: z.enum(TASK_STATUSES).optional(),
        dueDateIso: z.string().optional(),
        estimatedHours: z.number().int().min(1).max(60).optional(),
        tags: z.array(z.string()).optional(),
        position: z.number().int().min(0).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [task] = await db
        .select()
        .from(projectTasks)
        .where(eq(projectTasks.id, input.taskId))
        .limit(1);
      if (!task) throw new TRPCError({ code: "NOT_FOUND", message: "Task not found" });
      await requireTeamMembership(db, task.teamId, input.actorStudentId);

      if (input.assigneeStudentId) {
        const assigneeMember = await getMemberRecord(db, task.teamId, input.assigneeStudentId);
        if (!assigneeMember) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Tasks can only be assigned to active members of this team.",
          });
        }
      }

      const { taskId, actorStudentId, ...patch } = input;
      await db.update(projectTasks).set(patch).where(eq(projectTasks.id, taskId));

      if (patch.status && patch.status !== task.status) {
        await logActivity(db, {
          teamId: task.teamId,
          projectId: task.projectId,
          actorStudentId,
          actionType: patch.status === "completed" ? "task_completed" : "task_moved",
          summary: `Moved "${task.title}" to ${patch.status.replace("_", " ")}`,
        });
      }

      const [updated] = await db
        .select()
        .from(projectTasks)
        .where(eq(projectTasks.id, taskId))
        .limit(1);
      return updated;
    }),

  deleteTask: publicProcedure
    .input(z.object({ taskId: z.string().min(1), actorStudentId: z.string().min(1) }))
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [task] = await db
        .select()
        .from(projectTasks)
        .where(eq(projectTasks.id, input.taskId))
        .limit(1);
      if (!task) throw new TRPCError({ code: "NOT_FOUND", message: "Task not found" });
      await requireTeamMembership(db, task.teamId, input.actorStudentId);

      await db.delete(taskComments).where(eq(taskComments.taskId, task.id));
      await db.delete(projectTasks).where(eq(projectTasks.id, task.id));
      return { ok: true };
    }),

  addTaskComment: publicProcedure
    .input(
      z.object({
        taskId: z.string().min(1),
        authorStudentId: z.string().min(1),
        content: z.string().min(1),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [task] = await db
        .select()
        .from(projectTasks)
        .where(eq(projectTasks.id, input.taskId))
        .limit(1);
      if (!task) throw new TRPCError({ code: "NOT_FOUND", message: "Task not found" });
      await requireTeamMembership(db, task.teamId, input.authorStudentId);

      const id = makeId("tc");
      await db.insert(taskComments).values({
        id,
        taskId: task.id,
        authorStudentId: input.authorStudentId,
        content: input.content.trim(),
      });

      if (task.assigneeStudentId && task.assigneeStudentId !== input.authorStudentId) {
        await pushNotification(db, {
          recipientStudentId: task.assigneeStudentId,
          teamId: task.teamId,
          type: "task_comment",
          title: `New comment on "${task.title}"`,
          message: input.content.trim().slice(0, 120),
          linkRoute: `/teamly/workspace/${task.projectId}`,
        });
      }

      return { id };
    }),

  createMilestone: publicProcedure
    .input(
      z.object({
        projectId: z.string().min(1),
        actorStudentId: z.string().min(1),
        title: z.string().min(2),
        description: z.string().default(""),
        dueDateIso: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [project] = await db
        .select()
        .from(teamProjects)
        .where(eq(teamProjects.id, input.projectId))
        .limit(1);
      if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
      await requireTeamMembership(db, project.teamId, input.actorStudentId);

      const id = makeId("ms");
      await db.insert(projectMilestones).values({
        id,
        projectId: project.id,
        title: input.title.trim(),
        description: input.description.trim(),
        dueDateIso: input.dueDateIso,
        completed: false,
      });
      return { id };
    }),

  toggleMilestone: publicProcedure
    .input(z.object({ milestoneId: z.string().min(1), actorStudentId: z.string().min(1) }))
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [ms] = await db
        .select()
        .from(projectMilestones)
        .where(eq(projectMilestones.id, input.milestoneId))
        .limit(1);
      if (!ms) throw new TRPCError({ code: "NOT_FOUND", message: "Milestone not found" });
      const [project] = await db
        .select()
        .from(teamProjects)
        .where(eq(teamProjects.id, ms.projectId))
        .limit(1);
      if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
      await requireTeamMembership(db, project.teamId, input.actorStudentId);

      const next = !ms.completed;
      await db
        .update(projectMilestones)
        .set({ completed: next })
        .where(eq(projectMilestones.id, ms.id));

      if (next) {
        await logActivity(db, {
          teamId: project.teamId,
          projectId: project.id,
          actorStudentId: input.actorStudentId,
          actionType: "milestone_achieved",
          summary: `Achieved milestone: ${ms.title}`,
        });
      }

      return { completed: next };
    }),

  askTaskAssistant: publicProcedure
    .input(
      z.object({
        projectId: z.string().min(1),
        actorStudentId: z.string().min(1),
        prompt: z.string().min(2),
        aiSettings: AISettingsSchema.partial().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [project] = await db
        .select()
        .from(teamProjects)
        .where(eq(teamProjects.id, input.projectId))
        .limit(1);
      if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
      await requireTeamMembership(db, project.teamId, input.actorStudentId);

      const [tasks, members, allProfiles] = await Promise.all([
        db.select().from(projectTasks).where(eq(projectTasks.projectId, project.id)),
        db.select().from(teamMembers).where(eq(teamMembers.teamId, project.teamId)),
        db.select().from(collaborationProfiles),
      ]);
      const pMap = new Map(allProfiles.map(p => [p.studentId, p]));

      const aiRes = await runTaskAssistant({
        prompt: input.prompt,
        projectName: project.name,
        tasks: tasks.map(t => ({
          id: t.id,
          title: t.title,
          status: t.status,
          priority: t.priority,
          assigneeName: t.assigneeStudentId
            ? pMap.get(t.assigneeStudentId)?.displayName ?? "Unassigned"
            : "Unassigned",
          dueDateIso: t.dueDateIso,
          estimatedHours: t.estimatedHours,
          dependencyCount: t.dependencyTaskIds.length,
        })),
        members: members.map(m => {
          const active = tasks.filter(
            t => t.assigneeStudentId === m.studentId && t.status !== "completed"
          );
          return {
            displayName: pMap.get(m.studentId)?.displayName ?? m.studentId,
            specialtyTitle: m.specialtyTitle,
            activeTasks: active.length,
            activeHours: active.reduce((a, t) => a + t.estimatedHours, 0),
          };
        }),
        aiSettings: input.aiSettings,
      });

      return { result: aiRes.data, provider: aiRes.provider };
    }),

  // ============================================================================
  // 5. TEAM COMMUNICATION & NOTIFICATIONS (Module 8)
  // ============================================================================
  getTeamMessages: publicProcedure
    .input(
      z.object({
        teamId: z.string().min(1),
        viewerStudentId: z.string().min(1),
        channelName: z.string().default("general"),
      })
    )
    .query(async ({ input }) => {
      const db = await requireDb();
      await requireTeamMembership(db, input.teamId, input.viewerStudentId);

      const [msgs, anns, members, profiles] = await Promise.all([
        db
          .select()
          .from(teamMessages)
          .where(eq(teamMessages.teamId, input.teamId))
          .orderBy(teamMessages.createdAt),
        db
          .select()
          .from(teamAnnouncements)
          .where(eq(teamAnnouncements.teamId, input.teamId))
          .orderBy(desc(teamAnnouncements.pinned), desc(teamAnnouncements.createdAt)),
        db.select().from(teamMembers).where(eq(teamMembers.teamId, input.teamId)),
        db.select().from(collaborationProfiles),
      ]);

      const pMap = new Map(
        profiles.map(p => [p.studentId, sanitizeStudentProfile(p, input.viewerStudentId)])
      );

      const channels = Array.from(
        new Set(["general", "architecture", "deliverables", ...msgs.map(m => m.channelName)])
      );

      const channelCounts = channels.map(ch => {
        const chMsgs = msgs.filter(m => m.channelName === ch);
        const unread = chMsgs.filter(m => !m.readByStudentIds.includes(input.viewerStudentId)).length;
        return { name: ch, total: chMsgs.length, unread };
      });

      const filtered = msgs
        .filter(m => m.channelName === input.channelName)
        .map(m => ({
          ...m,
          authorName: pMap.get(m.authorStudentId)?.displayName ?? "Team Member",
          authorHandle: pMap.get(m.authorStudentId)?.handle ?? "@member",
          authorColor: pMap.get(m.authorStudentId)?.avatarColor ?? "#0891B2",
        }));

      return {
        channels: channelCounts,
        messages: filtered,
        announcements: anns.map(a => ({
          ...a,
          authorName: pMap.get(a.authorStudentId)?.displayName ?? "Team Lead",
        })),
        members: members.map(m => ({
          studentId: m.studentId,
          displayName: pMap.get(m.studentId)?.displayName ?? m.studentId,
          handle: pMap.get(m.studentId)?.handle ?? "@member",
          role: m.role,
        })),
      };
    }),

  sendMessage: publicProcedure
    .input(
      z.object({
        teamId: z.string().min(1),
        authorStudentId: z.string().min(1),
        channelName: z.string().default("general"),
        parentMessageId: z.string().nullable().optional(),
        content: z.string().min(1),
        mentions: z.array(z.string()).default([]),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      await requireTeamMembership(db, input.teamId, input.authorStudentId);

      const id = makeId("msg");
      await db.insert(teamMessages).values({
        id,
        teamId: input.teamId,
        channelName: input.channelName,
        authorStudentId: input.authorStudentId,
        parentMessageId: input.parentMessageId ?? null,
        content: input.content.trim(),
        mentions: input.mentions,
        reactions: {},
        readByStudentIds: [input.authorStudentId],
      });

      return { id };
    }),

  toggleMessageReaction: publicProcedure
    .input(
      z.object({
        messageId: z.string().min(1),
        studentId: z.string().min(1),
        emoji: z.string().min(1).max(8),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [msg] = await db
        .select()
        .from(teamMessages)
        .where(eq(teamMessages.id, input.messageId))
        .limit(1);
      if (!msg) throw new TRPCError({ code: "NOT_FOUND", message: "Message not found" });
      await requireTeamMembership(db, msg.teamId, input.studentId);

      const next = { ...(msg.reactions || {}) };
      const list = new Set(next[input.emoji] || []);
      if (list.has(input.studentId)) list.delete(input.studentId);
      else list.add(input.studentId);
      if (list.size === 0) delete next[input.emoji];
      else next[input.emoji] = Array.from(list);

      await db.update(teamMessages).set({ reactions: next }).where(eq(teamMessages.id, msg.id));
      return { reactions: next };
    }),

  markChannelRead: publicProcedure
    .input(
      z.object({
        teamId: z.string().min(1),
        channelName: z.string().min(1),
        studentId: z.string().min(1),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      await requireTeamMembership(db, input.teamId, input.studentId);
      const msgs = await db
        .select()
        .from(teamMessages)
        .where(
          and(
            eq(teamMessages.teamId, input.teamId),
            eq(teamMessages.channelName, input.channelName)
          )
        );

      for (const m of msgs) {
        if (!m.readByStudentIds.includes(input.studentId)) {
          await db
            .update(teamMessages)
            .set({ readByStudentIds: [...m.readByStudentIds, input.studentId] })
            .where(eq(teamMessages.id, m.id));
        }
      }
      return { ok: true };
    }),

  createAnnouncement: publicProcedure
    .input(
      z.object({
        teamId: z.string().min(1),
        authorStudentId: z.string().min(1),
        title: z.string().min(2).max(160),
        content: z.string().min(3),
        pinned: z.boolean().default(true),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const member = await requireTeamMembership(db, input.teamId, input.authorStudentId);
      if (!canManageTeam(member.role)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only Team Owner, Team Leader, or Project Manager can publish announcements.",
        });
      }

      const id = makeId("ann");
      await db.insert(teamAnnouncements).values({
        id,
        teamId: input.teamId,
        authorStudentId: input.authorStudentId,
        title: input.title.trim(),
        content: input.content.trim(),
        pinned: input.pinned,
      });

      const members = await db
        .select()
        .from(teamMembers)
        .where(eq(teamMembers.teamId, input.teamId));

      for (const m of members) {
        if (m.studentId !== input.authorStudentId) {
          await pushNotification(db, {
            recipientStudentId: m.studentId,
            teamId: input.teamId,
            type: "announcement",
            title: `Announcement: ${input.title.trim()}`,
            message: input.content.trim().slice(0, 140),
            linkRoute: "/teamly/messages",
          });
        }
      }

      await logActivity(db, {
        teamId: input.teamId,
        actorStudentId: input.authorStudentId,
        actionType: "announcement_published",
        summary: `Published announcement: ${input.title.trim()}`,
      });

      return { id };
    }),

  markNotificationRead: publicProcedure
    .input(z.object({ notificationId: z.string().min(1), studentId: z.string().min(1) }))
    .mutation(async ({ input }) => {
      const db = await requireDb();
      await db
        .update(teamNotifications)
        .set({ isRead: true })
        .where(
          and(
            eq(teamNotifications.id, input.notificationId),
            eq(teamNotifications.recipientStudentId, input.studentId)
          )
        );
      return { ok: true };
    }),

  // ============================================================================
  // 6. HACKATHON TEAM FORMATION (Module 9)
  // ============================================================================
  listHackathonTeams: publicProcedure
    .input(z.object({ viewerStudentId: z.string().min(1) }))
    .query(async ({ input }) => {
      const db = await requireDb();
      const [hacks, allTeams, allMembers, profiles] = await Promise.all([
        db.select().from(hackathonTeams).orderBy(desc(hackathonTeams.createdAt)),
        db.select().from(teams),
        db.select().from(teamMembers),
        db.select().from(collaborationProfiles),
      ]);
      const pMap = new Map(
        profiles.map(p => [p.studentId, sanitizeStudentProfile(p, input.viewerStudentId)])
      );

      return hacks.map(h => {
        const team = allTeams.find(t => t.id === h.teamId) ?? null;
        const members = allMembers
          .filter(m => m.teamId === h.teamId)
          .map(m => ({ ...m, profile: pMap.get(m.studentId) ?? null }));
        const completedCount = h.checklist.filter(c => c.completed).length;
        return {
          ...h,
          team,
          members,
          isMember: members.some(m => m.studentId === input.viewerStudentId),
          readinessPct:
            h.checklist.length > 0 ? Math.round((completedCount / h.checklist.length) * 100) : 0,
        };
      });
    }),

  createHackathonTeam: publicProcedure
    .input(
      z.object({
        creatorStudentId: z.string().min(1),
        teamName: z.string().min(2),
        opportunityId: z.string().optional(),
        hackathonName: z.string().min(2),
        organizer: z.string().min(2),
        eventDateIso: z.string(),
        registrationDeadlineIso: z.string(),
        eligibility: z.string().default("Students"),
        teamSizeRequirement: z.string().default("2-4 members"),
        problemStatement: z.string().min(5),
        officialUrl: z.string().default(""),
        verificationStatus: z
          .enum(["verified", "community_submitted", "unverified"])
          .default("community_submitted"),
        recruitmentPost: z.string().default("Recruiting complementary teammates!"),
        requiredSkills: z.array(z.string()).default(["React", "Python", "UI/UX"]),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const teamId = makeId("team");
      const projectId = makeId("proj");
      const hackId = makeId("hack");

      // 1. Create Team
      await db.insert(teams).values({
        id: teamId,
        name: input.teamName.trim(),
        description: `Hackathon squad for ${input.hackathonName.trim()} (${input.organizer.trim()}).`,
        avatarColor: "#0891B2",
        category: "Hackathons",
        objective: input.problemStatement.trim(),
        requiredSkills: input.requiredSkills,
        preferredSize: 4,
        openPositions: ["Frontend Developer", "Backend Developer", "Designer"],
        collaborationMode: "Hybrid",
        availabilityRequirement: "Hackathon Sprint",
        recruitmentStatus: "recruiting",
        ownerStudentId: input.creatorStudentId,
        isHackathonTeam: true,
        isDemo: false,
      });

      await db.insert(teamMembers).values({
        id: makeId("tm"),
        teamId,
        studentId: input.creatorStudentId,
        role: "Team Owner",
        specialtyTitle: "Hackathon Lead",
        customResponsibilities: ["Coordinate registration, prototype scope, and submission"],
      });

      // 2. Automatically create a linked Project Workspace with starter milestones & tasks
      await db.insert(teamProjects).values({
        id: projectId,
        teamId,
        name: `${input.teamName.trim()} — ${input.hackathonName.trim()}`,
        problemStatement: input.problemStatement.trim(),
        proposedSolution:
          "Hackathon MVP prototype focused on solving the selected problem statement cleanly within submission guidelines.",
        category: "Hackathons",
        techStack: input.requiredSkills,
        difficulty: "Intermediate",
        expectedTimeline: "Hackathon Sprint",
        objectives: [
          "Finalize problem scope and architecture diagram",
          "Ship live interactive prototype before deadline",
          "Prepare 5-minute demo and pitch deck",
        ],
        deliverables: ["GitHub Repository", "Working Prototype", "Pitch Presentation"],
        status: "Planning",
        aiPlan: null,
        isDemo: false,
      });

      const starterMilestones = [
        { title: "Problem Scope & Repo Setup", dueDateIso: input.registrationDeadlineIso },
        { title: "Working Prototype Freeze", dueDateIso: input.eventDateIso },
        { title: "Pitch Deck & Final Submission", dueDateIso: input.eventDateIso },
      ];
      for (const m of starterMilestones) {
        await db.insert(projectMilestones).values({
          id: makeId("ms"),
          projectId,
          title: m.title,
          description: `Auto-generated hackathon milestone for ${input.hackathonName}.`,
          dueDateIso: m.dueDateIso,
          completed: false,
        });
      }

      const starterTasks = [
        {
          title: "Initialize repository, README, and architecture sketch",
          priority: "high" as const,
          status: "todo" as const,
        },
        {
          title: "Build core vertical-slice MVP feature",
          priority: "urgent" as const,
          status: "backlog" as const,
        },
        {
          title: "Prepare hackathon pitch deck & demo script",
          priority: "medium" as const,
          status: "backlog" as const,
        },
      ];
      for (let i = 0; i < starterTasks.length; i++) {
        await db.insert(projectTasks).values({
          id: makeId("task"),
          projectId,
          teamId,
          title: starterTasks[i].title,
          description: "Starter task auto-created with Hackathon Team Workspace.",
          assigneeStudentId: i === 0 ? input.creatorStudentId : null,
          priority: starterTasks[i].priority,
          status: starterTasks[i].status,
          dueDateIso: input.eventDateIso,
          estimatedHours: 4,
          tags: ["Hackathon"],
          dependencyTaskIds: [],
          attachments: [],
          position: i,
          createdByStudentId: input.creatorStudentId,
        });
      }

      // 3. Create Hackathon Team record with 8-item readiness checklist
      await db.insert(hackathonTeams).values({
        id: hackId,
        teamId,
        projectId,
        opportunityId: input.opportunityId ?? null,
        hackathonName: input.hackathonName.trim(),
        organizer: input.organizer.trim(),
        eventDateIso: input.eventDateIso,
        registrationDeadlineIso: input.registrationDeadlineIso,
        eligibility: input.eligibility,
        teamSizeRequirement: input.teamSizeRequirement,
        problemStatement: input.problemStatement.trim(),
        officialUrl: input.officialUrl,
        verificationStatus: input.verificationStatus,
        recruitmentPost: input.recruitmentPost.trim(),
        registrationProgress: "team_forming",
        checklist: [
          { key: "members_finalized", label: "Team members finalized", completed: false },
          { key: "roles_assigned", label: "Roles assigned", completed: false },
          { key: "problem_selected", label: "Problem statement selected", completed: true },
          { key: "idea_prepared", label: "Project idea prepared", completed: false },
          { key: "repo_created", label: "Repository created", completed: false },
          { key: "prototype_started", label: "Initial prototype started", completed: false },
          { key: "presentation_assigned", label: "Presentation assigned", completed: false },
          { key: "deadline_recorded", label: "Submission deadline recorded", completed: true },
        ],
        isDemo: false,
      });

      await logActivity(db, {
        teamId,
        projectId,
        actorStudentId: input.creatorStudentId,
        actionType: "hackathon_team_created",
        summary: `Formed hackathon team for ${input.hackathonName.trim()} with auto-created project workspace`,
      });

      return { id: hackId, teamId, projectId };
    }),

  updateHackathonReadiness: publicProcedure
    .input(
      z.object({
        hackathonTeamId: z.string().min(1),
        actorStudentId: z.string().min(1),
        registrationProgress: z
          .enum(["not_started", "team_forming", "registered", "submitted"])
          .optional(),
        checklistKeyToToggle: z.string().optional(),
        recruitmentPost: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [hack] = await db
        .select()
        .from(hackathonTeams)
        .where(eq(hackathonTeams.id, input.hackathonTeamId))
        .limit(1);
      if (!hack) throw new TRPCError({ code: "NOT_FOUND", message: "Hackathon team not found" });
      await requireTeamMembership(db, hack.teamId, input.actorStudentId);

      const nextChecklist = input.checklistKeyToToggle
        ? hack.checklist.map(item =>
            item.key === input.checklistKeyToToggle
              ? { ...item, completed: !item.completed }
              : item
          )
        : hack.checklist;

      await db
        .update(hackathonTeams)
        .set({
          checklist: nextChecklist,
          ...(input.registrationProgress
            ? { registrationProgress: input.registrationProgress }
            : {}),
          ...(input.recruitmentPost !== undefined
            ? { recruitmentPost: input.recruitmentPost }
            : {}),
        })
        .where(eq(hackathonTeams.id, hack.id));

      return { ok: true, checklist: nextChecklist };
    }),

  // ============================================================================
  // 7. COLLABORATIVE LEARNING & STUDY GROUPS (Module 10)
  // ============================================================================
  listStudyGroups: publicProcedure
    .input(z.object({ viewerStudentId: z.string().min(1), category: z.string().optional() }))
    .query(async ({ input }) => {
      const db = await requireDb();
      const [groups, members, challenges, resources, profiles] = await Promise.all([
        db.select().from(studyGroups).orderBy(desc(studyGroups.createdAt)),
        db.select().from(studyGroupMembers),
        db.select().from(studyChallenges),
        db.select().from(studyResources).orderBy(desc(studyResources.createdAt)),
        db.select().from(collaborationProfiles),
      ]);
      const pMap = new Map(
        profiles.map(p => [p.studentId, sanitizeStudentProfile(p, input.viewerStudentId)])
      );

      return groups
        .filter(
          g =>
            !input.category ||
            input.category === "All" ||
            g.topicCategory.toLowerCase() === input.category.toLowerCase()
        )
        .map(g => {
          const gMembers = members
            .filter(m => m.groupId === g.id)
            .map(m => ({
              ...m,
              displayName: pMap.get(m.studentId)?.displayName ?? m.studentId,
              avatarColor: pMap.get(m.studentId)?.avatarColor ?? "#0891B2",
            }));
          const gChallenges = challenges.filter(c => c.groupId === g.id);
          const gResources = resources
            .filter(r => r.groupId === g.id)
            .map(r => ({
              ...r,
              authorName: pMap.get(r.authorStudentId)?.displayName ?? "Student",
            }));
          const myMember = gMembers.find(m => m.studentId === input.viewerStudentId) ?? null;
          return {
            ...g,
            members: gMembers,
            challenges: gChallenges,
            resources: gResources,
            isMember: Boolean(myMember),
            myProgressPct: myMember?.weeklyProgressPct ?? 0,
          };
        });
    }),

  createStudyGroup: publicProcedure
    .input(
      z.object({
        creatorStudentId: z.string().min(1),
        name: z.string().min(2).max(140),
        topicCategory: z.string().min(2),
        description: z.string().min(5),
        weeklyTarget: z.string().min(3),
        collaborationMode: z.enum(["Remote", "Offline", "Hybrid"]).default("Remote"),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const groupId = makeId("sg");
      await db.insert(studyGroups).values({
        id: groupId,
        name: input.name.trim(),
        topicCategory: input.topicCategory,
        description: input.description.trim(),
        weeklyTarget: input.weeklyTarget.trim(),
        collaborationMode: input.collaborationMode,
        creatorStudentId: input.creatorStudentId,
        aiStudyPlan: null,
        isDemo: false,
      });
      await db.insert(studyGroupMembers).values({
        id: makeId("sgm"),
        groupId,
        studentId: input.creatorStudentId,
        role: "Lead",
        weeklyProgressPct: 20,
      });
      return { id: groupId };
    }),

  joinOrLeaveStudyGroup: publicProcedure
    .input(z.object({ groupId: z.string().min(1), studentId: z.string().min(1) }))
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const existing = await db
        .select()
        .from(studyGroupMembers)
        .where(
          and(
            eq(studyGroupMembers.groupId, input.groupId),
            eq(studyGroupMembers.studentId, input.studentId)
          )
        )
        .limit(1);

      if (existing.length > 0) {
        await db.delete(studyGroupMembers).where(eq(studyGroupMembers.id, existing[0].id));
        return { joined: false };
      }
      await db.insert(studyGroupMembers).values({
        id: makeId("sgm"),
        groupId: input.groupId,
        studentId: input.studentId,
        role: "Member",
        weeklyProgressPct: 10,
      });
      return { joined: true };
    }),

  toggleStudyChallengeComplete: publicProcedure
    .input(z.object({ challengeId: z.string().min(1), studentId: z.string().min(1) }))
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [ch] = await db
        .select()
        .from(studyChallenges)
        .where(eq(studyChallenges.id, input.challengeId))
        .limit(1);
      if (!ch) throw new TRPCError({ code: "NOT_FOUND", message: "Challenge not found" });

      const sgMember = await db
        .select()
        .from(studyGroupMembers)
        .where(
          and(
            eq(studyGroupMembers.groupId, ch.groupId),
            eq(studyGroupMembers.studentId, input.studentId)
          )
        )
        .limit(1);
      if (sgMember.length === 0) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Join this study group before tracking challenge completions.",
        });
      }

      const set = new Set(ch.completedByStudentIds);
      if (set.has(input.studentId)) set.delete(input.studentId);
      else set.add(input.studentId);

      const nextList = Array.from(set);
      await db
        .update(studyChallenges)
        .set({ completedByStudentIds: nextList })
        .where(eq(studyChallenges.id, ch.id));

      return { completed: set.has(input.studentId), totalCompletions: nextList.length };
    }),

  addStudyResource: publicProcedure
    .input(
      z.object({
        groupId: z.string().min(1),
        authorStudentId: z.string().min(1),
        title: z.string().min(2),
        resourceType: z.enum(["article", "video", "repo", "notes", "session"]).default("notes"),
        urlOrContent: z.string().min(3),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const sgMember = await db
        .select()
        .from(studyGroupMembers)
        .where(
          and(
            eq(studyGroupMembers.groupId, input.groupId),
            eq(studyGroupMembers.studentId, input.authorStudentId)
          )
        )
        .limit(1);
      if (sgMember.length === 0) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Join this study group before sharing resources.",
        });
      }
      const trimmedContent = input.urlOrContent.trim();
      if (/^(javascript|data|vbscript):/i.test(trimmedContent)) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Unsafe URL protocol is not allowed.",
        });
      }
      const id = makeId("sr");
      await db.insert(studyResources).values({
        id,
        groupId: input.groupId,
        authorStudentId: input.authorStudentId,
        title: input.title.trim(),
        resourceType: input.resourceType,
        urlOrContent: trimmedContent,
        peerReviews: [],
      });
      return { id };
    }),

  addResourcePeerReview: publicProcedure
    .input(
      z.object({
        resourceId: z.string().min(1),
        authorStudentId: z.string().min(1),
        authorName: z.string().min(1),
        note: z.string().min(2),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [res] = await db
        .select()
        .from(studyResources)
        .where(eq(studyResources.id, input.resourceId))
        .limit(1);
      if (!res) throw new TRPCError({ code: "NOT_FOUND", message: "Resource not found" });
      const sgMember = await db
        .select()
        .from(studyGroupMembers)
        .where(
          and(
            eq(studyGroupMembers.groupId, res.groupId),
            eq(studyGroupMembers.studentId, input.authorStudentId)
          )
        )
        .limit(1);
      if (sgMember.length === 0) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Join this study group before posting peer review notes.",
        });
      }
      const nextReviews = [
        ...res.peerReviews,
        {
          authorStudentId: input.authorStudentId,
          authorName: input.authorName,
          note: input.note.trim(),
          createdAtIso: new Date().toISOString(),
        },
      ];
      await db
        .update(studyResources)
        .set({ peerReviews: nextReviews })
        .where(eq(studyResources.id, res.id));
      return { count: nextReviews.length };
    }),

  generateAIStudyPlan: publicProcedure
    .input(
      z.object({
        groupId: z.string().min(1),
        aiSettings: AISettingsSchema.partial().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [group] = await db
        .select()
        .from(studyGroups)
        .where(eq(studyGroups.id, input.groupId))
        .limit(1);
      if (!group) throw new TRPCError({ code: "NOT_FOUND", message: "Study group not found" });
      const members = await db
        .select()
        .from(studyGroupMembers)
        .where(eq(studyGroupMembers.groupId, group.id));

      const aiRes = await generateStudyGroupPlan({
        groupName: group.name,
        topicCategory: group.topicCategory,
        weeklyTarget: group.weeklyTarget,
        memberCount: Math.max(1, members.length),
        aiSettings: input.aiSettings,
      });

      const saved = {
        ...aiRes.data,
        generatedAtIso: new Date().toISOString(),
        provider: aiRes.provider,
      };
      await db
        .update(studyGroups)
        .set({ aiStudyPlan: saved })
        .where(eq(studyGroups.id, group.id));
      return saved;
    }),

  // ============================================================================
  // 8. CONTRIBUTION INTELLIGENCE, PEER FEEDBACK & CAREER SYNC (Modules 11 & 13)
  // ============================================================================
  getContributionIntelligence: publicProcedure
    .input(z.object({ studentId: z.string().min(1), teamId: z.string().optional() }))
    .query(async ({ input }) => {
      const db = await requireDb();
      const [
        allMembers,
        allTeams,
        allProjects,
        allTasks,
        allMilestones,
        allFeedback,
        allProfiles,
        achievements,
      ] = await Promise.all([
        db.select().from(teamMembers),
        db.select().from(teams),
        db.select().from(teamProjects),
        db.select().from(projectTasks),
        db.select().from(projectMilestones),
        db.select().from(peerFeedback).orderBy(desc(peerFeedback.createdAt)),
        db.select().from(collaborationProfiles),
        db
          .select()
          .from(projectAchievements)
          .where(eq(projectAchievements.studentId, input.studentId))
          .orderBy(desc(projectAchievements.createdAt)),
      ]);

      const pMap = new Map(
        allProfiles.map(p => [p.studentId, sanitizeStudentProfile(p, input.studentId)])
      );
      const myTeamIds = allMembers
        .filter(m => m.studentId === input.studentId)
        .map(m => m.teamId);

      if (input.teamId && !myTeamIds.includes(input.teamId)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Contribution analytics are restricted to teams you belong to.",
        });
      }
      const selectedTeamId = input.teamId || myTeamIds[0] || "";
      const teamMembersList = allMembers.filter(m => m.teamId === selectedTeamId);
      const teamProjectsList = allProjects.filter(p => p.teamId === selectedTeamId);
      const teamProjectIds = new Set(teamProjectsList.map(p => p.id));
      const teamTasks = allTasks.filter(t => t.teamId === selectedTeamId);
      const teamMilestones = allMilestones.filter(m => teamProjectIds.has(m.projectId));

      // Individual honest stats for viewer
      const myTasks = allTasks.filter(t => t.assigneeStudentId === input.studentId);
      const myCompleted = myTasks.filter(t => t.status === "completed");
      const myPending = myTasks.filter(t => t.status !== "completed");
      const myActiveProjects = allProjects.filter(p => myTeamIds.includes(p.teamId));

      // Team-level member contribution breakdown (purely from real tasks — no vanity leaderboards)
      const memberBreakdown = teamMembersList.map(m => {
        const assigned = teamTasks.filter(t => t.assigneeStudentId === m.studentId);
        const completed = assigned.filter(t => t.status === "completed");
        const inProgress = assigned.filter(
          t => t.status === "in_progress" || t.status === "in_review"
        );
        const blocked = assigned.filter(
          t => t.status !== "completed" && t.dependencyTaskIds.length > 0
        );
        const totalHours = assigned.reduce((acc, t) => acc + t.estimatedHours, 0);
        return {
          studentId: m.studentId,
          displayName: pMap.get(m.studentId)?.displayName ?? m.studentId,
          role: m.role,
          specialtyTitle: m.specialtyTitle,
          assignedCount: assigned.length,
          completedCount: completed.length,
          inProgressCount: inProgress.length,
          blockedCount: blocked.length,
          estimatedHours: totalHours,
        };
      });

      const receivedFeedback = allFeedback
        .filter(f => f.toStudentId === input.studentId || f.teamId === selectedTeamId)
        .map(f => ({
          ...f,
          fromName: pMap.get(f.fromStudentId)?.displayName ?? "Teammate",
          toName: pMap.get(f.toStudentId)?.displayName ?? "Teammate",
          projectName: allProjects.find(p => p.id === f.projectId)?.name ?? "Project",
        }));

      const totalTasksCount = teamTasks.length;
      const doneTasksCount = teamTasks.filter(t => t.status === "completed").length;
      const doneMilestonesCount = teamMilestones.filter(m => m.completed).length;

      return {
        selectedTeamId,
        availableTeams: allTeams
          .filter(t => myTeamIds.includes(t.id))
          .map(t => ({ id: t.id, name: t.name })),
        individual: {
          assignedTasks: myTasks.length,
          completedTasks: myCompleted.length,
          pendingTasks: myPending.length,
          completionRatePct:
            myTasks.length > 0 ? Math.round((myCompleted.length / myTasks.length) * 100) : 0,
          activeProjectsCount: myActiveProjects.length,
          milestonesParticipated: teamMilestones.filter(m => m.completed).length,
        },
        teamSummary: {
          projectProgressPct:
            totalTasksCount > 0 ? Math.round((doneTasksCount / totalTasksCount) * 100) : 0,
          milestoneCompletionPct:
            teamMilestones.length > 0
              ? Math.round((doneMilestonesCount / teamMilestones.length) * 100)
              : 0,
          totalTasks: totalTasksCount,
          completedTasks: doneTasksCount,
          blockedTasks: teamTasks.filter(
            t => t.status !== "completed" && t.dependencyTaskIds.length > 0
          ).length,
          memberBreakdown,
          projects: teamProjectsList.map(p => ({ id: p.id, name: p.name, status: p.status })),
        },
        feedback: receivedFeedback,
        achievements,
      };
    }),

  submitPeerFeedback: publicProcedure
    .input(
      z.object({
        teamId: z.string().min(1),
        projectId: z.string().min(1),
        fromStudentId: z.string().min(1),
        toStudentId: z.string().min(1),
        technical: z.number().int().min(1).max(5),
        collaboration: z.number().int().min(1).max(5),
        communication: z.number().int().min(1).max(5),
        reliability: z.number().int().min(1).max(5),
        problemSolving: z.number().int().min(1).max(5),
        comment: z.string().min(5),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      if (input.fromStudentId === input.toStudentId) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "You cannot submit peer feedback for yourself.",
        });
      }
      await requireTeamMembership(db, input.teamId, input.fromStudentId);
      const target = await getMemberRecord(db, input.teamId, input.toStudentId);
      if (!target) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Peer feedback can only be submitted for teammates on the same project.",
        });
      }
      const [projectMatch] = await db
        .select()
        .from(teamProjects)
        .where(and(eq(teamProjects.id, input.projectId), eq(teamProjects.teamId, input.teamId)))
        .limit(1);
      if (!projectMatch) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Selected project does not belong to this team.",
        });
      }

      const id = makeId("pf");
      await db.insert(peerFeedback).values({
        id,
        projectId: input.projectId,
        teamId: input.teamId,
        fromStudentId: input.fromStudentId,
        toStudentId: input.toStudentId,
        technical: input.technical,
        collaboration: input.collaboration,
        communication: input.communication,
        reliability: input.reliability,
        problemSolving: input.problemSolving,
        comment: input.comment.trim(),
      });
      return { id };
    }),

  approveCareerSync: publicProcedure
    .input(
      z.object({
        achievementId: z.string().min(1),
        studentId: z.string().min(1),
        action: z.enum(["approve", "dismiss"]),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const [ach] = await db
        .select()
        .from(projectAchievements)
        .where(
          and(
            eq(projectAchievements.id, input.achievementId),
            eq(projectAchievements.studentId, input.studentId)
          )
        )
        .limit(1);
      if (!ach) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Achievement record not found" });
      }

      if (input.action === "dismiss") {
        await db
          .update(projectAchievements)
          .set({ approvalStatus: "dismissed" })
          .where(eq(projectAchievements.id, ach.id));
        return { achievement: { ...ach, approvalStatus: "dismissed" as const } };
      }

      const nowIso = new Date().toISOString();
      await db
        .update(projectAchievements)
        .set({
          approvalStatus: "approved",
          syncedToCareerOS: true,
          syncedAtIso: nowIso,
        })
        .where(eq(projectAchievements.id, ach.id));

      // Increment completedProjectsCount on collaboration profile
      const [prof] = await db
        .select()
        .from(collaborationProfiles)
        .where(eq(collaborationProfiles.studentId, input.studentId))
        .limit(1);
      if (prof && !ach.syncedToCareerOS) {
        await db
          .update(collaborationProfiles)
          .set({
            completedProjectsCount: prof.completedProjectsCount + 1,
            achievements: Array.from(
              new Set([...prof.achievements, `${ach.projectName} (${ach.roleTitle})`])
            ),
          })
          .where(eq(collaborationProfiles.studentId, input.studentId));
      }

      return {
        achievement: {
          ...ach,
          approvalStatus: "approved" as const,
          syncedToCareerOS: true,
          syncedAtIso: nowIso,
        },
      };
    }),

  // ============================================================================
  // 9. CENTRAL TEAM AI AGENT & WEEKLY REPORTS (Module 12)
  // ============================================================================
  getTeamAgentState: publicProcedure
    .input(z.object({ teamId: z.string().min(1), viewerStudentId: z.string().min(1) }))
    .query(async ({ input }) => {
      const db = await requireDb();
      await requireTeamMembership(db, input.teamId, input.viewerStudentId);

      const [convRows, reports, projects] = await Promise.all([
        db
          .select()
          .from(teamAiConversations)
          .where(eq(teamAiConversations.teamId, input.teamId))
          .limit(1),
        db
          .select()
          .from(teamAiReports)
          .where(eq(teamAiReports.teamId, input.teamId))
          .orderBy(desc(teamAiReports.createdAt))
          .limit(5),
        db.select().from(teamProjects).where(eq(teamProjects.teamId, input.teamId)),
      ]);

      return {
        conversationId: convRows[0]?.id ?? null,
        messages: convRows[0]?.messages ?? [],
        reports,
        projects: projects.map(p => ({ id: p.id, name: p.name, status: p.status })),
      };
    }),

  chatTeamAgent: publicProcedure
    .input(
      z.object({
        teamId: z.string().min(1),
        projectId: z.string().optional(),
        studentId: z.string().min(1),
        prompt: z.string().min(2),
        aiSettings: AISettingsSchema.partial().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      await requireTeamMembership(db, input.teamId, input.studentId);

      const [team] = await db.select().from(teams).where(eq(teams.id, input.teamId)).limit(1);
      if (!team) throw new TRPCError({ code: "NOT_FOUND", message: "Team not found" });

      const [members, allProfiles, projects, existingConv] = await Promise.all([
        db.select().from(teamMembers).where(eq(teamMembers.teamId, team.id)),
        db.select().from(collaborationProfiles),
        db.select().from(teamProjects).where(eq(teamProjects.teamId, team.id)),
        db
          .select()
          .from(teamAiConversations)
          .where(eq(teamAiConversations.teamId, team.id))
          .limit(1),
      ]);

      const pMap = new Map(
        allProfiles.map(p => [p.studentId, sanitizeStudentProfile(p, input.studentId)])
      );
      const activeProject =
        projects.find(p => p.id === input.projectId) ?? projects[0] ?? null;

      let projectContext:
        | {
            name: string;
            status: string;
            techStack: string[];
            milestones: Array<{ title: string; completed: boolean; dueDateIso: string }>;
            tasks: Array<{
              title: string;
              status: string;
              priority: string;
              assigneeName: string;
              dueDateIso: string;
            }>;
          }
        | undefined;

      if (activeProject) {
        const [milestones, tasks] = await Promise.all([
          db
            .select()
            .from(projectMilestones)
            .where(eq(projectMilestones.projectId, activeProject.id)),
          db.select().from(projectTasks).where(eq(projectTasks.projectId, activeProject.id)),
        ]);
        projectContext = {
          name: activeProject.name,
          status: activeProject.status,
          techStack: activeProject.techStack,
          milestones: milestones.map(m => ({
            title: m.title,
            completed: m.completed,
            dueDateIso: m.dueDateIso,
          })),
          tasks: tasks.map(t => ({
            title: t.title,
            status: t.status,
            priority: t.priority,
            assigneeName: t.assigneeStudentId
              ? pMap.get(t.assigneeStudentId)?.displayName ?? "Unassigned"
              : "Unassigned",
            dueDateIso: t.dueDateIso,
          })),
        };
      }

      const aiRes = await runTeamAIAgent({
        prompt: input.prompt,
        teamContext: {
          teamName: team.name,
          objective: team.objective,
          requiredSkills: team.requiredSkills,
          members: members.map(m => ({
            displayName: pMap.get(m.studentId)?.displayName ?? m.studentId,
            role: m.role,
            specialtyTitle: m.specialtyTitle,
            skills: pMap.get(m.studentId)?.technicalSkills.map(s => s.name) ?? [],
          })),
          project: projectContext,
        },
        aiSettings: input.aiSettings,
      });

      const userMsg = {
        id: makeId("taim"),
        role: "user" as const,
        authorName: pMap.get(input.studentId)?.displayName ?? "Student",
        content: input.prompt.trim(),
        timestampIso: new Date().toISOString(),
      };

      const assistantMsg = {
        id: makeId("taim"),
        role: "assistant" as const,
        content: aiRes.data.content,
        reasoning: aiRes.data.reasoning,
        provider: aiRes.provider,
        timestampIso: new Date().toISOString(),
        proposedAction: aiRes.data.proposedAction
          ? {
              id: makeId("actp"),
              type: aiRes.data.proposedAction.type,
              label: aiRes.data.proposedAction.label,
              summary: aiRes.data.proposedAction.summary,
              payload: {
                items: aiRes.data.proposedAction.items,
                projectId: activeProject?.id ?? null,
              },
              status: "pending_confirmation" as const,
            }
          : undefined,
      };

      if (existingConv.length > 0) {
        const nextMsgs = [...existingConv[0].messages, userMsg, assistantMsg].slice(-40);
        await db
          .update(teamAiConversations)
          .set({ messages: nextMsgs, projectId: activeProject?.id ?? null })
          .where(eq(teamAiConversations.id, existingConv[0].id));
      } else {
        await db.insert(teamAiConversations).values({
          id: makeId("taic"),
          teamId: team.id,
          projectId: activeProject?.id ?? null,
          messages: [userMsg, assistantMsg],
        });
      }

      return { userMsg, assistantMsg };
    }),

  confirmTeamAgentAction: publicProcedure
    .input(
      z.object({
        teamId: z.string().min(1),
        messageId: z.string().min(1),
        studentId: z.string().min(1),
        decision: z.enum(["apply", "dismiss"]),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      const actorMembership = await requireTeamMembership(db, input.teamId, input.studentId);

      const [conv] = await db
        .select()
        .from(teamAiConversations)
        .where(eq(teamAiConversations.teamId, input.teamId))
        .limit(1);
      if (!conv) throw new TRPCError({ code: "NOT_FOUND", message: "Conversation not found" });

      const targetMsg = conv.messages.find(m => m.id === input.messageId);
      if (!targetMsg?.proposedAction || targetMsg.proposedAction.status !== "pending_confirmation") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "No pending action found" });
      }

      const action = targetMsg.proposedAction;
      if (input.decision === "apply") {
        const items = Array.isArray(action.payload?.items)
          ? (action.payload.items as string[])
          : [];
        const projectId = (action.payload?.projectId as string | null) ?? conv.projectId;

        if (action.type === "create_tasks" && projectId && items.length > 0) {
          const dueBase = Date.now() + 5 * 24 * 60 * 60 * 1000;
          for (let i = 0; i < items.length; i++) {
            await db.insert(projectTasks).values({
              id: makeId("task"),
              projectId,
              teamId: input.teamId,
              title: items[i].slice(0, 175),
              description: "Created after user confirmation of Team AI Agent proposal.",
              assigneeStudentId: null,
              priority: "medium",
              status: "todo",
              dueDateIso: new Date(dueBase + i * 24 * 60 * 60 * 1000).toISOString(),
              estimatedHours: 3,
              tags: ["AI Proposal"],
              dependencyTaskIds: [],
              attachments: [],
              position: i,
              createdByStudentId: input.studentId,
            });
          }
          await logActivity(db, {
            teamId: input.teamId,
            projectId,
            actorStudentId: input.studentId,
            actionType: "ai_action_applied",
            summary: `Confirmed Team AI Agent proposal: added ${items.length} task(s)`,
          });
        } else if (action.type === "create_milestone" && projectId && items.length > 0) {
          await db.insert(projectMilestones).values({
            id: makeId("ms"),
            projectId,
            title: items[0].slice(0, 155),
            description: action.summary,
            dueDateIso: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
            completed: false,
          });
        } else if (action.type === "draft_announcement" && items.length > 0) {
          if (!canManageTeam(actorMembership.role)) {
            throw new TRPCError({
              code: "FORBIDDEN",
              message:
                "Only Team Owner, Team Leader, or Project Manager can confirm and publish announcements.",
            });
          }
          await db.insert(teamAnnouncements).values({
            id: makeId("ann"),
            teamId: input.teamId,
            authorStudentId: input.studentId,
            title: action.label.slice(0, 155),
            content: items.join("\n"),
            pinned: false,
          });
        }
      }

      const nextStatus: "applied" | "dismissed" =
        input.decision === "apply" ? "applied" : "dismissed";
      const nextMsgs = conv.messages.map(m =>
        m.id === input.messageId && m.proposedAction
          ? { ...m, proposedAction: { ...m.proposedAction, status: nextStatus } }
          : m
      );

      await db
        .update(teamAiConversations)
        .set({ messages: nextMsgs })
        .where(eq(teamAiConversations.id, conv.id));

      return { status: nextStatus };
    }),

  generateWeeklyReport: publicProcedure
    .input(
      z.object({
        teamId: z.string().min(1),
        projectId: z.string().optional(),
        studentId: z.string().min(1),
        aiSettings: AISettingsSchema.partial().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await requireDb();
      await requireTeamMembership(db, input.teamId, input.studentId);

      const [team] = await db.select().from(teams).where(eq(teams.id, input.teamId)).limit(1);
      if (!team) throw new TRPCError({ code: "NOT_FOUND", message: "Team not found" });

      const [members, allProfiles, projects] = await Promise.all([
        db.select().from(teamMembers).where(eq(teamMembers.teamId, team.id)),
        db.select().from(collaborationProfiles),
        db.select().from(teamProjects).where(eq(teamProjects.teamId, team.id)),
      ]);
      const pMap = new Map(allProfiles.map(p => [p.studentId, p]));
      const project = projects.find(p => p.id === input.projectId) ?? projects[0];

      const [tasks, milestones] = project
        ? await Promise.all([
            db.select().from(projectTasks).where(eq(projectTasks.projectId, project.id)),
            db.select().from(projectMilestones).where(eq(projectMilestones.projectId, project.id)),
          ])
        : [[], []];

      const completedTasks = tasks.filter(t => t.status === "completed").map(t => t.title);
      const pendingTasks = tasks.filter(t => t.status !== "completed").map(t => t.title);
      const upcomingDeadlines = tasks
        .filter(t => t.status !== "completed")
        .sort((a, b) => new Date(a.dueDateIso).getTime() - new Date(b.dueDateIso).getTime())
        .slice(0, 5)
        .map(t => ({
          title: t.title,
          dueDateIso: t.dueDateIso,
          owner: t.assigneeStudentId
            ? pMap.get(t.assigneeStudentId)?.displayName ?? "Unassigned"
            : "Unassigned",
        }));
      const currentBlockers = tasks
        .filter(t => t.status !== "completed" && t.dependencyTaskIds.length > 0)
        .map(t => `"${t.title}" depends on ${t.dependencyTaskIds.length} upstream task(s)`);
      const teamWorkload = members.map(m => {
        const active = tasks.filter(
          t => t.assigneeStudentId === m.studentId && t.status !== "completed"
        );
        const hrs = active.reduce((acc, t) => acc + t.estimatedHours, 0);
        return {
          memberName: pMap.get(m.studentId)?.displayName ?? m.studentId,
          activeTasks: active.length,
          estimatedHours: hrs,
          status: hrs > 14 ? "Heavy Load" : hrs > 0 ? "Balanced" : "Available",
        };
      });
      const milestoneProgressPct =
        milestones.length > 0
          ? Math.round((milestones.filter(m => m.completed).length / milestones.length) * 100)
          : 0;

      const aiRes = await generateWeeklyTeamReport({
        teamName: team.name,
        projectName: project?.name ?? team.name,
        completedTasks,
        pendingTasks,
        upcomingDeadlines,
        currentBlockers,
        teamWorkload,
        milestoneProgressPct,
        aiSettings: input.aiSettings,
      });

      const reportId = makeId("rep");
      await db.insert(teamAiReports).values({
        id: reportId,
        teamId: team.id,
        projectId: project?.id ?? null,
        reportType: "weekly_report",
        generatedByStudentId: input.studentId,
        provider: aiRes.provider,
        payload: aiRes.data,
      });

      return { id: reportId, provider: aiRes.provider, payload: aiRes.data };
    }),
});
