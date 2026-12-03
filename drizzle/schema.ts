import {
  boolean,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ============================================================================
// TEAMLY — Collaborative Execution Layer for CareerizOS
// ============================================================================

export const teamlyMeta = mysqlTable("teamly_meta", {
  key: varchar("key", { length: 64 }).primaryKey(),
  value: varchar("value", { length: 255 }).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// 1. Collaboration Profiles (reuses CareerizOS student accountId as studentId)
export const collaborationProfiles = mysqlTable(
  "collaboration_profiles",
  {
    studentId: varchar("studentId", { length: 64 }).primaryKey(),
    displayName: varchar("displayName", { length: 120 }).notNull(),
    handle: varchar("handle", { length: 64 }).notNull(),
    avatarColor: varchar("avatarColor", { length: 24 }).default("#0891B2").notNull(),
    education: varchar("education", { length: 120 }).notNull(),
    institution: varchar("institution", { length: 160 }).notNull(),
    courseBranch: varchar("courseBranch", { length: 120 }).default("Computer Science").notNull(),
    academicYear: varchar("academicYear", { length: 64 }).default("2nd Year").notNull(),
    city: varchar("city", { length: 80 }).default("").notNull(),
    bio: text("bio").notNull(),
    // Private fields never exposed without explicit visibility opt-in
    privateEmail: varchar("privateEmail", { length: 200 }).default("").notNull(),
    privatePhone: varchar("privatePhone", { length: 40 }).default("").notNull(),
    technicalSkills: json("technicalSkills").$type<
      Array<{
        name: string;
        category:
          | "language"
          | "framework"
          | "database"
          | "ai_ml"
          | "cloud"
          | "dev_tool"
          | "design_tool";
        level: "Beginner" | "Intermediate" | "Advanced";
        selfReported: boolean;
      }>
    >().notNull(),
    nonTechnicalSkills: json("nonTechnicalSkills").$type<
      Array<{
        name: string;
        level: "Beginner" | "Intermediate" | "Advanced";
      }>
    >().notNull(),
    experienceLevel: mysqlEnum("experienceLevel", ["Beginner", "Intermediate", "Advanced"])
      .default("Intermediate")
      .notNull(),
    preferredTeamSize: varchar("preferredTeamSize", { length: 32 }).default("3-5").notNull(),
    preferredCategories: json("preferredCategories").$type<string[]>().notNull(),
    availableHoursPerWeek: int("availableHoursPerWeek").default(10).notNull(),
    preferredWorkingDays: json("preferredWorkingDays").$type<string[]>().notNull(),
    collaborationMode: mysqlEnum("collaborationMode", ["Remote", "Offline", "Hybrid"])
      .default("Remote")
      .notNull(),
    communicationLanguage: varchar("communicationLanguage", { length: 64 })
      .default("English")
      .notNull(),
    leadershipPreference: mysqlEnum("leadershipPreference", [
      "Lead",
      "Co-Lead",
      "Contributor",
      "Flexible",
    ])
      .default("Flexible")
      .notNull(),
    preferredRoles: json("preferredRoles").$type<string[]>().notNull(),
    careerGoalTitle: varchar("careerGoalTitle", { length: 160 }).default("").notNull(),
    learningObjectives: json("learningObjectives").$type<string[]>().notNull(),
    githubUrl: varchar("githubUrl", { length: 255 }).default("").notNull(),
    linkedinUrl: varchar("linkedinUrl", { length: 255 }).default("").notNull(),
    completedProjectsCount: int("completedProjectsCount").default(0).notNull(),
    hackathonsCount: int("hackathonsCount").default(0).notNull(),
    achievements: json("achievements").$type<string[]>().notNull(),
    certificates: json("certificates").$type<string[]>().notNull(),
    seekingTeam: boolean("seekingTeam").default(true).notNull(),
    visibilitySettings: json("visibilitySettings")
      .$type<{
        showCity: boolean;
        showInstitution: boolean;
        showPortfolioLinks: boolean;
        showAvailability: boolean;
        discoverable: boolean;
      }>()
      .notNull(),
    isDemo: boolean("isDemo").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("idx_collab_profiles_seeking").on(table.seekingTeam)]
);

export const savedStudents = mysqlTable(
  "saved_students",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    ownerStudentId: varchar("ownerStudentId", { length: 64 }).notNull(),
    targetStudentId: varchar("targetStudentId", { length: 64 }).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [
    uniqueIndex("uq_saved_students_pair").on(table.ownerStudentId, table.targetStudentId),
  ]
);

// 2. Team Management
export const teams = mysqlTable(
  "teams",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    description: text("description").notNull(),
    avatarColor: varchar("avatarColor", { length: 24 }).default("#0891B2").notNull(),
    category: varchar("category", { length: 80 }).notNull(),
    objective: text("objective").notNull(),
    requiredSkills: json("requiredSkills").$type<string[]>().notNull(),
    preferredSize: int("preferredSize").default(4).notNull(),
    openPositions: json("openPositions").$type<string[]>().notNull(),
    collaborationMode: mysqlEnum("collaborationMode", ["Remote", "Offline", "Hybrid"])
      .default("Remote")
      .notNull(),
    availabilityRequirement: varchar("availabilityRequirement", { length: 80 })
      .default("8-12 hrs/week")
      .notNull(),
    recruitmentStatus: mysqlEnum("recruitmentStatus", ["recruiting", "full", "closed"])
      .default("recruiting")
      .notNull(),
    ownerStudentId: varchar("ownerStudentId", { length: 64 }).notNull(),
    isHackathonTeam: boolean("isHackathonTeam").default(false).notNull(),
    isDemo: boolean("isDemo").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("idx_teams_status").on(table.recruitmentStatus)]
);

export const teamMembers = mysqlTable(
  "team_members",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    teamId: varchar("teamId", { length: 64 }).notNull(),
    studentId: varchar("studentId", { length: 64 }).notNull(),
    role: mysqlEnum("role", [
      "Team Owner",
      "Team Leader",
      "Project Manager",
      "Developer",
      "Designer",
      "Researcher",
      "Documentation Lead",
      "Contributor",
    ])
      .default("Contributor")
      .notNull(),
    specialtyTitle: varchar("specialtyTitle", { length: 120 }).default("Team Member").notNull(),
    customResponsibilities: json("customResponsibilities").$type<string[]>().notNull(),
    joinedAt: timestamp("joinedAt").defaultNow().notNull(),
  },
  table => [
    uniqueIndex("uq_team_member_pair").on(table.teamId, table.studentId),
    index("idx_team_members_student").on(table.studentId),
  ]
);

export const teamInvitations = mysqlTable(
  "team_invitations",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    teamId: varchar("teamId", { length: 64 }).notNull(),
    inviterStudentId: varchar("inviterStudentId", { length: 64 }).notNull(),
    inviteeStudentId: varchar("inviteeStudentId", { length: 64 }).notNull(),
    proposedRole: varchar("proposedRole", { length: 80 }).default("Developer").notNull(),
    message: text("message").notNull(),
    status: mysqlEnum("status", ["pending", "accepted", "rejected", "cancelled"])
      .default("pending")
      .notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("idx_invitations_invitee").on(table.inviteeStudentId, table.status)]
);

export const teamJoinRequests = mysqlTable(
  "team_join_requests",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    teamId: varchar("teamId", { length: 64 }).notNull(),
    applicantStudentId: varchar("applicantStudentId", { length: 64 }).notNull(),
    desiredRole: varchar("desiredRole", { length: 80 }).default("Developer").notNull(),
    message: text("message").notNull(),
    status: mysqlEnum("status", ["pending", "approved", "rejected"])
      .default("pending")
      .notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("idx_join_requests_team").on(table.teamId, table.status)]
);

// 3. Collaborative Projects & Smart Task Management
export const teamProjects = mysqlTable(
  "team_projects",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    teamId: varchar("teamId", { length: 64 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    problemStatement: text("problemStatement").notNull(),
    proposedSolution: text("proposedSolution").notNull(),
    category: varchar("category", { length: 80 }).notNull(),
    techStack: json("techStack").$type<string[]>().notNull(),
    difficulty: mysqlEnum("difficulty", ["Beginner", "Intermediate", "Advanced"])
      .default("Intermediate")
      .notNull(),
    expectedTimeline: varchar("expectedTimeline", { length: 80 }).default("4 Weeks").notNull(),
    objectives: json("objectives").$type<string[]>().notNull(),
    deliverables: json("deliverables").$type<string[]>().notNull(),
    status: mysqlEnum("status", [
      "Planning",
      "In Progress",
      "Under Review",
      "Completed",
      "On Hold",
    ])
      .default("Planning")
      .notNull(),
    aiPlan: json("aiPlan").$type<{
      overview: string;
      problemAnalysis: string;
      proposedArchitecture: string;
      technologyRecommendations: string[];
      featureBreakdown: Array<{ feature: string; priority: string; summary: string }>;
      developmentPhases: Array<{ phase: string; duration: string; focus: string }>;
      taskDistribution: Array<{
        memberStudentId?: string;
        role: string;
        responsibilities: string[];
        suggestedTasks: Array<{ title: string; priority: "low" | "medium" | "high" | "urgent"; estimatedHours: number }>;
      }>;
      milestones: Array<{ title: string; targetWeek: string; deliverable: string }>;
      testingStrategy: string;
      deploymentStrategy: string;
      generatedAtIso: string;
      provider: string;
    } | null>(),
    isDemo: boolean("isDemo").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("idx_team_projects_team").on(table.teamId)]
);

export const projectMilestones = mysqlTable(
  "project_milestones",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    projectId: varchar("projectId", { length: 64 }).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    description: text("description").notNull(),
    dueDateIso: varchar("dueDateIso", { length: 40 }).notNull(),
    completed: boolean("completed").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("idx_project_milestones_proj").on(table.projectId)]
);

export const projectTasks = mysqlTable(
  "project_tasks",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    projectId: varchar("projectId", { length: 64 }).notNull(),
    teamId: varchar("teamId", { length: 64 }).notNull(),
    title: varchar("title", { length: 180 }).notNull(),
    description: text("description").notNull(),
    assigneeStudentId: varchar("assigneeStudentId", { length: 64 }),
    priority: mysqlEnum("priority", ["low", "medium", "high", "urgent"])
      .default("medium")
      .notNull(),
    status: mysqlEnum("status", ["backlog", "todo", "in_progress", "in_review", "completed"])
      .default("todo")
      .notNull(),
    dueDateIso: varchar("dueDateIso", { length: 40 }).notNull(),
    estimatedHours: int("estimatedHours").default(4).notNull(),
    tags: json("tags").$type<string[]>().notNull(),
    dependencyTaskIds: json("dependencyTaskIds").$type<string[]>().notNull(),
    attachments: json("attachments").$type<Array<{ name: string; url: string }>>().notNull(),
    position: int("position").default(0).notNull(),
    createdByStudentId: varchar("createdByStudentId", { length: 64 }).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("idx_tasks_project").on(table.projectId, table.status),
    index("idx_tasks_assignee").on(table.assigneeStudentId),
  ]
);

export const taskComments = mysqlTable(
  "task_comments",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    taskId: varchar("taskId", { length: 64 }).notNull(),
    authorStudentId: varchar("authorStudentId", { length: 64 }).notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("idx_task_comments_task").on(table.taskId)]
);

// 4. Communication & Notifications
export const teamMessages = mysqlTable(
  "team_messages",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    teamId: varchar("teamId", { length: 64 }).notNull(),
    channelName: varchar("channelName", { length: 64 }).default("general").notNull(),
    authorStudentId: varchar("authorStudentId", { length: 64 }).notNull(),
    parentMessageId: varchar("parentMessageId", { length: 64 }),
    content: text("content").notNull(),
    mentions: json("mentions").$type<string[]>().notNull(),
    reactions: json("reactions").$type<Record<string, string[]>>().notNull(),
    readByStudentIds: json("readByStudentIds").$type<string[]>().notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("idx_team_messages_team").on(table.teamId, table.channelName)]
);

export const teamAnnouncements = mysqlTable(
  "team_announcements",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    teamId: varchar("teamId", { length: 64 }).notNull(),
    authorStudentId: varchar("authorStudentId", { length: 64 }).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    content: text("content").notNull(),
    pinned: boolean("pinned").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("idx_team_announcements_team").on(table.teamId)]
);

export const teamNotifications = mysqlTable(
  "team_notifications",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    recipientStudentId: varchar("recipientStudentId", { length: 64 }).notNull(),
    teamId: varchar("teamId", { length: 64 }),
    type: mysqlEnum("type", [
      "invitation",
      "join_approved",
      "task_assigned",
      "task_comment",
      "milestone",
      "announcement",
      "project_status",
      "career_sync",
    ]).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    message: text("message").notNull(),
    linkRoute: varchar("linkRoute", { length: 160 }).default("/teamly").notNull(),
    isRead: boolean("isRead").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("idx_team_notifs_recipient").on(table.recipientStudentId, table.isRead)]
);

export const teamActivityLogs = mysqlTable(
  "team_activity_logs",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    teamId: varchar("teamId", { length: 64 }).notNull(),
    projectId: varchar("projectId", { length: 64 }),
    actorStudentId: varchar("actorStudentId", { length: 64 }).notNull(),
    actionType: varchar("actionType", { length: 64 }).notNull(),
    summary: text("summary").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("idx_team_activity_team").on(table.teamId)]
);

// 5. Hackathon Team Formation
export const hackathonTeams = mysqlTable(
  "hackathon_teams",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    teamId: varchar("teamId", { length: 64 }).notNull(),
    projectId: varchar("projectId", { length: 64 }),
    opportunityId: varchar("opportunityId", { length: 64 }),
    hackathonName: varchar("hackathonName", { length: 180 }).notNull(),
    organizer: varchar("organizer", { length: 160 }).notNull(),
    eventDateIso: varchar("eventDateIso", { length: 40 }).notNull(),
    registrationDeadlineIso: varchar("registrationDeadlineIso", { length: 40 }).notNull(),
    eligibility: varchar("eligibility", { length: 240 }).default("").notNull(),
    teamSizeRequirement: varchar("teamSizeRequirement", { length: 64 }).default("2-4 members").notNull(),
    problemStatement: text("problemStatement").notNull(),
    officialUrl: varchar("officialUrl", { length: 255 }).default("").notNull(),
    verificationStatus: mysqlEnum("verificationStatus", [
      "verified",
      "community_submitted",
      "unverified",
    ])
      .default("community_submitted")
      .notNull(),
    recruitmentPost: text("recruitmentPost").notNull(),
    registrationProgress: mysqlEnum("registrationProgress", [
      "not_started",
      "team_forming",
      "registered",
      "submitted",
    ])
      .default("team_forming")
      .notNull(),
    checklist: json("checklist")
      .$type<Array<{ key: string; label: string; completed: boolean }>>()
      .notNull(),
    isDemo: boolean("isDemo").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("idx_hackathon_teams_team").on(table.teamId)]
);

// 6. Collaborative Learning & Study Groups
export const studyGroups = mysqlTable("study_groups", {
  id: varchar("id", { length: 64 }).primaryKey(),
  name: varchar("name", { length: 140 }).notNull(),
  topicCategory: varchar("topicCategory", { length: 80 }).notNull(),
  description: text("description").notNull(),
  weeklyTarget: varchar("weeklyTarget", { length: 180 }).notNull(),
  collaborationMode: mysqlEnum("collaborationMode", ["Remote", "Offline", "Hybrid"])
    .default("Remote")
    .notNull(),
  creatorStudentId: varchar("creatorStudentId", { length: 64 }).notNull(),
  aiStudyPlan: json("aiStudyPlan").$type<{
    weeklyPlan: Array<{ week: string; topic: string; tasks: string[] }>;
    practiceChallenges: string[];
    revisionSchedule: string[];
    generatedAtIso: string;
    provider: string;
  } | null>(),
  isDemo: boolean("isDemo").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const studyGroupMembers = mysqlTable(
  "study_group_members",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    groupId: varchar("groupId", { length: 64 }).notNull(),
    studentId: varchar("studentId", { length: 64 }).notNull(),
    role: varchar("role", { length: 48 }).default("Member").notNull(),
    weeklyProgressPct: int("weeklyProgressPct").default(0).notNull(),
    joinedAt: timestamp("joinedAt").defaultNow().notNull(),
  },
  table => [uniqueIndex("uq_study_group_member").on(table.groupId, table.studentId)]
);

export const studyChallenges = mysqlTable(
  "study_challenges",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    groupId: varchar("groupId", { length: 64 }).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    description: text("description").notNull(),
    difficulty: mysqlEnum("difficulty", ["Beginner", "Intermediate", "Advanced"])
      .default("Intermediate")
      .notNull(),
    dueDateIso: varchar("dueDateIso", { length: 40 }).notNull(),
    completedByStudentIds: json("completedByStudentIds").$type<string[]>().notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("idx_study_challenges_group").on(table.groupId)]
);

export const studyResources = mysqlTable(
  "study_resources",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    groupId: varchar("groupId", { length: 64 }).notNull(),
    authorStudentId: varchar("authorStudentId", { length: 64 }).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    resourceType: mysqlEnum("resourceType", ["article", "video", "repo", "notes", "session"])
      .default("notes")
      .notNull(),
    urlOrContent: text("urlOrContent").notNull(),
    peerReviews: json("peerReviews")
      .$type<Array<{ authorStudentId: string; authorName: string; note: string; createdAtIso: string }>>()
      .notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("idx_study_resources_group").on(table.groupId)]
);

// 7. Contributions, Peer Feedback & CareerizOS Career Sync
export const peerFeedback = mysqlTable(
  "peer_feedback",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    projectId: varchar("projectId", { length: 64 }).notNull(),
    teamId: varchar("teamId", { length: 64 }).notNull(),
    fromStudentId: varchar("fromStudentId", { length: 64 }).notNull(),
    toStudentId: varchar("toStudentId", { length: 64 }).notNull(),
    technical: int("technical").notNull(),
    collaboration: int("collaboration").notNull(),
    communication: int("communication").notNull(),
    reliability: int("reliability").notNull(),
    problemSolving: int("problemSolving").notNull(),
    comment: text("comment").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("idx_peer_feedback_to").on(table.toStudentId, table.projectId)]
);

export const projectAchievements = mysqlTable(
  "project_achievements",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    studentId: varchar("studentId", { length: 64 }).notNull(),
    projectId: varchar("projectId", { length: 64 }).notNull(),
    teamId: varchar("teamId", { length: 64 }).notNull(),
    projectName: varchar("projectName", { length: 160 }).notNull(),
    roleTitle: varchar("roleTitle", { length: 120 }).notNull(),
    completedTasks: json("completedTasks").$type<string[]>().notNull(),
    approvedDeliverables: json("approvedDeliverables").$type<string[]>().notNull(),
    demonstratedSkills: json("demonstratedSkills").$type<string[]>().notNull(),
    recommendationText: text("recommendationText").notNull(),
    approvalStatus: mysqlEnum("approvalStatus", ["pending_review", "approved", "dismissed"])
      .default("pending_review")
      .notNull(),
    syncedToCareerOS: boolean("syncedToCareerOS").default(false).notNull(),
    syncedAtIso: varchar("syncedAtIso", { length: 40 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("idx_achievements_student").on(table.studentId)]
);

// 8. Team AI Agent Conversations & Weekly Reports
export const teamAiConversations = mysqlTable(
  "team_ai_conversations",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    teamId: varchar("teamId", { length: 64 }).notNull(),
    projectId: varchar("projectId", { length: 64 }),
    messages: json("messages")
      .$type<
        Array<{
          id: string;
          role: "user" | "assistant";
          authorName?: string;
          content: string;
          reasoning?: string;
          provider?: string;
          timestampIso: string;
          proposedAction?: {
            id: string;
            type: "create_tasks" | "draft_announcement" | "create_milestone";
            label: string;
            summary: string;
            payload: Record<string, unknown>;
            status: "pending_confirmation" | "applied" | "dismissed";
          };
        }>
      >()
      .notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("idx_team_ai_conv_team").on(table.teamId)]
);

export const teamAiReports = mysqlTable(
  "team_ai_reports",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    teamId: varchar("teamId", { length: 64 }).notNull(),
    projectId: varchar("projectId", { length: 64 }),
    reportType: varchar("reportType", { length: 48 }).default("weekly_report").notNull(),
    generatedByStudentId: varchar("generatedByStudentId", { length: 64 }).notNull(),
    provider: varchar("provider", { length: 64 }).default("deterministic_fallback").notNull(),
    payload: json("payload")
      .$type<{
        weekLabel: string;
        executiveSummary: string;
        completedTasks: string[];
        pendingTasks: string[];
        upcomingDeadlines: Array<{ title: string; dueDateIso: string; owner: string }>;
        currentBlockers: string[];
        teamWorkload: Array<{ memberName: string; activeTasks: number; estimatedHours: number; status: string }>;
        milestoneProgressPct: number;
        recommendedNextActions: string[];
      }>()
      .notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("idx_team_ai_reports_team").on(table.teamId)]
);
