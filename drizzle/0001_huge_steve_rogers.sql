CREATE TABLE `collaboration_profiles` (
	`studentId` varchar(64) NOT NULL,
	`displayName` varchar(120) NOT NULL,
	`handle` varchar(64) NOT NULL,
	`avatarColor` varchar(24) NOT NULL DEFAULT '#0891B2',
	`education` varchar(120) NOT NULL,
	`institution` varchar(160) NOT NULL,
	`courseBranch` varchar(120) NOT NULL DEFAULT 'Computer Science',
	`academicYear` varchar(64) NOT NULL DEFAULT '2nd Year',
	`city` varchar(80) NOT NULL DEFAULT '',
	`bio` text NOT NULL,
	`privateEmail` varchar(200) NOT NULL DEFAULT '',
	`privatePhone` varchar(40) NOT NULL DEFAULT '',
	`technicalSkills` json NOT NULL,
	`nonTechnicalSkills` json NOT NULL,
	`experienceLevel` enum('Beginner','Intermediate','Advanced') NOT NULL DEFAULT 'Intermediate',
	`preferredTeamSize` varchar(32) NOT NULL DEFAULT '3-5',
	`preferredCategories` json NOT NULL,
	`availableHoursPerWeek` int NOT NULL DEFAULT 10,
	`preferredWorkingDays` json NOT NULL,
	`collaborationMode` enum('Remote','Offline','Hybrid') NOT NULL DEFAULT 'Remote',
	`communicationLanguage` varchar(64) NOT NULL DEFAULT 'English',
	`leadershipPreference` enum('Lead','Co-Lead','Contributor','Flexible') NOT NULL DEFAULT 'Flexible',
	`preferredRoles` json NOT NULL,
	`careerGoalTitle` varchar(160) NOT NULL DEFAULT '',
	`learningObjectives` json NOT NULL,
	`githubUrl` varchar(255) NOT NULL DEFAULT '',
	`linkedinUrl` varchar(255) NOT NULL DEFAULT '',
	`completedProjectsCount` int NOT NULL DEFAULT 0,
	`hackathonsCount` int NOT NULL DEFAULT 0,
	`achievements` json NOT NULL,
	`certificates` json NOT NULL,
	`seekingTeam` boolean NOT NULL DEFAULT true,
	`visibilitySettings` json NOT NULL,
	`isDemo` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `collaboration_profiles_studentId` PRIMARY KEY(`studentId`)
);
--> statement-breakpoint
CREATE TABLE `hackathon_teams` (
	`id` varchar(64) NOT NULL,
	`teamId` varchar(64) NOT NULL,
	`projectId` varchar(64),
	`opportunityId` varchar(64),
	`hackathonName` varchar(180) NOT NULL,
	`organizer` varchar(160) NOT NULL,
	`eventDateIso` varchar(40) NOT NULL,
	`registrationDeadlineIso` varchar(40) NOT NULL,
	`eligibility` varchar(240) NOT NULL DEFAULT '',
	`teamSizeRequirement` varchar(64) NOT NULL DEFAULT '2-4 members',
	`problemStatement` text NOT NULL,
	`officialUrl` varchar(255) NOT NULL DEFAULT '',
	`verificationStatus` enum('verified','community_submitted','unverified') NOT NULL DEFAULT 'community_submitted',
	`recruitmentPost` text NOT NULL,
	`registrationProgress` enum('not_started','team_forming','registered','submitted') NOT NULL DEFAULT 'team_forming',
	`checklist` json NOT NULL,
	`isDemo` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `hackathon_teams_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `peer_feedback` (
	`id` varchar(64) NOT NULL,
	`projectId` varchar(64) NOT NULL,
	`teamId` varchar(64) NOT NULL,
	`fromStudentId` varchar(64) NOT NULL,
	`toStudentId` varchar(64) NOT NULL,
	`technical` int NOT NULL,
	`collaboration` int NOT NULL,
	`communication` int NOT NULL,
	`reliability` int NOT NULL,
	`problemSolving` int NOT NULL,
	`comment` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `peer_feedback_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `project_achievements` (
	`id` varchar(64) NOT NULL,
	`studentId` varchar(64) NOT NULL,
	`projectId` varchar(64) NOT NULL,
	`teamId` varchar(64) NOT NULL,
	`projectName` varchar(160) NOT NULL,
	`roleTitle` varchar(120) NOT NULL,
	`completedTasks` json NOT NULL,
	`approvedDeliverables` json NOT NULL,
	`demonstratedSkills` json NOT NULL,
	`recommendationText` text NOT NULL,
	`approvalStatus` enum('pending_review','approved','dismissed') NOT NULL DEFAULT 'pending_review',
	`syncedToCareerOS` boolean NOT NULL DEFAULT false,
	`syncedAtIso` varchar(40),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `project_achievements_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `project_milestones` (
	`id` varchar(64) NOT NULL,
	`projectId` varchar(64) NOT NULL,
	`title` varchar(160) NOT NULL,
	`description` text NOT NULL,
	`dueDateIso` varchar(40) NOT NULL,
	`completed` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `project_milestones_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `project_tasks` (
	`id` varchar(64) NOT NULL,
	`projectId` varchar(64) NOT NULL,
	`teamId` varchar(64) NOT NULL,
	`title` varchar(180) NOT NULL,
	`description` text NOT NULL,
	`assigneeStudentId` varchar(64),
	`priority` enum('low','medium','high','urgent') NOT NULL DEFAULT 'medium',
	`status` enum('backlog','todo','in_progress','in_review','completed') NOT NULL DEFAULT 'todo',
	`dueDateIso` varchar(40) NOT NULL,
	`estimatedHours` int NOT NULL DEFAULT 4,
	`tags` json NOT NULL,
	`dependencyTaskIds` json NOT NULL,
	`attachments` json NOT NULL,
	`position` int NOT NULL DEFAULT 0,
	`createdByStudentId` varchar(64) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `project_tasks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `saved_students` (
	`id` varchar(64) NOT NULL,
	`ownerStudentId` varchar(64) NOT NULL,
	`targetStudentId` varchar(64) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `saved_students_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_saved_students_pair` UNIQUE(`ownerStudentId`,`targetStudentId`)
);
--> statement-breakpoint
CREATE TABLE `study_challenges` (
	`id` varchar(64) NOT NULL,
	`groupId` varchar(64) NOT NULL,
	`title` varchar(160) NOT NULL,
	`description` text NOT NULL,
	`difficulty` enum('Beginner','Intermediate','Advanced') NOT NULL DEFAULT 'Intermediate',
	`dueDateIso` varchar(40) NOT NULL,
	`completedByStudentIds` json NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `study_challenges_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `study_group_members` (
	`id` varchar(64) NOT NULL,
	`groupId` varchar(64) NOT NULL,
	`studentId` varchar(64) NOT NULL,
	`role` varchar(48) NOT NULL DEFAULT 'Member',
	`weeklyProgressPct` int NOT NULL DEFAULT 0,
	`joinedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `study_group_members_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_study_group_member` UNIQUE(`groupId`,`studentId`)
);
--> statement-breakpoint
CREATE TABLE `study_groups` (
	`id` varchar(64) NOT NULL,
	`name` varchar(140) NOT NULL,
	`topicCategory` varchar(80) NOT NULL,
	`description` text NOT NULL,
	`weeklyTarget` varchar(180) NOT NULL,
	`collaborationMode` enum('Remote','Offline','Hybrid') NOT NULL DEFAULT 'Remote',
	`creatorStudentId` varchar(64) NOT NULL,
	`aiStudyPlan` json,
	`isDemo` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `study_groups_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `study_resources` (
	`id` varchar(64) NOT NULL,
	`groupId` varchar(64) NOT NULL,
	`authorStudentId` varchar(64) NOT NULL,
	`title` varchar(160) NOT NULL,
	`resourceType` enum('article','video','repo','notes','session') NOT NULL DEFAULT 'notes',
	`urlOrContent` text NOT NULL,
	`peerReviews` json NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `study_resources_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `task_comments` (
	`id` varchar(64) NOT NULL,
	`taskId` varchar(64) NOT NULL,
	`authorStudentId` varchar(64) NOT NULL,
	`content` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `task_comments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `team_activity_logs` (
	`id` varchar(64) NOT NULL,
	`teamId` varchar(64) NOT NULL,
	`projectId` varchar(64),
	`actorStudentId` varchar(64) NOT NULL,
	`actionType` varchar(64) NOT NULL,
	`summary` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `team_activity_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `team_ai_conversations` (
	`id` varchar(64) NOT NULL,
	`teamId` varchar(64) NOT NULL,
	`projectId` varchar(64),
	`messages` json NOT NULL,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `team_ai_conversations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `team_ai_reports` (
	`id` varchar(64) NOT NULL,
	`teamId` varchar(64) NOT NULL,
	`projectId` varchar(64),
	`reportType` varchar(48) NOT NULL DEFAULT 'weekly_report',
	`generatedByStudentId` varchar(64) NOT NULL,
	`provider` varchar(64) NOT NULL DEFAULT 'deterministic_fallback',
	`payload` json NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `team_ai_reports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `team_announcements` (
	`id` varchar(64) NOT NULL,
	`teamId` varchar(64) NOT NULL,
	`authorStudentId` varchar(64) NOT NULL,
	`title` varchar(160) NOT NULL,
	`content` text NOT NULL,
	`pinned` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `team_announcements_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `team_invitations` (
	`id` varchar(64) NOT NULL,
	`teamId` varchar(64) NOT NULL,
	`inviterStudentId` varchar(64) NOT NULL,
	`inviteeStudentId` varchar(64) NOT NULL,
	`proposedRole` varchar(80) NOT NULL DEFAULT 'Developer',
	`message` text NOT NULL,
	`status` enum('pending','accepted','rejected','cancelled') NOT NULL DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `team_invitations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `team_join_requests` (
	`id` varchar(64) NOT NULL,
	`teamId` varchar(64) NOT NULL,
	`applicantStudentId` varchar(64) NOT NULL,
	`desiredRole` varchar(80) NOT NULL DEFAULT 'Developer',
	`message` text NOT NULL,
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `team_join_requests_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `team_members` (
	`id` varchar(64) NOT NULL,
	`teamId` varchar(64) NOT NULL,
	`studentId` varchar(64) NOT NULL,
	`role` enum('Team Owner','Team Leader','Project Manager','Developer','Designer','Researcher','Documentation Lead','Contributor') NOT NULL DEFAULT 'Contributor',
	`specialtyTitle` varchar(120) NOT NULL DEFAULT 'Team Member',
	`customResponsibilities` json NOT NULL,
	`joinedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `team_members_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_team_member_pair` UNIQUE(`teamId`,`studentId`)
);
--> statement-breakpoint
CREATE TABLE `team_messages` (
	`id` varchar(64) NOT NULL,
	`teamId` varchar(64) NOT NULL,
	`channelName` varchar(64) NOT NULL DEFAULT 'general',
	`authorStudentId` varchar(64) NOT NULL,
	`parentMessageId` varchar(64),
	`content` text NOT NULL,
	`mentions` json NOT NULL,
	`reactions` json NOT NULL,
	`readByStudentIds` json NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `team_messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `team_notifications` (
	`id` varchar(64) NOT NULL,
	`recipientStudentId` varchar(64) NOT NULL,
	`teamId` varchar(64),
	`type` enum('invitation','join_approved','task_assigned','task_comment','milestone','announcement','project_status','career_sync') NOT NULL,
	`title` varchar(160) NOT NULL,
	`message` text NOT NULL,
	`linkRoute` varchar(160) NOT NULL DEFAULT '/teamly',
	`isRead` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `team_notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `team_projects` (
	`id` varchar(64) NOT NULL,
	`teamId` varchar(64) NOT NULL,
	`name` varchar(160) NOT NULL,
	`problemStatement` text NOT NULL,
	`proposedSolution` text NOT NULL,
	`category` varchar(80) NOT NULL,
	`techStack` json NOT NULL,
	`difficulty` enum('Beginner','Intermediate','Advanced') NOT NULL DEFAULT 'Intermediate',
	`expectedTimeline` varchar(80) NOT NULL DEFAULT '4 Weeks',
	`objectives` json NOT NULL,
	`deliverables` json NOT NULL,
	`status` enum('Planning','In Progress','Under Review','Completed','On Hold') NOT NULL DEFAULT 'Planning',
	`aiPlan` json,
	`isDemo` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `team_projects_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `teamly_meta` (
	`key` varchar(64) NOT NULL,
	`value` varchar(255) NOT NULL,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `teamly_meta_key` PRIMARY KEY(`key`)
);
--> statement-breakpoint
CREATE TABLE `teams` (
	`id` varchar(64) NOT NULL,
	`name` varchar(120) NOT NULL,
	`description` text NOT NULL,
	`avatarColor` varchar(24) NOT NULL DEFAULT '#0891B2',
	`category` varchar(80) NOT NULL,
	`objective` text NOT NULL,
	`requiredSkills` json NOT NULL,
	`preferredSize` int NOT NULL DEFAULT 4,
	`openPositions` json NOT NULL,
	`collaborationMode` enum('Remote','Offline','Hybrid') NOT NULL DEFAULT 'Remote',
	`availabilityRequirement` varchar(80) NOT NULL DEFAULT '8-12 hrs/week',
	`recruitmentStatus` enum('recruiting','full','closed') NOT NULL DEFAULT 'recruiting',
	`ownerStudentId` varchar(64) NOT NULL,
	`isHackathonTeam` boolean NOT NULL DEFAULT false,
	`isDemo` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `teams_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `idx_collab_profiles_seeking` ON `collaboration_profiles` (`seekingTeam`);--> statement-breakpoint
CREATE INDEX `idx_hackathon_teams_team` ON `hackathon_teams` (`teamId`);--> statement-breakpoint
CREATE INDEX `idx_peer_feedback_to` ON `peer_feedback` (`toStudentId`,`projectId`);--> statement-breakpoint
CREATE INDEX `idx_achievements_student` ON `project_achievements` (`studentId`);--> statement-breakpoint
CREATE INDEX `idx_project_milestones_proj` ON `project_milestones` (`projectId`);--> statement-breakpoint
CREATE INDEX `idx_tasks_project` ON `project_tasks` (`projectId`,`status`);--> statement-breakpoint
CREATE INDEX `idx_tasks_assignee` ON `project_tasks` (`assigneeStudentId`);--> statement-breakpoint
CREATE INDEX `idx_study_challenges_group` ON `study_challenges` (`groupId`);--> statement-breakpoint
CREATE INDEX `idx_study_resources_group` ON `study_resources` (`groupId`);--> statement-breakpoint
CREATE INDEX `idx_task_comments_task` ON `task_comments` (`taskId`);--> statement-breakpoint
CREATE INDEX `idx_team_activity_team` ON `team_activity_logs` (`teamId`);--> statement-breakpoint
CREATE INDEX `idx_team_ai_conv_team` ON `team_ai_conversations` (`teamId`);--> statement-breakpoint
CREATE INDEX `idx_team_ai_reports_team` ON `team_ai_reports` (`teamId`);--> statement-breakpoint
CREATE INDEX `idx_team_announcements_team` ON `team_announcements` (`teamId`);--> statement-breakpoint
CREATE INDEX `idx_invitations_invitee` ON `team_invitations` (`inviteeStudentId`,`status`);--> statement-breakpoint
CREATE INDEX `idx_join_requests_team` ON `team_join_requests` (`teamId`,`status`);--> statement-breakpoint
CREATE INDEX `idx_team_members_student` ON `team_members` (`studentId`);--> statement-breakpoint
CREATE INDEX `idx_team_messages_team` ON `team_messages` (`teamId`,`channelName`);--> statement-breakpoint
CREATE INDEX `idx_team_notifs_recipient` ON `team_notifications` (`recipientStudentId`,`isRead`);--> statement-breakpoint
CREATE INDEX `idx_team_projects_team` ON `team_projects` (`teamId`);--> statement-breakpoint
CREATE INDEX `idx_teams_status` ON `teams` (`recruitmentStatus`);