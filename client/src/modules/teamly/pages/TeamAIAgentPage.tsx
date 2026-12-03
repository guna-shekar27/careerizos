import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { trpc } from "@/lib/trpc";
import { useTeamly } from "@/modules/teamly/context/TeamlyContext";
import { TeamlyHeaderBar } from "@/modules/teamly/components/TeamlyHeaderBar";
import {
  Bot,
  CheckCircle2,
  FileBarChart,
  Loader2,
  Send,
  ShieldAlert,
  Sparkles,
  XCircle,
} from "lucide-react";

const QUICK_COMMANDS = [
  "Analyze missing skills in our team",
  "Break our project into a two-week action plan",
  "Suggest task priorities based on current deadlines",
  "Prepare a hackathon presentation outline",
  "Identify current task blockers and dependencies",
];

export default function TeamAIAgentPage() {
  const { activeStudentId } = useTeamly();
  const { workspace } = useCareerOS();
  const utils = trpc.useUtils();

  const myTeamsQuery = trpc.teamly.listTeams.useQuery({
    viewerStudentId: activeStudentId,
    filter: "mine",
  });

  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [prompt, setPrompt] = useState("");

  useEffect(() => {
    const list = myTeamsQuery.data ?? [];
    if (list.length > 0 && !list.some(t => t.id === selectedTeamId)) {
      setSelectedTeamId(list[0].id);
    }
  }, [myTeamsQuery.data, selectedTeamId]);

  const agentQuery = trpc.teamly.getTeamAgentState.useQuery(
    { teamId: selectedTeamId, viewerStudentId: activeStudentId },
    { enabled: Boolean(selectedTeamId) }
  );

  const chatMutation = trpc.teamly.chatTeamAgent.useMutation({
    onSuccess: () => {
      setPrompt("");
      utils.teamly.getTeamAgentState.invalidate();
    },
    onError: err => toast.error(err.message),
  });

  const confirmActionMutation = trpc.teamly.confirmTeamAgentAction.useMutation({
    onSuccess: res => {
      toast.success(
        res.status === "applied"
          ? "Confirmed & applied AI proposal to your team workspace!"
          : "AI proposal dismissed."
      );
      utils.teamly.getTeamAgentState.invalidate();
      utils.teamly.getProjectWorkspace.invalidate();
      utils.teamly.getOverview.invalidate();
    },
    onError: err => toast.error(err.message),
  });

  const weeklyReportMutation = trpc.teamly.generateWeeklyReport.useMutation({
    onSuccess: res => {
      toast.success(`Weekly Team Intelligence Report generated (${res.provider})!`);
      utils.teamly.getTeamAgentState.invalidate();
    },
    onError: err => toast.error(err.message),
  });

  const handleSend = (overridePrompt?: string) => {
    const text = (overridePrompt ?? prompt).trim();
    if (!text || !selectedTeamId) return;
    chatMutation.mutate({
      teamId: selectedTeamId,
      studentId: activeStudentId,
      prompt: text,
      aiSettings: workspace.aiSettings,
    });
  };

  const latestReport = agentQuery.data?.reports[0] ?? null;

  return (
    <div className="max-w-7xl mx-auto">
      <TeamlyHeaderBar
        title="Team AI Agent & Weekly Intelligence Reports"
        subtitle="Context-aware collaboration copilot grounded strictly in your team's live roster, tasks, and milestones — requiring explicit confirmation before creating or editing records."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {(myTeamsQuery.data ?? []).length > 0 && (
              <select
                aria-label="Select Team"
                value={selectedTeamId}
                onChange={e => setSelectedTeamId(e.target.value)}
                className="h-8 rounded-md border border-input bg-background px-2.5 text-xs font-medium"
              >
                {(myTeamsQuery.data ?? []).map(t => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}
            <Button
              size="sm"
              className="h-8 text-xs gap-1.5 bg-[var(--teamly)] text-[var(--teamly-foreground)]"
              disabled={!selectedTeamId || weeklyReportMutation.isPending}
              onClick={() =>
                weeklyReportMutation.mutate({
                  teamId: selectedTeamId,
                  studentId: activeStudentId,
                  aiSettings: workspace.aiSettings,
                })
              }
            >
              {weeklyReportMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileBarChart className="h-3.5 w-3.5" />
              )}
              Generate Weekly Team Report
            </Button>
          </div>
        }
      />

      {!selectedTeamId ? (
        <Card>
          <CardContent className="p-8 text-center text-xs text-muted-foreground">
            Join or create a team to collaborate with the Team AI Agent.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Chat Panel */}
          <div className="lg:col-span-2 space-y-4">
            <Card className="flex flex-col min-h-[540px]">
              <CardHeader className="pb-2.5 border-b border-border">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Bot className="h-4 w-4 text-[var(--teamly)]" />
                    Team Collaboration Copilot
                  </CardTitle>
                  <Badge variant="outline" className="text-[10px] gap-1">
                    <ShieldAlert className="h-3 w-3 text-[var(--teamly)]" />
                    Grounded · Explicit Approval Required
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {QUICK_COMMANDS.map(cmd => (
                    <Button
                      key={cmd}
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 text-[11px]"
                      disabled={chatMutation.isPending}
                      onClick={() => handleSend(cmd)}
                    >
                      {cmd}
                    </Button>
                  ))}
                </div>
              </CardHeader>

              <CardContent className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[420px]">
                {agentQuery.isLoading ? (
                  <div className="flex items-center justify-center py-12 gap-2 text-xs text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--teamly)]" />
                    Loading team conversation...
                  </div>
                ) : (
                  (agentQuery.data?.messages ?? []).map(msg => (
                    <div
                      key={msg.id}
                      className={`rounded-xl border p-3.5 space-y-2 text-xs ${
                        msg.role === "user"
                          ? "ml-8 border-[var(--teamly)]/35 bg-[var(--teamly-muted)]/35"
                          : "mr-4 border-border bg-card"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">
                          {msg.role === "user" ? msg.authorName || "You" : "Teamly AI Agent"}
                        </span>
                        {msg.provider && (
                          <Badge variant="secondary" className="text-[10px]">
                            {msg.provider}
                          </Badge>
                        )}
                      </div>
                      <div className="whitespace-pre-wrap leading-relaxed text-foreground/90">
                        {msg.content}
                      </div>
                      {msg.reasoning && (
                        <div className="rounded bg-muted/40 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                          <span className="font-medium text-foreground">Grounding & Reasoning:</span>{" "}
                          {msg.reasoning}
                        </div>
                      )}

                      {msg.proposedAction && (
                        <div className="rounded-lg border border-[var(--teamly)]/45 bg-[var(--teamly-muted)]/30 p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-foreground flex items-center gap-1.5">
                              <Sparkles className="h-3.5 w-3.5 text-[var(--teamly)]" />
                              Proposed Action: {msg.proposedAction.label}
                            </span>
                            <Badge variant="outline" className="text-[10px]">
                              {msg.proposedAction.status.replace("_", " ")}
                            </Badge>
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            {msg.proposedAction.summary}
                          </p>
                          {Array.isArray(msg.proposedAction.payload?.items) && (
                            <ul className="list-disc pl-4 text-[11px] text-foreground/85 space-y-0.5">
                              {(msg.proposedAction.payload.items as string[]).map((it, i) => (
                                <li key={i}>{it}</li>
                              ))}
                            </ul>
                          )}
                          {msg.proposedAction.status === "pending_confirmation" && (
                            <div className="flex items-center gap-2 pt-1">
                              <Button
                                size="sm"
                                className="h-7 text-xs bg-[var(--teamly)] text-[var(--teamly-foreground)] gap-1"
                                disabled={confirmActionMutation.isPending}
                                onClick={() =>
                                  confirmActionMutation.mutate({
                                    teamId: selectedTeamId,
                                    messageId: msg.id,
                                    studentId: activeStudentId,
                                    decision: "apply",
                                  })
                                }
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Confirm & Apply
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs gap-1"
                                disabled={confirmActionMutation.isPending}
                                onClick={() =>
                                  confirmActionMutation.mutate({
                                    teamId: selectedTeamId,
                                    messageId: msg.id,
                                    studentId: activeStudentId,
                                    decision: "dismiss",
                                  })
                                }
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Dismiss
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </CardContent>

              <div className="p-3 border-t border-border flex gap-2">
                <Input
                  value={prompt}
                  onChange={e => setPrompt(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="Ask your Team AI Agent to plan sprints, review skill gaps, or draft a demo outline..."
                  className="text-xs"
                />
                <Button
                  size="sm"
                  className="bg-[var(--teamly)] text-[var(--teamly-foreground)] gap-1"
                  disabled={!prompt.trim() || chatMutation.isPending}
                  onClick={() => handleSend()}
                >
                  {chatMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  Send
                </Button>
              </div>
            </Card>
          </div>

          {/* Weekly Team Report Column */}
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-1.5">
                  <FileBarChart className="h-4 w-4 text-[var(--teamly)]" />
                  Latest Weekly Team Report
                </CardTitle>
                <CardDescription className="text-xs">
                  Synthesized directly from completed tasks, open items, blockers, and member workload.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {!latestReport ? (
                  <div className="rounded-lg border border-dashed border-border p-4 text-center text-muted-foreground space-y-2">
                    <p>No weekly report generated yet for this team.</p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      disabled={weeklyReportMutation.isPending}
                      onClick={() =>
                        weeklyReportMutation.mutate({
                          teamId: selectedTeamId,
                          studentId: activeStudentId,
                          aiSettings: workspace.aiSettings,
                        })
                      }
                    >
                      Generate First Report
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-foreground">
                        {latestReport.payload.weekLabel}
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        {latestReport.payload.milestoneProgressPct}% Milestones
                      </Badge>
                    </div>
                    <p className="text-foreground/90 leading-relaxed">
                      {latestReport.payload.executiveSummary}
                    </p>

                    <div className="rounded-lg bg-muted/40 p-2.5 space-y-1">
                      <div className="font-semibold">Team Workload Snapshot</div>
                      {latestReport.payload.teamWorkload.map((w, i) => (
                        <div key={i} className="flex items-center justify-between text-[11px]">
                          <span>{w.memberName}</span>
                          <span className="font-telemetry text-muted-foreground">
                            {w.activeTasks} tasks (~{w.estimatedHours}h) · {w.status}
                          </span>
                        </div>
                      ))}
                    </div>

                    {latestReport.payload.currentBlockers.length > 0 && (
                      <div className="rounded-lg border border-amber-500/35 bg-amber-500/5 p-2.5 space-y-1">
                        <div className="font-semibold text-amber-700 dark:text-amber-300">
                          Current Blockers
                        </div>
                        <ul className="list-disc pl-4 text-[11px] text-muted-foreground space-y-0.5">
                          {latestReport.payload.currentBlockers.map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="font-semibold">Recommended Next Actions</div>
                      <ul className="list-disc pl-4 text-[11px] text-muted-foreground space-y-0.5">
                        {latestReport.payload.recommendedNextActions.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
