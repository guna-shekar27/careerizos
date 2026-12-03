import React, { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { trpc } from "@/lib/trpc";
import { useTeamly } from "@/modules/teamly/context/TeamlyContext";
import { TeamlyHeaderBar } from "@/modules/teamly/components/TeamlyHeaderBar";
import { KanbanBoard, type KanbanTaskItem } from "@/modules/teamly/components/KanbanBoard";
import {
  PROJECT_STATUSES,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  type TaskStatus,
  type TeamProjectStatus,
} from "@shared/teamly";
import {
  AlertTriangle,
  Bot,
  Calendar,
  CheckCircle2,
  Circle,
  Loader2,
  MessageSquare,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";

export default function ProjectWorkspacePage() {
  const params = useParams<{ projectId?: string }>();
  const [, setLocation] = useLocation();
  const { activeStudentId } = useTeamly();
  const { workspace } = useCareerOS();
  const utils = trpc.useUtils();

  const projectsListQuery = trpc.teamly.listProjects.useQuery({ studentId: activeStudentId });
  const [selectedProjectId, setSelectedProjectId] = useState<string>(params.projectId ?? "");

  useEffect(() => {
    if (params.projectId) {
      setSelectedProjectId(params.projectId);
      return;
    }
    const list = projectsListQuery.data ?? [];
    if (list.length > 0 && !selectedProjectId) {
      const preferred = list.find(p => p.isMember) ?? list[0];
      setSelectedProjectId(preferred.id);
    }
  }, [params.projectId, projectsListQuery.data, selectedProjectId]);

  const wsQuery = trpc.teamly.getProjectWorkspace.useQuery(
    { projectId: selectedProjectId, viewerStudentId: activeStudentId },
    { enabled: Boolean(selectedProjectId) }
  );

  // Create task modal state
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskAssignee, setTaskAssignee] = useState("");
  const [taskPriority, setTaskPriority] = useState<"low" | "medium" | "high" | "urgent">("medium");
  const [taskStatus, setTaskStatus] = useState<TaskStatus>("todo");
  const [taskHours, setTaskHours] = useState(4);
  const [taskDue, setTaskDue] = useState(() =>
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  );
  const [taskTags, setTaskTags] = useState("Feature");

  // Task detail modal state
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");

  // Milestone quick add
  const [msTitle, setMsTitle] = useState("");
  const [msDue, setMsDue] = useState(() =>
    new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10)
  );

  // AI Task Assistant state
  const [aiTaskPrompt, setAiTaskPrompt] = useState("");
  const [aiTaskResult, setAiTaskResult] = useState<{
    provider: string;
    answer: string;
    insights: string[];
    suggestedTasks: Array<{
      title: string;
      description: string;
      priority: "low" | "medium" | "high" | "urgent";
      estimatedHours: number;
      recommendedAssigneeName: string;
    }>;
  } | null>(null);

  const invalidateWorkspace = () => {
    utils.teamly.getProjectWorkspace.invalidate();
    utils.teamly.listProjects.invalidate();
    utils.teamly.getOverview.invalidate();
  };

  const updateProjectStatus = trpc.teamly.updateProjectStatus.useMutation({
    onSuccess: res => {
      toast.success(
        res.status === "Completed"
          ? "Project marked Completed! Review your CareerizOS Career Sync record in Contributions."
          : `Project status updated to ${res.status}.`
      );
      invalidateWorkspace();
    },
    onError: err => toast.error(err.message),
  });

  const createTaskMutation = trpc.teamly.createTask.useMutation({
    onSuccess: () => {
      toast.success("Task added to board.");
      setCreateTaskOpen(false);
      setTaskTitle("");
      setTaskDesc("");
      invalidateWorkspace();
    },
    onError: err => toast.error(err.message),
  });

  const updateTaskMutation = trpc.teamly.updateTask.useMutation({
    onSuccess: () => invalidateWorkspace(),
    onError: err => toast.error(err.message),
  });

  const deleteTaskMutation = trpc.teamly.deleteTask.useMutation({
    onSuccess: () => {
      toast.success("Task removed.");
      setActiveTaskId(null);
      invalidateWorkspace();
    },
    onError: err => toast.error(err.message),
  });

  const addCommentMutation = trpc.teamly.addTaskComment.useMutation({
    onSuccess: () => {
      setCommentText("");
      invalidateWorkspace();
    },
    onError: err => toast.error(err.message),
  });

  const createMsMutation = trpc.teamly.createMilestone.useMutation({
    onSuccess: () => {
      toast.success("Milestone created.");
      setMsTitle("");
      invalidateWorkspace();
    },
    onError: err => toast.error(err.message),
  });

  const toggleMsMutation = trpc.teamly.toggleMilestone.useMutation({
    onSuccess: () => invalidateWorkspace(),
    onError: err => toast.error(err.message),
  });

  const generatePlanMutation = trpc.teamly.generateAIProjectPlan.useMutation({
    onSuccess: plan => {
      toast.success(`10-part AI project plan generated (${plan.provider}).`);
      invalidateWorkspace();
    },
    onError: err => toast.error(err.message),
  });

  const applyPlanTasksMutation = trpc.teamly.applyAIPlanTasks.useMutation({
    onSuccess: res => {
      toast.success(`Approved & created ${res.createdCount} tasks on your Kanban board!`);
      invalidateWorkspace();
    },
    onError: err => toast.error(err.message),
  });

  const askTaskAssistantMutation = trpc.teamly.askTaskAssistant.useMutation({
    onSuccess: res => {
      setAiTaskResult({
        provider: res.provider,
        ...res.result,
      });
    },
    onError: err => toast.error(err.message),
  });

  const ws = wsQuery.data;
  const activeTask: KanbanTaskItem | null =
    ws?.tasks.find(t => t.id === activeTaskId) ?? null;
  const overloadedMembers = (ws?.workload ?? []).filter(w => w.overloaded);

  const handleMoveTask = (taskId: string, newStatus: TaskStatus) => {
    updateTaskMutation.mutate({
      taskId,
      actorStudentId: activeStudentId,
      status: newStatus,
    });
  };

  return (
    <div className="max-w-7xl mx-auto">
      <TeamlyHeaderBar
        title="Project Collaboration Studio"
        subtitle="Kanban execution, list & calendar views, 10-section AI project planning, workload visibility, and AI task assistance."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {(projectsListQuery.data ?? []).length > 0 && (
              <select
                aria-label="Select Project"
                value={selectedProjectId}
                onChange={e => {
                  setSelectedProjectId(e.target.value);
                  setLocation(`/teamly/workspace/${e.target.value}`);
                }}
                className="h-8 rounded-md border border-input bg-background px-2.5 text-xs font-medium max-w-[240px]"
              >
                {(projectsListQuery.data ?? []).map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.teamName})
                  </option>
                ))}
              </select>
            )}
            {ws?.myMembership && (
              <Button
                size="sm"
                className="h-8 text-xs gap-1 bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                onClick={() => setCreateTaskOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </Button>
            )}
          </div>
        }
      />

      {wsQuery.isLoading || !ws ? (
        <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--teamly)]" />
          Loading project workspace...
        </div>
      ) : (
        <div className="space-y-5">
          {/* Project Summary Header */}
          <Card>
            <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold">{ws.project.name}</h2>
                  <Badge variant="outline" className="text-[11px]">
                    {ws.team?.name}
                  </Badge>
                  <Badge variant="secondary" className="text-[11px]">
                    {ws.project.difficulty} · {ws.project.expectedTimeline}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground max-w-3xl">
                  {ws.project.problemStatement}
                </p>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {ws.project.techStack.map(t => (
                    <Badge key={t} variant="secondary" className="text-[10px]">
                      {t}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Label className="text-xs text-muted-foreground">Status:</Label>
                <select
                  aria-label="Project Status"
                  disabled={!ws.myMembership || updateProjectStatus.isPending}
                  value={ws.project.status}
                  onChange={e =>
                    updateProjectStatus.mutate({
                      projectId: ws.project.id,
                      actorStudentId: activeStudentId,
                      status: e.target.value as TeamProjectStatus,
                    })
                  }
                  className="h-8 rounded-md border border-input bg-background px-2.5 text-xs font-medium"
                >
                  {PROJECT_STATUSES.map(st => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </CardContent>
          </Card>

          {/* Workload Imbalance Advisory (No auto-reassignment) */}
          {overloadedMembers.length > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-foreground">Workload Balance Advisory:</span>{" "}
                {overloadedMembers
                  .map(
                    m =>
                      `${m.displayName} currently has ${m.activeTasks} active tasks (~${m.activeHours}h vs ${m.availableHoursPerWeek}h/wk availability)`
                  )
                  .join("; ")}
                . Teamly never auto-reassigns tasks — coordinate manually if redistribution is needed.
              </div>
            </div>
          )}

          {/* Main Workspace Tabs */}
          <Tabs defaultValue="kanban">
            <TabsList className="flex-wrap h-auto">
              <TabsTrigger value="kanban" className="text-xs">
                Kanban Board ({ws.tasks.length})
              </TabsTrigger>
              <TabsTrigger value="list" className="text-xs">
                List View
              </TabsTrigger>
              <TabsTrigger value="calendar" className="text-xs">
                Deadlines & Calendar
              </TabsTrigger>
              <TabsTrigger value="mine" className="text-xs">
                My Tasks ({ws.tasks.filter(t => t.assigneeStudentId === activeStudentId).length})
              </TabsTrigger>
              <TabsTrigger value="milestones" className="text-xs">
                Milestones ({ws.milestones.filter(m => m.completed).length}/{ws.milestones.length})
              </TabsTrigger>
              <TabsTrigger value="ai-plan" className="text-xs gap-1">
                <Sparkles className="h-3.5 w-3.5 text-[var(--teamly)]" />
                AI Project Plan
              </TabsTrigger>
              <TabsTrigger value="ai-assistant" className="text-xs gap-1">
                <Bot className="h-3.5 w-3.5 text-[var(--teamly)]" />
                AI Task Assistant
              </TabsTrigger>
            </TabsList>

            {/* 1. Kanban Board */}
            <TabsContent value="kanban" className="mt-4">
              <KanbanBoard
                tasks={ws.tasks}
                onMoveTask={handleMoveTask}
                onSelectTask={t => setActiveTaskId(t.id)}
              />
            </TabsContent>

            {/* 2. List View */}
            <TabsContent value="list" className="mt-4">
              <Card>
                <CardContent className="p-0 overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-left text-muted-foreground">
                        <th className="p-3 font-semibold">Task</th>
                        <th className="p-3 font-semibold">Assignee</th>
                        <th className="p-3 font-semibold">Priority</th>
                        <th className="p-3 font-semibold">Status</th>
                        <th className="p-3 font-semibold">Est.</th>
                        <th className="p-3 font-semibold">Due</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ws.tasks.map(t => (
                        <tr
                          key={t.id}
                          className="border-b border-border/60 hover:bg-muted/20 cursor-pointer"
                          onClick={() => setActiveTaskId(t.id)}
                        >
                          <td className="p-3 font-medium text-foreground">{t.title}</td>
                          <td className="p-3 text-muted-foreground">{t.assigneeName}</td>
                          <td className="p-3">
                            <Badge variant="outline" className="text-[10px] uppercase">
                              {t.priority}
                            </Badge>
                          </td>
                          <td className="p-3" onClick={e => e.stopPropagation()}>
                            <select
                              value={t.status}
                              onChange={e => handleMoveTask(t.id, e.target.value as TaskStatus)}
                              className="rounded border border-border bg-background px-1.5 py-0.5 text-[11px]"
                            >
                              {TASK_STATUSES.map(st => (
                                <option key={st} value={st}>
                                  {TASK_STATUS_LABELS[st]}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3 font-telemetry">{t.estimatedHours}h</td>
                          <td className="p-3 font-telemetry text-muted-foreground">
                            {new Date(t.dueDateIso).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* 3. Calendar / Timeline View */}
            <TabsContent value="calendar" className="mt-4 space-y-2.5">
              {[...ws.tasks]
                .sort(
                  (a, b) => new Date(a.dueDateIso).getTime() - new Date(b.dueDateIso).getTime()
                )
                .map(t => (
                  <Card
                    key={t.id}
                    className="cursor-pointer hover:border-[var(--teamly)]/50"
                    onClick={() => setActiveTaskId(t.id)}
                  >
                    <CardContent className="p-3 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="rounded-lg bg-[var(--teamly-muted)] text-[var(--teamly)] px-2.5 py-1.5 text-center shrink-0 font-telemetry">
                          <div className="text-[10px] uppercase">
                            {new Date(t.dueDateIso).toLocaleDateString(undefined, { month: "short" })}
                          </div>
                          <div className="text-sm font-bold leading-none">
                            {new Date(t.dueDateIso).getDate()}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{t.title}</div>
                          <div className="text-muted-foreground">
                            {t.assigneeName} · {t.estimatedHours}h · {TASK_STATUS_LABELS[t.status]}
                          </div>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px] uppercase shrink-0">
                        {t.priority}
                      </Badge>
                    </CardContent>
                  </Card>
                ))}
            </TabsContent>

            {/* 4. My Tasks */}
            <TabsContent value="mine" className="mt-4 space-y-2.5">
              {ws.tasks.filter(t => t.assigneeStudentId === activeStudentId).length === 0 ? (
                <Card>
                  <CardContent className="p-6 text-center text-xs text-muted-foreground">
                    No tasks are currently assigned to you on this project.
                  </CardContent>
                </Card>
              ) : (
                ws.tasks
                  .filter(t => t.assigneeStudentId === activeStudentId)
                  .map(t => (
                    <Card key={t.id}>
                      <CardContent className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div
                          className="cursor-pointer"
                          onClick={() => setActiveTaskId(t.id)}
                        >
                          <div className="font-semibold text-sm">{t.title}</div>
                          <p className="text-muted-foreground mt-0.5">{t.description}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={t.status}
                            onChange={e => handleMoveTask(t.id, e.target.value as TaskStatus)}
                            className="h-8 rounded border border-border bg-background px-2 text-xs"
                          >
                            {TASK_STATUSES.map(st => (
                              <option key={st} value={st}>
                                {TASK_STATUS_LABELS[st]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </CardContent>
                    </Card>
                  ))
              )}
            </TabsContent>

            {/* 5. Milestones */}
            <TabsContent value="milestones" className="mt-4 space-y-4">
              {ws.myMembership && (
                <Card>
                  <CardContent className="p-3.5 flex flex-col sm:flex-row gap-2">
                    <Input
                      value={msTitle}
                      onChange={e => setMsTitle(e.target.value)}
                      placeholder="Add new milestone (e.g. Beta Usability Testing Complete)"
                      className="h-8 text-xs flex-1"
                    />
                    <Input
                      type="date"
                      value={msDue}
                      onChange={e => setMsDue(e.target.value)}
                      className="h-8 text-xs w-40"
                    />
                    <Button
                      size="sm"
                      className="h-8 text-xs bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                      disabled={!msTitle.trim() || createMsMutation.isPending}
                      onClick={() =>
                        createMsMutation.mutate({
                          projectId: ws.project.id,
                          actorStudentId: activeStudentId,
                          title: msTitle,
                          dueDateIso: new Date(msDue).toISOString(),
                        })
                      }
                    >
                      Add Milestone
                    </Button>
                  </CardContent>
                </Card>
              )}

              <div className="space-y-2">
                {ws.milestones.map(ms => (
                  <Card key={ms.id}>
                    <CardContent className="p-3.5 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        disabled={!ws.myMembership}
                        onClick={() =>
                          toggleMsMutation.mutate({
                            milestoneId: ms.id,
                            actorStudentId: activeStudentId,
                          })
                        }
                        className="flex items-start gap-2.5 text-left flex-1"
                      >
                        {ms.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div
                            className={`text-sm font-medium ${
                              ms.completed ? "line-through text-muted-foreground" : "text-foreground"
                            }`}
                          >
                            {ms.title}
                          </div>
                          {ms.description && (
                            <div className="text-xs text-muted-foreground">{ms.description}</div>
                          )}
                        </div>
                      </button>
                      <span className="font-telemetry text-xs text-muted-foreground inline-flex items-center gap-1 shrink-0">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(ms.dueDateIso).toLocaleDateString()}
                      </span>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            {/* 6. 10-Section AI Project Plan & Editable Role Distribution */}
            <TabsContent value="ai-plan" className="mt-4 space-y-4">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-[var(--teamly)]" />
                        10-Section AI Project Architecture & Role Distribution
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Generates a grounded development plan and editable task distribution mapped to your real team members. Nothing is added to your board until you approve.
                      </CardDescription>
                    </div>
                    <Button
                      size="sm"
                      className="bg-[var(--teamly)] text-[var(--teamly-foreground)] gap-1.5"
                      disabled={!ws.myMembership || generatePlanMutation.isPending}
                      onClick={() =>
                        generatePlanMutation.mutate({
                          projectId: ws.project.id,
                          actorStudentId: activeStudentId,
                          aiSettings: workspace.aiSettings,
                        })
                      }
                    >
                      {generatePlanMutation.isPending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      {ws.project.aiPlan ? "Regenerate AI Plan" : "Generate AI Project Plan"}
                    </Button>
                  </div>
                </CardHeader>

                {ws.project.aiPlan && (
                  <CardContent className="space-y-4 text-xs">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground border-b border-border pb-2">
                      <span>Provider: {ws.project.aiPlan.provider}</span>
                      <span>
                        Generated {new Date(ws.project.aiPlan.generatedAtIso).toLocaleString()}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="rounded-lg border border-border p-3 space-y-1">
                        <div className="font-semibold text-foreground">1. Project Overview</div>
                        <p className="text-muted-foreground leading-relaxed">
                          {ws.project.aiPlan.overview}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border p-3 space-y-1">
                        <div className="font-semibold text-foreground">2. Problem Analysis</div>
                        <p className="text-muted-foreground leading-relaxed">
                          {ws.project.aiPlan.problemAnalysis}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border p-3 space-y-1">
                        <div className="font-semibold text-foreground">3. Proposed Architecture</div>
                        <p className="text-muted-foreground leading-relaxed">
                          {ws.project.aiPlan.proposedArchitecture}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border p-3 space-y-1">
                        <div className="font-semibold text-foreground">
                          4. Technology Recommendations
                        </div>
                        <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                          {ws.project.aiPlan.technologyRecommendations.map((t, i) => (
                            <li key={i}>{t}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="rounded-lg border border-border p-3 space-y-1.5">
                        <div className="font-semibold text-foreground">5. Feature Breakdown</div>
                        {ws.project.aiPlan.featureBreakdown.map((f, i) => (
                          <div key={i} className="border-b border-border/50 pb-1.5 last:border-0">
                            <span className="font-medium text-foreground">{f.feature}</span>{" "}
                            <Badge variant="outline" className="text-[10px]">
                              {f.priority}
                            </Badge>
                            <div className="text-muted-foreground">{f.summary}</div>
                          </div>
                        ))}
                      </div>
                      <div className="rounded-lg border border-border p-3 space-y-1.5">
                        <div className="font-semibold text-foreground">6. Development Phases</div>
                        {ws.project.aiPlan.developmentPhases.map((p, i) => (
                          <div key={i} className="border-b border-border/50 pb-1.5 last:border-0">
                            <span className="font-medium text-foreground">{p.phase}</span>{" "}
                            <span className="font-telemetry text-[10px] text-[var(--teamly)]">
                              ({p.duration})
                            </span>
                            <div className="text-muted-foreground">{p.focus}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 7. Suggested Role & Task Distribution (Approvable!) */}
                    <div className="rounded-xl border border-[var(--teamly)]/40 bg-[var(--teamly-muted)]/30 p-3.5 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-foreground text-sm">
                            7. Suggested Role & Task Distribution (Editable Suggestion)
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Review before approving — clicking Approve adds these suggested tasks to your Kanban To Do column.
                          </div>
                        </div>
                        <Button
                          size="sm"
                          className="h-8 text-xs bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                          disabled={applyPlanTasksMutation.isPending}
                          onClick={() => {
                            const flat = ws.project.aiPlan!.taskDistribution.flatMap(dist =>
                              dist.suggestedTasks.map(st => ({
                                title: st.title,
                                description: `${dist.role}: ${dist.responsibilities.join("; ")}`,
                                assigneeStudentId: dist.memberStudentId || null,
                                priority: st.priority,
                                estimatedHours: st.estimatedHours,
                                tags: ["AI Plan"],
                              }))
                            );
                            applyPlanTasksMutation.mutate({
                              projectId: ws.project.id,
                              actorStudentId: activeStudentId,
                              tasksToCreate: flat,
                            });
                          }}
                        >
                          Approve & Add Suggested Tasks to Board
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {ws.project.aiPlan.taskDistribution.map((dist, idx) => (
                          <div key={idx} className="rounded-lg border border-border bg-card p-3 space-y-1.5">
                            <div className="font-semibold text-foreground">{dist.role}</div>
                            <ul className="list-disc pl-4 text-[11px] text-muted-foreground space-y-0.5">
                              {dist.responsibilities.map((r, ri) => (
                                <li key={ri}>{r}</li>
                              ))}
                            </ul>
                            <div className="pt-1 border-t border-border/50 space-y-1">
                              {dist.suggestedTasks.map((st, si) => (
                                <div key={si} className="flex items-center justify-between gap-2 text-[11px]">
                                  <span className="font-medium">{st.title}</span>
                                  <Badge variant="secondary" className="text-[10px]">
                                    {st.estimatedHours}h · {st.priority}
                                  </Badge>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="rounded-lg border border-border p-3 space-y-1">
                        <div className="font-semibold text-foreground">8. Milestone Plan</div>
                        {ws.project.aiPlan.milestones.map((m, i) => (
                          <div key={i} className="text-muted-foreground">
                            • <span className="font-medium text-foreground">{m.title}</span> ({m.targetWeek}): {m.deliverable}
                          </div>
                        ))}
                      </div>
                      <div className="rounded-lg border border-border p-3 space-y-1">
                        <div className="font-semibold text-foreground">9. Testing Strategy</div>
                        <p className="text-muted-foreground leading-relaxed">
                          {ws.project.aiPlan.testingStrategy}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border p-3 space-y-1">
                        <div className="font-semibold text-foreground">10. Deployment Strategy</div>
                        <p className="text-muted-foreground leading-relaxed">
                          {ws.project.aiPlan.deploymentStrategy}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>
            </TabsContent>

            {/* 7. AI Task Assistant */}
            <TabsContent value="ai-assistant" className="mt-4 space-y-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Bot className="h-4 w-4 text-[var(--teamly)]" />
                    AI Task Assistant
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Grounded in your live project tasks and member workloads. Suggestions are never applied automatically.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "What tasks are currently blocking progress?",
                      "Suggest priority order for our open tasks",
                      "Break down our upcoming integration work into subtasks",
                      "Generate a QA testing checklist for this project",
                    ].map(cmd => (
                      <Button
                        key={cmd}
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-[11px]"
                        onClick={() => {
                          setAiTaskPrompt(cmd);
                          askTaskAssistantMutation.mutate({
                            projectId: ws.project.id,
                            actorStudentId: activeStudentId,
                            prompt: cmd,
                            aiSettings: workspace.aiSettings,
                          });
                        }}
                      >
                        {cmd}
                      </Button>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <Input
                      value={aiTaskPrompt}
                      onChange={e => setAiTaskPrompt(e.target.value)}
                      placeholder="Ask AI Task Assistant about tasks, priorities, blockers, or subtasks..."
                      className="text-xs"
                    />
                    <Button
                      size="sm"
                      className="bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                      disabled={!aiTaskPrompt.trim() || askTaskAssistantMutation.isPending}
                      onClick={() =>
                        askTaskAssistantMutation.mutate({
                          projectId: ws.project.id,
                          actorStudentId: activeStudentId,
                          prompt: aiTaskPrompt,
                          aiSettings: workspace.aiSettings,
                        })
                      }
                    >
                      {askTaskAssistantMutation.isPending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        "Analyze"
                      )}
                    </Button>
                  </div>

                  {aiTaskResult && (
                    <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-foreground">Assistant Response</span>
                        <Badge variant="outline" className="text-[10px]">
                          {aiTaskResult.provider}
                        </Badge>
                      </div>
                      <p className="text-foreground/90 leading-relaxed">{aiTaskResult.answer}</p>
                      <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                        {aiTaskResult.insights.map((ins, i) => (
                          <li key={i}>{ins}</li>
                        ))}
                      </ul>
                      {aiTaskResult.suggestedTasks.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-border">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">Suggested Tasks</span>
                            <Button
                              size="sm"
                              className="h-7 text-[11px] bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                              onClick={() =>
                                applyPlanTasksMutation.mutate({
                                  projectId: ws.project.id,
                                  actorStudentId: activeStudentId,
                                  tasksToCreate: aiTaskResult.suggestedTasks.map(t => ({
                                    title: t.title,
                                    description: t.description,
                                    priority: t.priority,
                                    estimatedHours: t.estimatedHours,
                                    tags: ["AI Assistant"],
                                  })),
                                })
                              }
                            >
                              Approve & Add to Kanban
                            </Button>
                          </div>
                          {aiTaskResult.suggestedTasks.map((st, i) => (
                            <div key={i} className="rounded border border-border bg-card p-2.5">
                              <div className="font-medium">{st.title}</div>
                              <div className="text-muted-foreground text-[11px]">
                                {st.description} · Suggested owner: {st.recommendedAssigneeName} ({st.estimatedHours}h)
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      )}

      {/* Create Task Dialog */}
      <Dialog open={createTaskOpen} onOpenChange={setCreateTaskOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Task</DialogTitle>
            <DialogDescription>Add a persisted task to the project board.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Task Title</Label>
              <Input
                value={taskTitle}
                onChange={e => setTaskTitle(e.target.value)}
                placeholder="e.g. Build patient discharge summary upload endpoint"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Description</Label>
              <Textarea rows={2} value={taskDesc} onChange={e => setTaskDesc(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Assignee</Label>
                <select
                  value={taskAssignee}
                  onChange={e => setTaskAssignee(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                >
                  <option value="">Unassigned</option>
                  {(ws?.members ?? []).map(m => (
                    <option key={m.studentId} value={m.studentId}>
                      {m.profile?.displayName ?? m.studentId} ({m.specialtyTitle})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Priority</Label>
                <select
                  value={taskPriority}
                  onChange={e =>
                    setTaskPriority(e.target.value as "low" | "medium" | "high" | "urgent")
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <Label className="text-xs">Column</Label>
                <select
                  value={taskStatus}
                  onChange={e => setTaskStatus(e.target.value as TaskStatus)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                >
                  {TASK_STATUSES.map(st => (
                    <option key={st} value={st}>
                      {TASK_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Est. Hours</Label>
                <Input
                  type="number"
                  min={1}
                  max={40}
                  value={taskHours}
                  onChange={e => setTaskHours(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Due Date</Label>
                <Input type="date" value={taskDue} onChange={e => setTaskDue(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Tags (comma-separated)</Label>
              <Input value={taskTags} onChange={e => setTaskTags(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateTaskOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!taskTitle.trim() || createTaskMutation.isPending}
              className="bg-[var(--teamly)] text-[var(--teamly-foreground)]"
              onClick={() => {
                if (!ws) return;
                createTaskMutation.mutate({
                  projectId: ws.project.id,
                  actorStudentId: activeStudentId,
                  title: taskTitle,
                  description: taskDesc,
                  assigneeStudentId: taskAssignee || null,
                  priority: taskPriority,
                  status: taskStatus,
                  dueDateIso: new Date(taskDue).toISOString(),
                  estimatedHours: taskHours,
                  tags: taskTags.split(",").map(s => s.trim()).filter(Boolean),
                });
              }}
            >
              Create Task
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Task Detail & Comments Dialog */}
      <Dialog open={Boolean(activeTask)} onOpenChange={() => setActiveTaskId(null)}>
        <DialogContent className="max-w-lg">
          {activeTask && (
            <>
              <DialogHeader>
                <DialogTitle className="text-base">{activeTask.title}</DialogTitle>
                <DialogDescription className="text-xs">
                  Assigned to {activeTask.assigneeName} · {activeTask.estimatedHours}h · Due{" "}
                  {new Date(activeTask.dueDateIso).toLocaleDateString()}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-xs">
                <p className="text-foreground/90 leading-relaxed">
                  {activeTask.description || "No description provided."}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Label className="text-xs">Move Status:</Label>
                  <select
                    value={activeTask.status}
                    onChange={e => handleMoveTask(activeTask.id, e.target.value as TaskStatus)}
                    className="h-8 rounded border border-input bg-background px-2 text-xs"
                  >
                    {TASK_STATUSES.map(st => (
                      <option key={st} value={st}>
                        {TASK_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 text-xs text-destructive ml-auto gap-1"
                    onClick={() =>
                      deleteTaskMutation.mutate({
                        taskId: activeTask.id,
                        actorStudentId: activeStudentId,
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>

                <div className="pt-2 border-t border-border space-y-2">
                  <div className="font-semibold flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5 text-[var(--teamly)]" />
                    Comments ({activeTask.comments.length})
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {activeTask.comments.map(c => (
                      <div key={c.id} className="rounded-lg bg-muted/40 p-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">{c.authorName}</span>
                          <span className="text-[10px] text-muted-foreground">
                            {new Date(c.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-muted-foreground mt-0.5">{c.content}</p>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      value={commentText}
                      onChange={e => setCommentText(e.target.value)}
                      placeholder="Write a comment or progress note..."
                      className="h-8 text-xs"
                    />
                    <Button
                      size="sm"
                      className="h-8 text-xs bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                      disabled={!commentText.trim() || addCommentMutation.isPending}
                      onClick={() =>
                        addCommentMutation.mutate({
                          taskId: activeTask.id,
                          authorStudentId: activeStudentId,
                          content: commentText,
                        })
                      }
                    >
                      Post
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
