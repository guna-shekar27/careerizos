import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { trpc } from "@/lib/trpc";
import { EDUCATION_STAGE_LABELS } from "@shared/careeros";

export interface DemoPersona {
  studentId: string;
  name: string;
  roleLabel: string;
  avatarColor: string;
}

export const DEMO_PERSONAS: DemoPersona[] = [
  { studentId: "demo-aarav", name: "Aarav", roleLabel: "AI/ML Developer (Demo)", avatarColor: "#0891B2" },
  { studentId: "demo-riya", name: "Riya", roleLabel: "Frontend Developer (Demo)", avatarColor: "#6366F1" },
  { studentId: "demo-arjun", name: "Arjun", roleLabel: "Backend Developer (Demo)", avatarColor: "#0EA5E9" },
  { studentId: "demo-meera", name: "Meera", roleLabel: "UI/UX Designer (Demo)", avatarColor: "#14B8A6" },
];

const TEAMLY_PERSONA_KEY = "teamly_active_persona_v1";

interface TeamlyContextValue {
  activeStudentId: string;
  isDemoMode: boolean;
  activePersonaName: string;
  activePersonaRole: string;
  setDemoPersona: (studentId: string) => void;
  useCareerOSAccount: () => void;
  syncAchievementToCareerOS: (achievement: {
    id: string;
    projectId: string;
    projectName: string;
    roleTitle: string;
    completedTasks: string[];
    approvedDeliverables: string[];
    demonstratedSkills: string[];
  }) => void;
}

const TeamlyContext = createContext<TeamlyContextValue | null>(null);

export function TeamlyProvider({ children }: { children: React.ReactNode }) {
  const {
    activeAccount,
    addCapstoneProject,
    upsertSkill,
    addNotification,
  } = useCareerOS();

  const [personaChoice, setPersonaChoice] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(TEAMLY_PERSONA_KEY);
      if (saved) return saved;
    } catch {
      // ignore storage errors
    }
    return "demo-aarav";
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(TEAMLY_PERSONA_KEY, personaChoice);
    } catch {
      // ignore
    }
  }, [personaChoice]);

  const isDemoMode = DEMO_PERSONAS.some(p => p.studentId === personaChoice);
  const activeStudentId = isDemoMode ? personaChoice : activeAccount.id;

  const ensureProfileMutation = trpc.teamly.ensureProfile.useMutation();

  // Keep CareerizOS account synced to collaboration_profiles whenever CareerOS mode is active
  useEffect(() => {
    if (isDemoMode) return;
    ensureProfileMutation.mutate({
      studentId: activeAccount.id,
      displayName: activeAccount.name,
      handle: activeAccount.handle,
      avatarColor: activeAccount.avatarColor,
      education: EDUCATION_STAGE_LABELS[activeAccount.stage] ?? "Student",
      institution: activeAccount.institution || "University",
      bio: activeAccount.bio || "",
      careerGoalTitle: activeAccount.activeCareerGoal.title,
      skills: activeAccount.skills.map(s => ({
        name: s.name,
        level: s.level >= 75 ? "Advanced" : s.level >= 45 ? "Intermediate" : "Beginner",
      })),
      interests: activeAccount.interests,
      githubUrl: "",
      linkedinUrl: "",
      completedProjectsCount: activeAccount.projects.filter(p => p.status === "completed").length,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAccount.id, isDemoMode]);

  const setDemoPersona = useCallback((studentId: string) => {
    setPersonaChoice(studentId);
    const p = DEMO_PERSONAS.find(d => d.studentId === studentId);
    if (p) {
      toast.success(`Teamly Demo Mode active as ${p.name} (${p.roleLabel})`);
    }
  }, []);

  const useCareerOSAccount = useCallback(() => {
    setPersonaChoice("careeros-linked");
    toast.success(`Teamly linked to your CareerizOS account (${activeAccount.name})`);
  }, [activeAccount.name]);

  const syncAchievementToCareerOS = useCallback(
    (achievement: {
      id: string;
      projectId: string;
      projectName: string;
      roleTitle: string;
      completedTasks: string[];
      approvedDeliverables: string[];
      demonstratedSkills: string[];
    }) => {
      // 1. Add collaborative project to CareerizOS Build Studio portfolio (if not already present)
      const exists = activeAccount.projects.some(
        p => p.id === `teamly-${achievement.projectId}` || p.title === achievement.projectName
      );
      if (!exists) {
        addCapstoneProject({
          id: `teamly-${achievement.projectId}`,
          title: achievement.projectName,
          tagline: `${isDemoMode ? "[Demo Mode] " : ""}Collaborative Teamly project — ${achievement.roleTitle}`,
          difficulty: "Intermediate",
          targetSkills: achievement.demonstratedSkills.slice(0, 6),
          techStack: achievement.demonstratedSkills.slice(0, 6),
          architectureNotes: `Collaborative Teamly project (${achievement.roleTitle}). Approved deliverables: ${achievement.approvedDeliverables.join(", ") || "Team prototype"}.`,
          deliverables: achievement.approvedDeliverables.length > 0 ? achievement.approvedDeliverables : ["Collaborative prototype"],
          status: "completed",
          milestones: (achievement.completedTasks.length > 0
            ? achievement.completedTasks
            : achievement.approvedDeliverables
          ).map((t, i) => ({
            id: `tms-${achievement.id}-${i}`,
            title: t,
            completed: true,
          })),
          readmeTemplate: `# ${achievement.projectName}\n\n**Collaborative Role:** ${achievement.roleTitle}\n\n## Completed Contributions\n${achievement.completedTasks.map(t => `- ${t}`).join("\n")}\n\n## Deliverables\n${achievement.approvedDeliverables.map(d => `- ${d}`).join("\n")}\n\n> Synced from Teamly after explicit student review (skills marked self-reported / project-demonstrated).`,
          repoUrl: "",
        });
      }

      // 2. Update/add demonstrated skills (never overwriting higher levels, never falsely auto-verifying)
      for (const skillName of achievement.demonstratedSkills.slice(0, 5)) {
        const existingSkill = activeAccount.skills.find(
          s => s.name.toLowerCase() === skillName.toLowerCase()
        );
        const nextLevel = existingSkill ? Math.max(existingSkill.level, 70) : 70;
        upsertSkill({
          name: existingSkill?.name ?? skillName,
          category: existingSkill?.category ?? "technical",
          level: nextLevel,
          verifiedBy: existingSkill?.verifiedBy,
        });
      }

      // 3. Log CareerizOS notification
      addNotification({
        title: `Synced "${achievement.projectName}" from Teamly`,
        message: `Added collaborative role (${achievement.roleTitle}) and ${achievement.demonstratedSkills.length} demonstrated skills to your CareerizOS Build Studio & Readiness tracker.`,
        type: "milestone",
        linkRoute: "/studio",
      });

      toast.success(`Synced "${achievement.projectName}" to CareerizOS Build Studio & Skills!`);
    },
    [
      activeAccount.projects,
      activeAccount.skills,
      addCapstoneProject,
      addNotification,
      isDemoMode,
      upsertSkill,
    ]
  );

  const activePersona = useMemo(() => {
    const demo = DEMO_PERSONAS.find(p => p.studentId === personaChoice);
    if (demo) {
      return { name: demo.name, role: demo.roleLabel };
    }
    return {
      name: activeAccount.name,
      role: `CareerizOS · ${activeAccount.activeCareerGoal.title}`,
    };
  }, [personaChoice, activeAccount.name, activeAccount.activeCareerGoal.title]);

  const value = useMemo<TeamlyContextValue>(
    () => ({
      activeStudentId,
      isDemoMode,
      activePersonaName: activePersona.name,
      activePersonaRole: activePersona.role,
      setDemoPersona,
      useCareerOSAccount,
      syncAchievementToCareerOS,
    }),
    [
      activeStudentId,
      isDemoMode,
      activePersona.name,
      activePersona.role,
      setDemoPersona,
      useCareerOSAccount,
      syncAchievementToCareerOS,
    ]
  );

  return <TeamlyContext.Provider value={value}>{children}</TeamlyContext.Provider>;
}

export function useTeamly() {
  const ctx = useContext(TeamlyContext);
  if (!ctx) {
    throw new Error("useTeamly must be used inside TeamlyProvider");
  }
  return ctx;
}
