import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "./db";
import {
  projectTasks,
  studyGroupMembers,
  studyGroups,
  studyResources,
  taskComments,
  teamActivityLogs,
  teamNotifications,
} from "../drizzle/schema";
import {
  canManageTeam,
  canRemoveOrTransfer,
  canTransferOwnership,
  computeProfileCompletion,
  computeTeammateMatch,
  sanitizeStudentProfile,
  type PublicCollaborationProfile,
} from "../shared/teamly";
import {
  analyzeTeammateCompatibility,
  generateTeamProjectPlan,
  generateWeeklyTeamReport,
  runTeamAIAgent,
} from "./ai/teamlyAi";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createTestCaller() {
  const ctx: TrpcContext = {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
  return appRouter.createCaller(ctx);
}

function makeRawProfile(overrides: Record<string, unknown> = {}) {
  return {
    studentId: "stu-a",
    displayName: "Aarav Mehta",
    handle: "@aarav",
    avatarColor: "#0891B2",
    education: "B.Tech CSE",
    institution: "Demo Institute",
    courseBranch: "Computer Science",
    academicYear: "3rd Year",
    city: "Bengaluru",
    bio: "AI/ML student builder focused on healthcare systems and reliable engineering.",
    privateEmail: "aarav.private@example.com",
    privatePhone: "+91-90000-00000",
    technicalSkills: [
      { name: "Python", level: "Advanced" as const, evidence: "Capstone" },
      { name: "PyTorch", level: "Advanced" as const },
    ],
    nonTechnicalSkills: [{ name: "Technical Writing", level: "Intermediate" as const }],
    experienceLevel: "Intermediate" as const,
    preferredTeamSize: "3-4",
    preferredCategories: ["Healthcare AI", "Hackathon"],
    availableHoursPerWeek: 12,
    preferredWorkingDays: ["Mon", "Wed", "Sat"],
    collaborationMode: "Remote" as const,
    communicationLanguage: "English",
    leadershipPreference: "Lead" as const,
    preferredRoles: ["AI/ML Engineer"],
    careerGoalTitle: "AI/ML Engineer",
    learningObjectives: ["LLM Evaluation", "MLOps"],
    githubUrl: "https://github.com/aarav",
    linkedinUrl: "https://linkedin.com/in/aarav",
    completedProjectsCount: 2,
    hackathonsCount: 2,
    achievements: ["Campus AI Hackathon Finalist"],
    certificates: ["Deep Learning Specialization"],
    seekingTeam: true,
    visibilitySettings: {
      showCity: true,
      showInstitution: true,
      showPortfolioLinks: true,
      showAvailability: true,
      discoverable: true,
    },
    isDemo: true,
    ...overrides,
  };
}

function makePublicProfile(overrides: Record<string, unknown> = {}): PublicCollaborationProfile {
  return sanitizeStudentProfile(makeRawProfile(overrides), "stu-a");
}

describe("Teamly explainable matching, privacy & RBAC", () => {
  it("scores complementary skills & overlapping goals higher with full 6-factor breakdown", () => {
    const riya = makePublicProfile({
      studentId: "stu-riya",
      displayName: "Riya Sharma",
      technicalSkills: [
        { name: "React", level: "Advanced" as const },
        { name: "TypeScript", level: "Advanced" as const },
        { name: "Tailwind CSS", level: "Intermediate" as const },
      ],
      preferredRoles: ["Frontend Developer"],
      preferredCategories: ["Healthcare AI", "Startup MVP"],
      availableHoursPerWeek: 12,
      collaborationMode: "Remote" as const,
      learningObjectives: ["Healthcare AI", "Design Systems"],
    });

    const match = computeTeammateMatch({
      candidate: riya,
      requiredSkills: ["React", "TypeScript", "Python"],
      existingTeamSkills: ["Python", "PyTorch"],
      existingTeamRoles: ["AI/ML Engineer"],
      projectCategories: ["Healthcare AI", "Startup MVP"],
      targetHoursPerWeek: 12,
      targetMode: "Remote",
      targetExperience: "Intermediate",
    });

    expect(match.compatibilityScore).toBeGreaterThanOrEqual(70);
    expect(match.compatibilityScore).toBeLessThanOrEqual(100);
    expect(match.breakdown.requiredSkillPct).toBeGreaterThan(0);
    expect(match.breakdown.complementaryRolePct).toBeGreaterThan(0);
    expect(match.complementarySkills).toContain("React");
    expect(match.reason.length).toBeGreaterThan(20);
    expect(match.heuristicNotice.length).toBeGreaterThan(10);
  });

  it("enforces privacy controls by stripping private email/phone and hiding restricted fields from external viewers", () => {
    const rawPrivate = makeRawProfile({
      studentId: "stu-private",
      institution: "Secret University",
      city: "Hidden City",
      privateEmail: "secret@private.edu",
      privatePhone: "+1-555-0199",
      visibilitySettings: {
        showCity: false,
        showInstitution: false,
        showPortfolioLinks: false,
        showAvailability: false,
        discoverable: true,
      },
    });

    const externalView = sanitizeStudentProfile(rawPrivate, "stu-other");
    expect(externalView.institution).toBe("Hidden by student");
    expect(externalView.city).toBe("");
    expect(externalView.githubUrl).toBe("");
    expect(externalView.linkedinUrl).toBe("");
    expect(externalView.availableHoursPerWeek).toBe(0);
    expect("privateEmail" in externalView).toBe(false);
    expect("privatePhone" in externalView).toBe(false);

    const ownerView = sanitizeStudentProfile(rawPrivate, "stu-private");
    expect(ownerView.institution).toBe("Secret University");
    expect(ownerView.githubUrl).toBe("https://github.com/aarav");
    expect("privateEmail" in ownerView).toBe(false);
  });

  it("enforces Teamly RBAC helper rules", () => {
    expect(canManageTeam("Team Owner")).toBe(true);
    expect(canManageTeam("Team Leader")).toBe(true);
    expect(canManageTeam("Project Manager")).toBe(true);
    expect(canManageTeam("Developer")).toBe(false);
    expect(canManageTeam("Contributor")).toBe(false);

    expect(canRemoveOrTransfer("Team Owner")).toBe(true);
    expect(canRemoveOrTransfer("Team Leader")).toBe(true);
    expect(canRemoveOrTransfer("Project Manager")).toBe(false);

    expect(canTransferOwnership("Team Owner")).toBe(true);
    expect(canTransferOwnership("Team Leader")).toBe(false);
  });

  it("computes realistic profile completion percentage", () => {
    const full = computeProfileCompletion(makeRawProfile());
    expect(full).toBe(100);
  });
});

describe("Teamly structured AI helpers (deterministic fallback safety)", () => {
  it("returns valid 10-section structured project plan with local-fallback mode", async () => {
    const plan = await generateTeamProjectPlan({
      project: {
        name: "AI-Powered Healthcare Assistant",
        problemStatement: "Students struggle to organize clinical symptom triage flows.",
        proposedSolution: "Structured React + FastAPI + ML assistant with safety disclaimers.",
        category: "Healthcare AI",
        techStack: ["React", "TypeScript", "FastAPI", "PyTorch"],
        difficulty: "Intermediate",
        expectedTimeline: "4 weeks",
        objectives: ["Build triage UI", "Integrate ML inference API"],
        deliverables: ["Working MVP", "Pitch Deck"],
      },
      members: [
        {
          studentId: "demo-aarav",
          displayName: "Aarav Mehta",
          role: "Team Owner",
          specialtyTitle: "AI/ML Engineer",
          skills: ["Python", "PyTorch"],
        },
        {
          studentId: "demo-riya",
          displayName: "Riya Sharma",
          role: "Team Leader",
          specialtyTitle: "Frontend Developer",
          skills: ["React", "TypeScript"],
        },
      ],
      aiSettings: { forceFallbackMode: true },
    });

    expect(plan.data.overview.length).toBeGreaterThan(10);
    expect(plan.data.problemAnalysis.length).toBeGreaterThan(10);
    expect(plan.data.taskDistribution.length).toBeGreaterThanOrEqual(1);
    expect(plan.data.milestones.length).toBeGreaterThanOrEqual(3);
    expect(plan.data.testingStrategy.length).toBeGreaterThan(10);
    expect(plan.data.deploymentStrategy.length).toBeGreaterThan(10);
    expect(plan.provider).toBe("deterministic_fallback");
  });

  it("generates grounded Team AI Agent responses, Weekly Report, and Compatibility analysis", async () => {
    const agent = await runTeamAIAgent({
      prompt: "Break our project into a two-week action plan",
      teamContext: {
        teamName: "AI Innovators",
        objective: "Ship AI-Powered Healthcare Assistant MVP",
        requiredSkills: ["Python", "React", "FastAPI"],
        members: [
          {
            displayName: "Aarav Mehta",
            role: "Team Owner",
            specialtyTitle: "AI/ML Engineer",
            skills: ["Python", "PyTorch"],
          },
        ],
        project: {
          name: "AI-Powered Healthcare Assistant",
          status: "in_progress",
          techStack: ["React", "FastAPI"],
          milestones: [{ title: "MVP Prototype", completed: false, dueDateIso: "2026-12-20" }],
          tasks: [
            {
              title: "Connect inference endpoint",
              status: "in_progress",
              priority: "high",
              assigneeName: "Aarav Mehta",
              dueDateIso: "2026-12-15",
            },
          ],
        },
      },
      aiSettings: { forceFallbackMode: true },
    });

    expect(agent.data.content.length).toBeGreaterThan(20);
    expect(agent.data.reasoning.length).toBeGreaterThan(10);

    const report = await generateWeeklyTeamReport({
      teamName: "AI Innovators",
      projectName: "AI-Powered Healthcare Assistant",
      completedTasks: ["Design triage wireframe"],
      pendingTasks: ["Connect inference endpoint"],
      upcomingDeadlines: [
        { title: "MVP Freeze", dueDateIso: "2026-12-20", owner: "Aarav Mehta" },
      ],
      currentBlockers: ["Awaiting API schema freeze"],
      teamWorkload: [
        { memberName: "Aarav Mehta", activeTasks: 2, estimatedHours: 10, status: "Balanced" },
      ],
      milestoneProgressPct: 50,
      aiSettings: { forceFallbackMode: true },
    });
    expect(report.data.executiveSummary.length).toBeGreaterThan(15);
    expect(report.data.recommendedNextActions.length).toBeGreaterThan(0);

    const compat = await analyzeTeammateCompatibility({
      viewer: makePublicProfile({ studentId: "demo-aarav", displayName: "Aarav Mehta" }),
      candidate: makePublicProfile({
        studentId: "demo-riya",
        displayName: "Riya Sharma",
        technicalSkills: [{ name: "React", level: "Advanced" as const }],
        preferredRoles: ["Frontend Developer"],
      }),
      heuristicScore: 88,
      complementarySkills: ["React"],
      aiSettings: { forceFallbackMode: true },
    });
    expect(compat.data.synergySummary.length).toBeGreaterThan(10);
  });
});

describe("Teamly live MySQL tRPC procedures (Demo Mode read verification)", () => {
  it(
    "seeds & serves Demo Mode overview, AI Innovators team, and AI-Powered Healthcare Assistant project",
    async () => {
      const caller = createTestCaller();

      const overview = await caller.teamly.getOverview({
        studentId: "demo-aarav",
      });

      expect(overview.viewerProfile?.displayName).toContain("Aarav");
      expect(overview.viewerProfile?.isDemo).toBe(true);
      expect(overview.myTeams.some(t => t.name === "AI Innovators")).toBe(true);
      expect(overview.myProjects.some(p => p.name === "AI-Powered Healthcare Assistant")).toBe(true);

      const people = await caller.teamly.discoverPeople({
        viewerStudentId: "demo-aarav",
      });
      expect(people.length).toBeGreaterThanOrEqual(4);
      expect(people[0]?.match.compatibilityScore).toBeGreaterThan(0);

      const workspace = await caller.teamly.getProjectWorkspace({
        projectId: "proj-healthcare-ai",
        viewerStudentId: "demo-aarav",
      });
      expect(workspace.project.name).toBe("AI-Powered Healthcare Assistant");
      expect(workspace.tasks.length).toBeGreaterThanOrEqual(4);
      expect(workspace.milestones.length).toBeGreaterThanOrEqual(2);

      const contrib = await caller.teamly.getContributionIntelligence({
        studentId: "demo-aarav",
        teamId: "team-ai-innovators",
      });
      expect(contrib.teamSummary.memberBreakdown.length).toBeGreaterThanOrEqual(4);
      expect(contrib.achievements.length).toBeGreaterThanOrEqual(1);
    },
    25000
  );

  it(
    "rejects unauthorized non-lead member role updates via server-side RBAC",
    async () => {
      const caller = createTestCaller();

      // Ensure Meera has her seeded Designer role before verifying RBAC rejection
      await caller.teamly.updateMemberRole({
        teamId: "team-ai-innovators",
        actorStudentId: "demo-aarav",
        targetStudentId: "demo-meera",
        role: "Designer",
      });

      await expect(
        caller.teamly.updateMemberRole({
          teamId: "team-ai-innovators",
          actorStudentId: "demo-meera", // Designer, not Owner/Leader/PM
          targetStudentId: "demo-arjun",
          role: "Team Leader",
        })
      ).rejects.toThrow(/Only Team Owner, Team Leader, or Project Manager/);

      // Owner cannot self-demote without ownership transfer
      await expect(
        caller.teamly.updateMemberRole({
          teamId: "team-ai-innovators",
          actorStudentId: "demo-aarav",
          targetStudentId: "demo-aarav",
          role: "Developer",
        })
      ).rejects.toThrow(/ownership transfer/);

      // Non-member cannot read private project workspace or contribution analytics
      await expect(
        caller.teamly.getProjectWorkspace({
          projectId: "proj-healthcare-ai",
          viewerStudentId: "demo-devika",
        })
      ).rejects.toThrow(/must be a member/);

      await expect(
        caller.teamly.getContributionIntelligence({
          studentId: "demo-devika",
          teamId: "team-ai-innovators",
        })
      ).rejects.toThrow(/restricted to teams you belong to/);
    },
    15000
  );

  it(
    "enforces task assignee membership, non-member rejection, and full task lifecycle CRUD with isolated cleanup",
    async () => {
      const caller = createTestCaller();
      const db = await getDb();
      let createdTaskId: string | null = null;

      try {
        // Non-member cannot create tasks
        await expect(
          caller.teamly.createTask({
            projectId: "proj-healthcare-ai",
            actorStudentId: "demo-devika",
            title: "Unauthorized task",
            dueDateIso: "2026-12-25",
          })
        ).rejects.toThrow(/member/i);

        // Assigning a task to a non-team-member must be rejected
        await expect(
          caller.teamly.createTask({
            projectId: "proj-healthcare-ai",
            actorStudentId: "demo-aarav",
            title: "Invalid assignee task",
            assigneeStudentId: "demo-devika",
            dueDateIso: "2026-12-25",
          })
        ).rejects.toThrow(/active members of this team/i);

        // Valid task creation assigned to an active teammate succeeds
        const created = await caller.teamly.createTask({
          projectId: "proj-healthcare-ai",
          actorStudentId: "demo-aarav",
          title: "[TEST] Verify Kanban persistence",
          description: "Isolated integration test task",
          assigneeStudentId: "demo-riya",
          priority: "high",
          status: "todo",
          dueDateIso: "2026-12-25",
          estimatedHours: 2,
        });
        createdTaskId = created.id;
        expect(created.title).toBe("[TEST] Verify Kanban persistence");
        expect(created.assigneeStudentId).toBe("demo-riya");

        // Updating task to assign a non-member is also rejected
        await expect(
          caller.teamly.updateTask({
            taskId: created.id,
            actorStudentId: "demo-aarav",
            assigneeStudentId: "demo-devika",
          })
        ).rejects.toThrow(/active members of this team/i);

        // Valid status transition todo -> completed persists
        const updated = await caller.teamly.updateTask({
          taskId: created.id,
          actorStudentId: "demo-riya",
          status: "completed",
        });
        expect(updated.status).toBe("completed");
      } finally {
        if (db && createdTaskId) {
          await db.delete(taskComments).where(eq(taskComments.taskId, createdTaskId));
          await db.delete(projectTasks).where(eq(projectTasks.id, createdTaskId));
          await db
            .delete(teamActivityLogs)
            .where(eq(teamActivityLogs.summary, 'Created task "[TEST] Verify Kanban persistence"'));
          await db
            .delete(teamNotifications)
            .where(eq(teamNotifications.title, "Task assigned: [TEST] Verify Kanban persistence"));
        }
      }
    },
    20000
  );

  it(
    "enforces study-group membership gates, safe URL validation, and peer-feedback anti-abuse with isolated cleanup",
    async () => {
      const caller = createTestCaller();
      const db = await getDb();
      let createdGroupId: string | null = null;

      try {
        // Create isolated study group owned by demo-aarav
        const group = await caller.teamly.createStudyGroup({
          creatorStudentId: "demo-aarav",
          name: "[TEST] Isolated Security Study Pod",
          topicCategory: "System Design",
          description: "Temporary automated integration test study group.",
          weeklyTarget: "2 architecture drills per week",
          collaborationMode: "Remote",
        });
        createdGroupId = group.id;

        // Non-member cannot share resources before joining
        await expect(
          caller.teamly.addStudyResource({
            groupId: createdGroupId,
            authorStudentId: "demo-devika",
            title: "Unauthorized Link",
            resourceType: "article",
            urlOrContent: "https://example.com/guide",
          })
        ).rejects.toThrow(/Join this study group/i);

        // Join the study group as demo-devika
        const joined = await caller.teamly.joinOrLeaveStudyGroup({
          groupId: createdGroupId,
          studentId: "demo-devika",
        });
        expect(joined.joined).toBe(true);

        // Unsafe javascript: protocol must be rejected even for members
        await expect(
          caller.teamly.addStudyResource({
            groupId: createdGroupId,
            authorStudentId: "demo-devika",
            title: "Malicious Payload",
            resourceType: "article",
            urlOrContent: "javascript:alert(1)",
          })
        ).rejects.toThrow(/Unsafe URL protocol/i);

        // Safe https resource succeeds for member
        const res = await caller.teamly.addStudyResource({
          groupId: createdGroupId,
          authorStudentId: "demo-devika",
          title: "Distributed Systems Primer",
          resourceType: "article",
          urlOrContent: "https://example.com/distributed-systems",
        });
        expect(res.id).toBeTruthy();

        // Peer feedback anti-abuse: self-feedback and non-teammate feedback rejected
        await expect(
          caller.teamly.submitPeerFeedback({
            teamId: "team-ai-innovators",
            projectId: "proj-healthcare-ai",
            fromStudentId: "demo-aarav",
            toStudentId: "demo-aarav",
            technical: 5,
            collaboration: 5,
            communication: 5,
            reliability: 5,
            problemSolving: 5,
            comment: "Self praise should never be permitted.",
          })
        ).rejects.toThrow(/yourself/i);

        await expect(
          caller.teamly.submitPeerFeedback({
            teamId: "team-ai-innovators",
            projectId: "proj-healthcare-ai",
            fromStudentId: "demo-aarav",
            toStudentId: "demo-devika",
            technical: 4,
            collaboration: 4,
            communication: 4,
            reliability: 4,
            problemSolving: 4,
            comment: "Cross-team feedback must be rejected.",
          })
        ).rejects.toThrow(/teammates on the same project/i);
      } finally {
        if (db && createdGroupId) {
          await db.delete(studyResources).where(eq(studyResources.groupId, createdGroupId));
          await db.delete(studyGroupMembers).where(eq(studyGroupMembers.groupId, createdGroupId));
          await db.delete(studyGroups).where(eq(studyGroups.id, createdGroupId));
        }
      }
    },
    20000
  );
});
