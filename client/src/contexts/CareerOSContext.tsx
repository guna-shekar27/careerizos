import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  buildAccountSnapshot,
  computeReadiness,
  computeSkillGaps,
  type AISettings,
  type AccountProfile,
  type AccountSnapshot,
  type AgentAction,
  type AgentMessage,
  type ApplicationStage,
  type CapstoneProject,
  type CareerPath,
  type EducationStage,
  type IdentityPack,
  type InterviewTurn,
  type NotificationItem,
  type OpportunityItem,
  type ProjectStatus,
  type ReadinessBreakdown,
  type RoadmapMilestone,
  type RoleOpportunity,
  type ScheduleBlock,
  type SkillGapResult,
  type SkillItem,
  type StudyTopic,
  type VaultItem,
  type WeeklyActionPlan,
  type WorkspaceState,
} from "@shared/careeros";
import {
  createCustomAccount,
  createSeedAccountByPreset,
} from "@/data/seedAccounts";
import {
  createDefaultWorkspace,
  hydrateWorkspace,
  parseImportedJson,
  persistWorkspace,
} from "@/lib/storage";

interface CareerOSContextValue {
  workspace: WorkspaceState;
  activeAccount: AccountProfile;
  snapshot: AccountSnapshot;
  readiness: ReadinessBreakdown;
  skillGaps: SkillGapResult[];
  unreadNotificationsCount: number;
  copilotOpen: boolean;
  setCopilotOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;

  // Account & Workspace management
  switchAccount: (accountId: string) => void;
  enterGuestMode: () => void;
  exitGuestMode: (accountId?: string) => void;
  createAccount: (input: {
    name: string;
    email: string;
    handle: string;
    stage: EducationStage;
    institution?: string;
    goalTitle?: string;
    pin?: string;
    avatarColor?: string;
    interests?: string[];
  }) => AccountProfile;
  updateActiveAccountProfile: (
    patch: Partial<
      Pick<
        AccountProfile,
        | "name"
        | "handle"
        | "email"
        | "stage"
        | "institution"
        | "bio"
        | "interests"
        | "favoriteSubjects"
        | "strengths"
        | "workStyle"
        | "avatarColor"
        | "themePreference"
        | "pin"
      >
    >
  ) => void;
  deleteAccount: (accountId: string) => void;
  resetAccount: (accountId: string) => void;
  resetEntireWorkspace: () => void;
  importJsonData: (rawJson: string) => { ok: boolean; message: string };
  simulateCorruptionRecoveryTest: () => void;

  // Module 2: Discover Career
  setDiscoveredCareers: (careers: CareerPath[]) => void;
  setActiveCareerGoal: (career: CareerPath) => void;

  // Module 3: Dynamic Roadmap
  toggleMilestone: (milestoneId: string) => void;
  addMilestone: (milestone: Omit<RoadmapMilestone, "id" | "completed">) => void;
  updateMilestone: (
    milestoneId: string,
    patch: Partial<Pick<RoadmapMilestone, "title" | "description" | "timeline" | "phase" | "priority" | "deliverable" | "linkedSkill">>
  ) => void;
  deleteMilestone: (milestoneId: string) => void;
  replaceRoadmap: (milestones: RoadmapMilestone[], targetAccountId?: string) => void;

  // Module 4: Learn & Upskill
  upsertSkill: (skill: SkillItem) => void;
  removeSkill: (skillName: string) => void;
  toggleStudyTopicCompleted: (topicId: string) => void;
  recordStudyQuizResult: (topicId: string, scorePct: number) => void;
  addStudyTopic: (topic: StudyTopic) => void;
  replaceStudyPlan: (topics: StudyTopic[]) => void;

  // Module 5: Build & Showcase Studio
  updateProjectStatus: (projectId: string, status: ProjectStatus) => void;
  toggleProjectMilestone: (projectId: string, milestoneId: string) => void;
  updateProjectReadme: (projectId: string, readme: string, repoUrl?: string) => void;
  addCapstoneProject: (project: CapstoneProject) => void;

  // Module 6: Opportunities Radar
  toggleOpportunityReminder: (opportunityId: string) => void;
  addCustomOpportunity: (opp: Omit<OpportunityItem, "id" | "savedReminder">) => void;

  // Module 7: Professional Identity
  updateIdentityPack: (identity: IdentityPack) => void;

  // Module 8: Internships & Jobs Matcher
  updateRolePipeline: (roleId: string, stage: ApplicationStage, notes?: string) => void;
  addCustomRole: (role: Omit<RoleOpportunity, "id">) => void;

  // Module 9: AI Career Agent & Weekly Plan
  appendAgentMessages: (messages: AgentMessage[], targetAccountId?: string) => void;
  clearAgentChat: () => void;
  executeAgentAction: (messageId: string, action: AgentAction) => void;
  setWeeklyPlan: (plan: WeeklyActionPlan, targetAccountId?: string) => void;
  syncWeeklyPlanToSchedule: () => void;

  // Module 10: Mock Interview
  addInterviewTurn: (turn: InterviewTurn, targetAccountId?: string) => void;
  clearInterviewHistory: () => void;

  // Module 12: Notifications & Weekly Schedule
  markNotificationRead: (id: string, read?: boolean) => void;
  markAllNotificationsRead: () => void;
  snoozeNotification: (id: string, days: number) => void;
  dismissNotification: (id: string) => void;
  addNotification: (n: Omit<NotificationItem, "id" | "createdAtIso" | "read">) => void;
  addScheduleBlock: (block: Omit<ScheduleBlock, "id" | "completed">) => void;
  toggleScheduleBlock: (id: string) => void;
  deleteScheduleBlock: (id: string) => void;

  // Module 13: Saved Vault
  toggleVaultItem: (item: Omit<VaultItem, "id" | "savedAtIso">) => boolean;
  updateVaultNote: (vaultId: string, note: string) => void;
  removeVaultItem: (vaultId: string) => void;
  isSavedInVault: (kind: VaultItem["kind"], refId: string) => boolean;

  // Module 14: Settings
  updateAISettings: (patch: Partial<AISettings>) => void;
}

const CareerOSContext = createContext<CareerOSContextValue | null>(null);

export function CareerOSProvider({ children }: { children: React.ReactNode }) {
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => {
    const res = hydrateWorkspace();
    return res.state;
  });
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Sync to localStorage whenever workspace changes
  useEffect(() => {
    persistWorkspace(workspace);
  }, [workspace]);

  const activeAccount = useMemo(() => {
    return (
      workspace.accounts.find(a => a.id === workspace.activeAccountId) ??
      workspace.accounts[0]
    );
  }, [workspace]);

  // Sync dark/light class with active account theme preference
  useEffect(() => {
    const root = document.documentElement;
    if (activeAccount.themePreference === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [activeAccount.themePreference]);

  // Global Cmd/Ctrl + K shortcut for Quick Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(prev => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const readiness = useMemo(() => computeReadiness(activeAccount), [activeAccount]);
  const skillGaps = useMemo(() => computeSkillGaps(activeAccount), [activeAccount]);
  const snapshot = useMemo(() => buildAccountSnapshot(activeAccount), [activeAccount]);

  const unreadNotificationsCount = useMemo(() => {
    const now = Date.now();
    return activeAccount.notifications.filter(n => {
      if (n.read) return false;
      if (n.snoozedUntilIso && new Date(n.snoozedUntilIso).getTime() > now) return false;
      return true;
    }).length;
  }, [activeAccount.notifications]);

  const mutateActiveAccount = useCallback(
    (updater: (acc: AccountProfile) => AccountProfile, targetAccountId?: string) => {
      setWorkspace(prev => {
        const targetId = targetAccountId ?? prev.activeAccountId;
        return {
        ...prev,
        accounts: prev.accounts.map(acc =>
          acc.id === targetId
            ? { ...updater(acc), updatedAtIso: new Date().toISOString() }
            : acc
        ),
        };
      });
    },
    []
  );

  // ---------- Account Management ----------
  const switchAccount = useCallback((accountId: string) => {
    setWorkspace(prev => {
      const target = prev.accounts.find(a => a.id === accountId);
      if (!target) return prev;
      toast.success(`Switched workspace to ${target.name}`);
      return { ...prev, activeAccountId: target.id, guestMode: false };
    });
  }, []);

  const enterGuestMode = useCallback(() => {
    setWorkspace(prev => {
      const nonPinFallback = prev.accounts.find(a => !a.pin) ?? prev.accounts[0];
      return {
        ...prev,
        guestMode: true,
        activeAccountId: nonPinFallback?.id ?? prev.activeAccountId,
      };
    });
    toast.info("Switched to Guest / Account Switcher mode — pick any account anytime.");
  }, []);

  const exitGuestMode = useCallback((accountId?: string) => {
    setWorkspace(prev => ({
      ...prev,
      guestMode: false,
      activeAccountId: accountId && prev.accounts.some(a => a.id === accountId)
        ? accountId
        : prev.activeAccountId,
    }));
  }, []);

  const createAccount = useCallback(
    (input: Parameters<CareerOSContextValue["createAccount"]>[0]) => {
      const fresh = createCustomAccount(input);
      setWorkspace(prev => ({
        ...prev,
        accounts: [...prev.accounts, fresh],
        activeAccountId: fresh.id,
        guestMode: false,
      }));
      toast.success(`Created account "${fresh.name}" and switched to workspace.`);
      return fresh;
    },
    []
  );

  const updateActiveAccountProfile = useCallback<
    CareerOSContextValue["updateActiveAccountProfile"]
  >(
    patch => {
      mutateActiveAccount(acc => ({ ...acc, ...patch }));
    },
    [mutateActiveAccount]
  );

  const deleteAccount = useCallback((accountId: string) => {
    setWorkspace(prev => {
      const target = prev.accounts.find(a => a.id === accountId);
      if (!target) return prev;
      if (prev.accounts.length <= 1) {
        toast.error("Cannot delete the only remaining account.");
        return prev;
      }
      const nextAccounts = prev.accounts.filter(a => a.id !== accountId);
      const nextActive =
        prev.activeAccountId === accountId ? nextAccounts[0].id : prev.activeAccountId;
      toast.success(`Deleted account "${target.name}".`);
      return { ...prev, accounts: nextAccounts, activeAccountId: nextActive };
    });
  }, []);

  const resetAccount = useCallback((accountId: string) => {
    setWorkspace(prev => {
      const target = prev.accounts.find(a => a.id === accountId);
      if (!target) return prev;
      const replacement = target.presetKey
        ? createSeedAccountByPreset(target.presetKey)
        : createCustomAccount({
            name: target.name,
            email: target.email,
            handle: target.handle,
            stage: target.stage,
            institution: target.institution,
            goalTitle: target.activeCareerGoal.title,
            pin: target.pin,
            avatarColor: target.avatarColor,
            interests: target.interests,
          });
      // Preserve ID so active pointer remains stable
      replacement.id = target.id;
      toast.success(`Reset "${target.name}" to clean defaults.`);
      return {
        ...prev,
        accounts: prev.accounts.map(a => (a.id === accountId ? replacement : a)),
      };
    });
  }, []);

  const resetEntireWorkspace = useCallback(() => {
    const fresh = createDefaultWorkspace();
    setWorkspace(fresh);
    toast.success("Workspace restored to clean factory defaults.");
  }, []);

  const importJsonData = useCallback((rawJson: string) => {
    const parsed = parseImportedJson(rawJson);
    if (parsed.kind === "error") {
      return { ok: false, message: parsed.error };
    }
    if (parsed.kind === "workspace") {
      const normalized = { ...parsed.workspace };
      if (!normalized.accounts.some(a => a.id === normalized.activeAccountId)) {
        normalized.activeAccountId = normalized.accounts[0].id;
      }
      setWorkspace(normalized);
      toast.success(`Imported full workspace (${parsed.workspace.accounts.length} accounts).`);
      return { ok: true, message: `Imported ${parsed.workspace.accounts.length} accounts.` };
    }
    const imported = parsed.account;
    setWorkspace(prev => {
      const exists = prev.accounts.some(a => a.id === imported.id);
      const nextAccounts = exists
        ? prev.accounts.map(a => (a.id === imported.id ? imported : a))
        : [...prev.accounts, imported];
      return {
        ...prev,
        accounts: nextAccounts,
        activeAccountId: imported.id,
        guestMode: false,
      };
    });
    toast.success(`Imported account "${imported.name}".`);
    return { ok: true, message: `Imported account "${imported.name}".` };
  }, []);

  const simulateCorruptionRecoveryTest = useCallback(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("careeros_workspace_v1", "{corrupted_json_test::");
    const recovered = hydrateWorkspace();
    setWorkspace(recovered.state);
    toast.warning("Simulated corrupted storage — automatic schema recovery succeeded cleanly!");
  }, []);

  // ---------- Module 2: Discover Career ----------
  const setDiscoveredCareers = useCallback(
    (careers: CareerPath[]) => {
      mutateActiveAccount(acc => ({ ...acc, discoveredCareers: careers }));
    },
    [mutateActiveAccount]
  );

  const setActiveCareerGoal = useCallback(
    (career: CareerPath) => {
      mutateActiveAccount(acc => {
        const hasCareer = acc.discoveredCareers.some(c => c.id === career.id);
        const now = new Date().toISOString();
        const isGoalChanged = acc.activeCareerGoal.id !== career.id;
        const reqSkills = career.requiredSkills;
        const retargetedRoadmap: RoadmapMilestone[] = isGoalChanged
          ? [
              {
                id: `rm-goal-st-1-${Date.now()}`,
                phase: "short_term",
                title: `Master core fundamentals of ${reqSkills[0]?.name ?? career.title}`,
                description: `Complete structured drills and document verifiable proof aligned to ${career.title}.`,
                timeline: "Weeks 1–3",
                priority: "high",
                completed: false,
                linkedSkill: reqSkills[0]?.name,
                deliverable: "Verified exercise notes & knowledge check >= 80%",
              },
              {
                id: `rm-goal-st-2-${Date.now()}`,
                phase: "short_term",
                title: `Close primary gap in ${reqSkills[1]?.name ?? "Applied Problem Solving"}`,
                description: `Ship a focused mini-artifact demonstrating ${reqSkills[1]?.name ?? career.streamOrTrack} proficiency.`,
                timeline: "Weeks 4–6",
                priority: "high",
                completed: false,
                linkedSkill: reqSkills[1]?.name,
                deliverable: "Public GitHub repo or portfolio write-up",
              },
              {
                id: `rm-goal-mt-1-${Date.now()}`,
                phase: "mid_term",
                title: `Build flagship capstone aligned to ${career.title}`,
                description: `Combine ${reqSkills.slice(0, 3).map(s => s.name).join(", ")} into an evaluated portfolio build.`,
                timeline: "Months 2–4",
                priority: "high",
                completed: false,
                linkedSkill: reqSkills[0]?.name,
                deliverable: "Deployed demo + architecture README",
              },
              {
                id: `rm-goal-mt-2-${Date.now()}`,
                phase: "mid_term",
                title: `Complete 3 mock interviews for ${career.title}`,
                description: `Practice role-specific technical and behavioral questions in the Interview Simulator.`,
                timeline: "Months 4–5",
                priority: "medium",
                completed: false,
                deliverable: "Average mock interview rubric >= 78%",
              },
              {
                id: `rm-goal-lt-1-${Date.now()}`,
                phase: "long_term",
                title: `Apply to curated ${career.streamOrTrack} opportunities & roles`,
                description: `Leverage evidence-backed resume summary and completed projects across tracked pipelines.`,
                timeline: "Months 6–12",
                priority: "medium",
                completed: false,
                deliverable: "Active applications + verified portfolio showcase",
              },
            ]
          : acc.roadmap;
        const retargetedStudy: StudyTopic[] = isGoalChanged
          ? reqSkills.slice(0, 3).map((sk, idx) => ({
              id: `study-goal-${Date.now()}-${idx}`,
              skillName: sk.name,
              title: `${sk.name} Core Practice Sprint (${career.title})`,
              cadence: idx === 0 ? "daily" : "weekly",
              estimatedHours: 4 + idx * 2,
              summary: `Structured study block closing your gap toward ${sk.targetLevel}% target mastery in ${sk.name}.`,
              practiceTask: `Complete 3 practical exercises in ${sk.name} and record notes or code proof.`,
              resources: [`Official ${sk.name} documentation & interactive lab`],
              completed: false,
              quizPassed: false,
              quiz: [
                {
                  id: `q-goal-${idx}-1`,
                  question: `Why is ${sk.name} prioritized (${sk.priority}) for ${career.title}?`,
                  options: [
                    `It directly supports core deliverables required for ${career.title} readiness.`,
                    "It is optional trivia unrelated to role execution.",
                    "It replaces the need for portfolio proof.",
                  ],
                  correctIndex: 0,
                  explanation: `${sk.name} has a target proficiency of ${sk.targetLevel}% in your active career track.`,
                },
                {
                  id: `q-goal-${idx}-2`,
                  question: `What is the strongest way to verify mastery of ${sk.name} without exaggerating credentials?`,
                  options: [
                    "List it on a resume without practice.",
                    "Ship a documented exercise or project artifact demonstrating real usage.",
                    "Memorize buzzwords before interviews.",
                  ],
                  correctIndex: 1,
                  explanation: "Verifiable artifacts build authentic, recruiter-ready proof.",
                },
              ],
            }))
          : acc.studyPlan;
        const newNotif: NotificationItem = {
          id: `notif-goal-${Date.now()}`,
          title: `Active Career Goal updated: ${career.title}`,
          message: `Skill gaps, readiness score, dynamic roadmap, and study sprints have been retargeted to ${career.title} (${career.streamOrTrack}).`,
          type: "milestone",
          read: false,
          linkRoute: "/roadmap",
          createdAtIso: now,
        };
        return {
          ...acc,
          activeCareerGoal: career,
          roadmap: retargetedRoadmap,
          studyPlan: retargetedStudy,
          discoveredCareers: hasCareer ? acc.discoveredCareers : [career, ...acc.discoveredCareers],
          notifications: [newNotif, ...acc.notifications],
        };
      });
      toast.success(`Active Career Goal set to "${career.title}" — Roadmap, Learn & Readiness retargeted!`);
    },
    [mutateActiveAccount]
  );

  // ---------- Module 3: Dynamic Roadmap ----------
  const toggleMilestone = useCallback(
    (milestoneId: string) => {
      mutateActiveAccount(acc => ({
        ...acc,
        roadmap: acc.roadmap.map(m =>
          m.id === milestoneId ? { ...m, completed: !m.completed } : m
        ),
      }));
    },
    [mutateActiveAccount]
  );

  const addMilestone = useCallback(
    (milestone: Omit<RoadmapMilestone, "id" | "completed">) => {
      mutateActiveAccount(acc => ({
        ...acc,
        roadmap: [
          ...acc.roadmap,
          { ...milestone, id: `rm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, completed: false },
        ],
      }));
      toast.success(`Added milestone "${milestone.title}" to Roadmap.`);
    },
    [mutateActiveAccount]
  );

  const updateMilestone = useCallback(
    (
      milestoneId: string,
      patch: Partial<
        Pick<
          RoadmapMilestone,
          "title" | "description" | "timeline" | "phase" | "priority" | "deliverable" | "linkedSkill"
        >
      >
    ) => {
      mutateActiveAccount(acc => ({
        ...acc,
        roadmap: acc.roadmap.map(m => (m.id === milestoneId ? { ...m, ...patch } : m)),
      }));
      toast.success("Updated roadmap milestone.");
    },
    [mutateActiveAccount]
  );

  const deleteMilestone = useCallback(
    (milestoneId: string) => {
      mutateActiveAccount(acc => ({
        ...acc,
        roadmap: acc.roadmap.filter(m => m.id !== milestoneId),
      }));
    },
    [mutateActiveAccount]
  );

  const replaceRoadmap = useCallback(
    (milestones: RoadmapMilestone[], targetAccountId?: string) => {
      mutateActiveAccount(acc => ({ ...acc, roadmap: milestones }), targetAccountId);
      toast.success("Dynamic Roadmap regenerated & synced.");
    },
    [mutateActiveAccount]
  );

  // ---------- Module 4: Learn & Upskill ----------
  const upsertSkill = useCallback(
    (skill: SkillItem) => {
      mutateActiveAccount(acc => {
        const idx = acc.skills.findIndex(
          s => s.name.toLowerCase() === skill.name.toLowerCase()
        );
        const clamped = { ...skill, level: Math.max(0, Math.min(100, Math.round(skill.level))) };
        if (idx >= 0) {
          const copy = [...acc.skills];
          copy[idx] = { ...copy[idx], ...clamped };
          return { ...acc, skills: copy };
        }
        return { ...acc, skills: [...acc.skills, clamped] };
      });
    },
    [mutateActiveAccount]
  );

  const removeSkill = useCallback(
    (skillName: string) => {
      mutateActiveAccount(acc => ({
        ...acc,
        skills: acc.skills.filter(s => s.name.toLowerCase() !== skillName.toLowerCase()),
      }));
    },
    [mutateActiveAccount]
  );

  const boostSkillLevel = (skills: SkillItem[], skillName: string, delta: number, verifiedBy: string): SkillItem[] => {
    const idx = skills.findIndex(s => s.name.toLowerCase() === skillName.toLowerCase());
    if (idx >= 0) {
      return skills.map((s, i) =>
        i === idx
          ? { ...s, level: Math.min(100, Math.max(0, s.level + delta)), verifiedBy }
          : s
      );
    }
    return [
      ...skills,
      { name: skillName, level: Math.min(100, Math.max(25, 35 + delta)), category: "technical", verifiedBy },
    ];
  };

  const toggleStudyTopicCompleted = useCallback(
    (topicId: string) => {
      mutateActiveAccount(acc => {
        const topic = acc.studyPlan.find(t => t.id === topicId);
        if (!topic) return acc;
        const nextCompleted = !topic.completed;
        const nextSkills = nextCompleted
          ? boostSkillLevel(acc.skills, topic.skillName, 5, `Study Module: ${topic.title}`)
          : boostSkillLevel(acc.skills, topic.skillName, -5, "Study module unchecked");
        if (nextCompleted) {
          toast.success(`Completed "${topic.title}" — ${topic.skillName} proficiency +5%!`);
        }
        return {
          ...acc,
          skills: nextSkills,
          studyPlan: acc.studyPlan.map(t =>
            t.id === topicId ? { ...t, completed: nextCompleted } : t
          ),
        };
      });
    },
    [mutateActiveAccount]
  );

  const recordStudyQuizResult = useCallback(
    (topicId: string, scorePct: number) => {
      mutateActiveAccount(acc => {
        const topic = acc.studyPlan.find(t => t.id === topicId);
        if (!topic) return acc;
        const passed = scorePct >= 66;
        // Idempotent: award +10% skill upgrade once when first passing this knowledge check
        const boost = passed && !topic.quizPassed ? 10 : 0;
        const nextSkills =
          boost > 0
            ? boostSkillLevel(acc.skills, topic.skillName, boost, `Knowledge Check (${scorePct}%)`)
            : acc.skills;
        if (passed) {
          toast.success(
            boost > 0
              ? `Knowledge Check passed (${scorePct}%)! ${topic.skillName} upgraded +${boost}%.`
              : `Knowledge Check passed (${scorePct}%)! Mastery already recorded for ${topic.skillName}.`
          );
        } else {
          toast.info(`Score ${scorePct}% — review explanations and retry to earn the skill boost.`);
        }
        return {
          ...acc,
          skills: nextSkills,
          studyPlan: acc.studyPlan.map(t =>
            t.id === topicId
              ? {
                  ...t,
                  quizScore: scorePct,
                  quizPassed: t.quizPassed || passed,
                  completed: t.completed || passed,
                }
              : t
          ),
        };
      });
    },
    [mutateActiveAccount]
  );

  const addStudyTopic = useCallback(
    (topic: StudyTopic) => {
      mutateActiveAccount(acc => ({
        ...acc,
        studyPlan: [topic, ...acc.studyPlan],
      }));
    },
    [mutateActiveAccount]
  );

  const replaceStudyPlan = useCallback(
    (topics: StudyTopic[]) => {
      mutateActiveAccount(acc => ({ ...acc, studyPlan: topics }));
      toast.success("Study plan refreshed with targeted skill-gap drills & quizzes.");
    },
    [mutateActiveAccount]
  );

  // ---------- Module 5: Build & Showcase Studio ----------
  const updateProjectStatus = useCallback(
    (projectId: string, status: ProjectStatus) => {
      mutateActiveAccount(acc => {
        const project = acc.projects.find(p => p.id === projectId);
        if (!project) return acc;
        let nextSkills = acc.skills;
        if (status === "completed" && project.status !== "completed") {
          for (const sk of project.targetSkills) {
            nextSkills = boostSkillLevel(nextSkills, sk, 6, `Completed Project: ${project.title}`);
          }
          toast.success(`Project "${project.title}" marked Completed! Target skills & Readiness boosted.`);
        } else if (status !== "completed" && project.status === "completed") {
          for (const sk of project.targetSkills) {
            nextSkills = boostSkillLevel(nextSkills, sk, -6, `Project reopened: ${project.title}`);
          }
        }
        return {
          ...acc,
          skills: nextSkills,
          projects: acc.projects.map(p =>
            p.id === projectId
              ? {
                  ...p,
                  status,
                  milestones:
                    status === "completed"
                      ? p.milestones.map(m => ({ ...m, completed: true }))
                      : p.milestones,
                }
              : p
          ),
        };
      });
    },
    [mutateActiveAccount]
  );

  const toggleProjectMilestone = useCallback(
    (projectId: string, milestoneId: string) => {
      mutateActiveAccount(acc => {
        const project = acc.projects.find(p => p.id === projectId);
        if (!project) return acc;
        const nextMs = project.milestones.map(m =>
          m.id === milestoneId ? { ...m, completed: !m.completed } : m
        );
        const doneCount = nextMs.filter(m => m.completed).length;
        const autoStatus: ProjectStatus =
          doneCount === nextMs.length
            ? "completed"
            : doneCount > 0
              ? "in_progress"
              : "planned";
        let nextSkills = acc.skills;
        if (autoStatus === "completed" && project.status !== "completed") {
          for (const sk of project.targetSkills) {
            nextSkills = boostSkillLevel(nextSkills, sk, 6, `Completed Project: ${project.title}`);
          }
          toast.success(`All milestones finished! "${project.title}" marked Completed.`);
        } else if (autoStatus !== "completed" && project.status === "completed") {
          for (const sk of project.targetSkills) {
            nextSkills = boostSkillLevel(nextSkills, sk, -6, `Project reopened: ${project.title}`);
          }
        }
        return {
          ...acc,
          skills: nextSkills,
          projects: acc.projects.map(p =>
            p.id === projectId ? { ...p, milestones: nextMs, status: autoStatus } : p
          ),
        };
      });
    },
    [mutateActiveAccount]
  );

  const updateProjectReadme = useCallback(
    (projectId: string, readme: string, repoUrl?: string) => {
      mutateActiveAccount(acc => ({
        ...acc,
        projects: acc.projects.map(p =>
          p.id === projectId
            ? { ...p, readmeTemplate: readme, ...(repoUrl !== undefined ? { repoUrl } : {}) }
            : p
        ),
      }));
      toast.success("Saved README template & project showcase details.");
    },
    [mutateActiveAccount]
  );

  const addCapstoneProject = useCallback(
    (project: CapstoneProject) => {
      mutateActiveAccount(acc => ({
        ...acc,
        projects: [project, ...acc.projects],
      }));
      toast.success(`Added "${project.title}" to Build & Showcase Studio.`);
    },
    [mutateActiveAccount]
  );

  // ---------- Module 6: Opportunities Radar ----------
  const toggleOpportunityReminder = useCallback(
    (opportunityId: string) => {
      mutateActiveAccount(acc => {
        const opp = acc.opportunities.find(o => o.id === opportunityId);
        if (!opp) return acc;
        const nextSaved = !opp.savedReminder;
        const now = new Date().toISOString();

        const nextNotifications = nextSaved
          ? [
              {
                id: `notif-opp-${opp.id}-${Date.now()}`,
                title: `Reminder Saved: ${opp.title}`,
                message: `${opp.organizer} (${opp.mode}) · ${opp.eligibility}`,
                type: "opportunity" as const,
                dueDateIso: opp.deadlineIso,
                read: false,
                linkRoute: "/opportunities",
                createdAtIso: now,
              },
              ...acc.notifications.filter(n => !n.title.includes(opp.title)),
            ]
          : acc.notifications.filter(n => !n.title.includes(opp.title));

        const alreadyVault = acc.vault.some(
          v => v.kind === "opportunity" && v.refId === opp.id
        );
        const nextVault = nextSaved
          ? alreadyVault
            ? acc.vault
            : [
                {
                  id: `vault-opp-${Date.now()}`,
                  kind: "opportunity" as const,
                  refId: opp.id,
                  title: opp.title,
                  subtitle: `${opp.organizer} · ${opp.mode}`,
                  tags: opp.tags.slice(0, 3),
                  note: opp.prizeOrBenefit,
                  savedAtIso: now,
                },
                ...acc.vault,
              ]
          : acc.vault.filter(v => !(v.kind === "opportunity" && v.refId === opp.id));

        toast.success(
          nextSaved
            ? `Saved "${opp.title}" — reminder synced to Notifications & Vault.`
            : `Removed reminder for "${opp.title}".`
        );

        return {
          ...acc,
          opportunities: acc.opportunities.map(o =>
            o.id === opportunityId ? { ...o, savedReminder: nextSaved } : o
          ),
          notifications: nextNotifications,
          vault: nextVault,
        };
      });
    },
    [mutateActiveAccount]
  );

  const addCustomOpportunity = useCallback(
    (opp: Omit<OpportunityItem, "id" | "savedReminder">) => {
      const id = `opp-custom-${Date.now()}`;
      const now = new Date().toISOString();
      mutateActiveAccount(acc => ({
        ...acc,
        opportunities: [{ ...opp, id, savedReminder: true }, ...acc.opportunities],
        notifications: [
          {
            id: `notif-copp-${Date.now()}`,
            title: `Custom Opportunity Added: ${opp.title}`,
            message: `${opp.organizer} · ${opp.mode}`,
            type: "opportunity",
            dueDateIso: opp.deadlineIso,
            read: false,
            linkRoute: "/opportunities",
            createdAtIso: now,
          },
          ...acc.notifications,
        ],
        vault: [
          {
            id: `vault-copp-${Date.now()}`,
            kind: "opportunity",
            refId: id,
            title: opp.title,
            subtitle: `${opp.organizer} · ${opp.mode}`,
            tags: opp.tags.slice(0, 3),
            note: opp.prizeOrBenefit,
            savedAtIso: now,
          },
          ...acc.vault,
        ],
      }));
      toast.success(`Added "${opp.title}" and synced reminder & Saved Vault.`);
    },
    [mutateActiveAccount]
  );

  // ---------- Module 7: Identity Builder ----------
  const updateIdentityPack = useCallback(
    (identity: IdentityPack) => {
      mutateActiveAccount(acc => ({ ...acc, identity }));
    },
    [mutateActiveAccount]
  );

  // ---------- Module 8: Internships & Jobs Matcher ----------
  const updateRolePipeline = useCallback(
    (roleId: string, stage: ApplicationStage, notes?: string) => {
      mutateActiveAccount(acc => {
        const role = acc.roles.find(r => r.id === roleId);
        if (!role) return acc;
        const now = new Date().toISOString();
        const shouldNotify = stage !== "untracked" && stage !== role.pipelineStage;
        const nextNotifs = shouldNotify
          ? [
              {
                id: `notif-role-${Date.now()}`,
                title: `Pipeline Update: ${role.company} → ${stage.toUpperCase()}`,
                message: `${role.title} (${role.location}) moved to ${stage}.`,
                type: "deadline" as const,
                dueDateIso: role.deadlineIso,
                read: false,
                linkRoute: "/internships",
                createdAtIso: now,
              },
              ...acc.notifications,
            ]
          : acc.notifications;

        return {
          ...acc,
          notifications: nextNotifs,
          roles: acc.roles.map(r =>
            r.id === roleId
              ? {
                  ...r,
                  pipelineStage: stage,
                  notes: notes !== undefined ? notes : r.notes,
                  appliedDateIso:
                    stage === "applied" && !r.appliedDateIso ? now : r.appliedDateIso,
                }
              : r
          ),
        };
      });
    },
    [mutateActiveAccount]
  );

  const addCustomRole = useCallback(
    (role: Omit<RoleOpportunity, "id">) => {
      mutateActiveAccount(acc => ({
        ...acc,
        roles: [{ ...role, id: `role-custom-${Date.now()}` }, ...acc.roles],
      }));
      toast.success(`Added "${role.title}" at ${role.company} to tracker.`);
    },
    [mutateActiveAccount]
  );

  // ---------- Module 9: AI Career Agent ----------
  const appendAgentMessages = useCallback(
    (messages: AgentMessage[], targetAccountId?: string) => {
      mutateActiveAccount(
        acc => ({
          ...acc,
          agentMessages: [...acc.agentMessages, ...messages],
        }),
        targetAccountId
      );
    },
    [mutateActiveAccount]
  );

  const clearAgentChat = useCallback(() => {
    mutateActiveAccount(acc => ({
      ...acc,
      agentMessages: acc.agentMessages.slice(0, 1),
    }));
    toast.info("Cleared agent conversation history.");
  }, [mutateActiveAccount]);

  const executeAgentAction = useCallback(
    (messageId: string, action: AgentAction) => {
      if (action.executed) return;
      const p = action.payload as {
        title?: string;
        detail?: string;
        phaseOrDay?: string;
        linkedSkill?: string;
      };
      const title = p.title || action.label;
      const detail = p.detail || action.summary;
      const linkedSkill = p.linkedSkill || activeAccount.skills[0]?.name || "Core Skills";
      const now = new Date().toISOString();

      mutateActiveAccount(acc => {
        let next = { ...acc };
        if (action.type === "add_roadmap_milestone") {
          const phase =
            p.phaseOrDay === "mid_term" || p.phaseOrDay === "long_term"
              ? p.phaseOrDay
              : "short_term";
          next.roadmap = [
            ...acc.roadmap,
            {
              id: `rm-ai-${Date.now()}`,
              phase,
              title,
              description: detail,
              timeline: phase === "short_term" ? "Next 2 Weeks" : "Next Quarter",
              priority: "high",
              completed: false,
              linkedSkill,
              deliverable: "Verified completion in CareerOS",
            },
          ];
        } else if (action.type === "add_study_topic") {
          const cadence = p.phaseOrDay === "daily" ? "daily" : "weekly";
          next.studyPlan = [
            {
              id: `st-ai-${Date.now()}`,
              skillName: linkedSkill,
              title,
              cadence,
              estimatedHours: 3,
              summary: detail,
              practiceTask: `Complete a scoped applied drill in ${linkedSkill} and summarize trade-offs.`,
              resources: [`${linkedSkill} Reference Guide`, "Hands-On Practice Checklist"],
              completed: false,
              quizPassed: false,
              quiz: [
                {
                  id: `aiq-${Date.now()}-1`,
                  question: `What confirms genuine progress after finishing "${title}"?`,
                  options: [
                    "Shipping a small verifiable artifact or passing applied edge-case checks",
                    "Skimming headings without practice",
                    "Skipping documentation",
                    "Ignoring feedback",
                  ],
                  correctIndex: 0,
                  explanation: "Hands-on verification cements skill retention and portfolio credibility.",
                },
                {
                  id: `aiq-${Date.now()}-2`,
                  question: `How does strengthening ${linkedSkill} connect to ${acc.activeCareerGoal.title}?`,
                  options: [
                    "Directly reduces your role skill gap and improves interview depth",
                    "Has no connection to career readiness",
                    "Only applies after retirement",
                    "Replaces communication",
                  ],
                  correctIndex: 0,
                  explanation: "Closing targeted skill gaps increases Readiness Score and role match.",
                },
              ],
            },
            ...acc.studyPlan,
          ];
        } else if (action.type === "add_project") {
          next.projects = [
            {
              id: `proj-ai-${Date.now()}`,
              title,
              tagline: detail,
              difficulty: acc.stage === "class_10" ? "Beginner" : "Intermediate",
              targetSkills: [linkedSkill],
              techStack: [linkedSkill, "Git", "Markdown"],
              architectureNotes: detail,
              deliverables: ["Working build", "Automated checks", "Clean README"],
              status: "planned",
              milestones: [
                { id: `apm-${Date.now()}-1`, title: "Scope architecture & inputs", completed: false },
                { id: `apm-${Date.now()}-2`, title: "Implement core build", completed: false },
                { id: `apm-${Date.now()}-3`, title: "Document & showcase", completed: false },
              ],
              readmeTemplate: `# ${title}\n\n${detail}\n`,
            },
            ...acc.projects,
          ];
        } else if (action.type === "add_schedule_block") {
          const validDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
          const day = validDays.includes(p.phaseOrDay as (typeof validDays)[number])
            ? (p.phaseOrDay as ScheduleBlock["day"])
            : "Wed";
          next.schedule = [
            ...acc.schedule,
            {
              id: `sc-ai-${Date.now()}`,
              day,
              timeSlot: "18:00–19:30",
              title,
              category: "study",
              completed: false,
            },
          ];
        } else if (action.type === "add_reminder") {
          next.notifications = [
            {
              id: `nt-ai-${Date.now()}`,
              title,
              message: detail,
              type: "milestone",
              read: false,
              createdAtIso: now,
            },
            ...acc.notifications,
          ];
        }

        // Mark action as executed inside message history
        next.agentMessages = acc.agentMessages.map(m =>
          m.id === messageId
            ? {
                ...m,
                actions: m.actions?.map(a =>
                  a.id === action.id ? { ...a, executed: true } : a
                ),
              }
            : m
        );
        return next;
      });

      toast.success(`Executed action: ${action.label}`);
    },
    [activeAccount.skills, mutateActiveAccount]
  );

  const setWeeklyPlan = useCallback(
    (plan: WeeklyActionPlan, targetAccountId?: string) => {
      mutateActiveAccount(acc => ({ ...acc, weeklyPlan: plan }), targetAccountId);
      toast.success("Personalized Weekly Action Plan updated.");
    },
    [mutateActiveAccount]
  );

  const syncWeeklyPlanToSchedule = useCallback(() => {
    mutateActiveAccount(acc => {
      const generatedBlocks: ScheduleBlock[] = acc.weeklyPlan.days.map((d, idx) => ({
        id: `sc-wp-${Date.now()}-${idx}`,
        day: d.day,
        timeSlot: d.day === "Sat" || d.day === "Sun" ? "10:30–12:30" : "18:30–20:00",
        title: `${d.focus}: ${d.tasks[0] || "Focused sprint"}`,
        category: idx % 2 === 0 ? "study" : "project",
        completed: false,
      }));
      return { ...acc, schedule: generatedBlocks };
    });
    toast.success("Synced 7-day Weekly Action Plan into Weekly Schedule!");
  }, [mutateActiveAccount]);

  // ---------- Module 10: Mock Interview ----------
  const addInterviewTurn = useCallback(
    (turn: InterviewTurn, targetAccountId?: string) => {
      mutateActiveAccount(
        acc => ({
          ...acc,
          interviewHistory: [turn, ...acc.interviewHistory],
        }),
        targetAccountId
      );
    },
    [mutateActiveAccount]
  );

  const clearInterviewHistory = useCallback(() => {
    mutateActiveAccount(acc => ({ ...acc, interviewHistory: [] }));
    toast.info("Cleared interview history for this account.");
  }, [mutateActiveAccount]);

  // ---------- Module 12: Notifications & Schedule ----------
  const markNotificationRead = useCallback(
    (id: string, read = true) => {
      mutateActiveAccount(acc => ({
        ...acc,
        notifications: acc.notifications.map(n =>
          n.id === id ? { ...n, read } : n
        ),
      }));
    },
    [mutateActiveAccount]
  );

  const markAllNotificationsRead = useCallback(() => {
    mutateActiveAccount(acc => ({
      ...acc,
      notifications: acc.notifications.map(n => ({ ...n, read: true })),
    }));
    toast.success("All notifications marked as read.");
  }, [mutateActiveAccount]);

  const snoozeNotification = useCallback(
    (id: string, days: number) => {
      const until = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
      mutateActiveAccount(acc => ({
        ...acc,
        notifications: acc.notifications.map(n =>
          n.id === id ? { ...n, snoozedUntilIso: until } : n
        ),
      }));
      toast.info(`Snoozed reminder for ${days} day${days > 1 ? "s" : ""}.`);
    },
    [mutateActiveAccount]
  );

  const dismissNotification = useCallback(
    (id: string) => {
      mutateActiveAccount(acc => ({
        ...acc,
        notifications: acc.notifications.filter(n => n.id !== id),
      }));
    },
    [mutateActiveAccount]
  );

  const addNotification = useCallback(
    (n: Omit<NotificationItem, "id" | "createdAtIso" | "read">) => {
      mutateActiveAccount(acc => ({
        ...acc,
        notifications: [
          { ...n, id: `notif-${Date.now()}`, read: false, createdAtIso: new Date().toISOString() },
          ...acc.notifications,
        ],
      }));
    },
    [mutateActiveAccount]
  );

  const addScheduleBlock = useCallback(
    (block: Omit<ScheduleBlock, "id" | "completed">) => {
      mutateActiveAccount(acc => ({
        ...acc,
        schedule: [...acc.schedule, { ...block, id: `sc-${Date.now()}`, completed: false }],
      }));
      toast.success(`Added "${block.title}" to ${block.day}.`);
    },
    [mutateActiveAccount]
  );

  const toggleScheduleBlock = useCallback(
    (id: string) => {
      mutateActiveAccount(acc => ({
        ...acc,
        schedule: acc.schedule.map(b =>
          b.id === id ? { ...b, completed: !b.completed } : b
        ),
      }));
    },
    [mutateActiveAccount]
  );

  const deleteScheduleBlock = useCallback(
    (id: string) => {
      mutateActiveAccount(acc => ({
        ...acc,
        schedule: acc.schedule.filter(b => b.id !== id),
      }));
    },
    [mutateActiveAccount]
  );

  // ---------- Module 13: Saved Vault ----------
  const isSavedInVault = useCallback(
    (kind: VaultItem["kind"], refId: string) => {
      return activeAccount.vault.some(v => v.kind === kind && v.refId === refId);
    },
    [activeAccount.vault]
  );

  const toggleVaultItem = useCallback(
    (item: Omit<VaultItem, "id" | "savedAtIso">) => {
      let saved = false;
      mutateActiveAccount(acc => {
        const exists = acc.vault.some(
          v => v.kind === item.kind && v.refId === item.refId
        );
        if (exists) {
          saved = false;
          return {
            ...acc,
            vault: acc.vault.filter(
              v => !(v.kind === item.kind && v.refId === item.refId)
            ),
          };
        }
        saved = true;
        return {
          ...acc,
          vault: [
            { ...item, id: `vault-${Date.now()}`, savedAtIso: new Date().toISOString() },
            ...acc.vault,
          ],
        };
      });
      toast.success(
        saved ? `Bookmarked "${item.title}" to Saved Vault.` : `Removed "${item.title}" from Vault.`
      );
      return saved;
    },
    [mutateActiveAccount]
  );

  const updateVaultNote = useCallback(
    (vaultId: string, note: string) => {
      mutateActiveAccount(acc => ({
        ...acc,
        vault: acc.vault.map(v => (v.id === vaultId ? { ...v, note } : v)),
      }));
    },
    [mutateActiveAccount]
  );

  const removeVaultItem = useCallback(
    (vaultId: string) => {
      mutateActiveAccount(acc => {
        const item = acc.vault.find(v => v.id === vaultId);
        const nextOpps =
          item && item.kind === "opportunity"
            ? acc.opportunities.map(o =>
                o.id === item.refId ? { ...o, savedReminder: false } : o
              )
            : acc.opportunities;
        return {
          ...acc,
          opportunities: nextOpps,
          vault: acc.vault.filter(v => v.id !== vaultId),
        };
      });
    },
    [mutateActiveAccount]
  );

  // ---------- Module 14: Settings ----------
  const updateAISettings = useCallback((patch: Partial<AISettings>) => {
    setWorkspace(prev => ({
      ...prev,
      aiSettings: { ...prev.aiSettings, ...patch },
    }));
  }, []);

  const value: CareerOSContextValue = {
    workspace,
    activeAccount,
    snapshot,
    readiness,
    skillGaps,
    unreadNotificationsCount,
    copilotOpen,
    setCopilotOpen,
    searchOpen,
    setSearchOpen,
    switchAccount,
    enterGuestMode,
    exitGuestMode,
    createAccount,
    updateActiveAccountProfile,
    deleteAccount,
    resetAccount,
    resetEntireWorkspace,
    importJsonData,
    simulateCorruptionRecoveryTest,
    setDiscoveredCareers,
    setActiveCareerGoal,
    toggleMilestone,
    addMilestone,
    updateMilestone,
    deleteMilestone,
    replaceRoadmap,
    upsertSkill,
    removeSkill,
    toggleStudyTopicCompleted,
    recordStudyQuizResult,
    addStudyTopic,
    replaceStudyPlan,
    updateProjectStatus,
    toggleProjectMilestone,
    updateProjectReadme,
    addCapstoneProject,
    toggleOpportunityReminder,
    addCustomOpportunity,
    updateIdentityPack,
    updateRolePipeline,
    addCustomRole,
    appendAgentMessages,
    clearAgentChat,
    executeAgentAction,
    setWeeklyPlan,
    syncWeeklyPlanToSchedule,
    addInterviewTurn,
    clearInterviewHistory,
    markNotificationRead,
    markAllNotificationsRead,
    snoozeNotification,
    dismissNotification,
    addNotification,
    addScheduleBlock,
    toggleScheduleBlock,
    deleteScheduleBlock,
    toggleVaultItem,
    updateVaultNote,
    removeVaultItem,
    isSavedInVault,
    updateAISettings,
  };

  return (
    <CareerOSContext.Provider value={value}>
      {children}
    </CareerOSContext.Provider>
  );
}

export function useCareerOS() {
  const ctx = useContext(CareerOSContext);
  if (!ctx) throw new Error("useCareerOS must be used inside CareerOSProvider");
  return ctx;
}
