import React, { useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { useTeamly } from "@/modules/teamly/context/TeamlyContext";
import { TeamlyHeaderBar } from "@/modules/teamly/components/TeamlyHeaderBar";
import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  Loader2,
  MessageSquareHeart,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

export default function ContributionsPage() {
  const { activeStudentId, syncAchievementToCareerOS } = useTeamly();
  const utils = trpc.useUtils();

  const [selectedTeamId, setSelectedTeamId] = useState<string>("");
  const [fbTargetId, setFbTargetId] = useState("");
  const [fbProjectId, setFbProjectId] = useState("");
  const [ratings, setRatings] = useState({
    technical: 5,
    collaboration: 5,
    communication: 5,
    reliability: 5,
    problemSolving: 5,
  });
  const [fbComment, setFbComment] = useState("");

  const query = trpc.teamly.getContributionIntelligence.useQuery({
    studentId: activeStudentId,
    teamId: selectedTeamId || undefined,
  });

  const feedbackMutation = trpc.teamly.submitPeerFeedback.useMutation({
    onSuccess: () => {
      toast.success("Constructive peer feedback saved!");
      setFbComment("");
      utils.teamly.getContributionIntelligence.invalidate();
    },
    onError: err => toast.error(err.message),
  });

  const careerSyncMutation = trpc.teamly.approveCareerSync.useMutation({
    onSuccess: (res, vars) => {
      if (vars.action === "approve") {
        syncAchievementToCareerOS(res.achievement);
      } else {
        toast.info("Achievement sync dismissed.");
      }
      utils.teamly.getContributionIntelligence.invalidate();
      utils.teamly.getOverview.invalidate();
    },
    onError: err => toast.error(err.message),
  });

  const data = query.data;
  const peers = (data?.teamSummary.memberBreakdown ?? []).filter(
    m => m.studentId !== activeStudentId
  );

  return (
    <div className="max-w-7xl mx-auto">
      <TeamlyHeaderBar
        title="Contribution Intelligence & CareerizOS Sync"
        subtitle="Track authentic deliverables, workload balance, constructive peer feedback, and explicitly approve completed team projects to sync into your CareerizOS portfolio."
        actions={
          data && data.availableTeams.length > 0 && (
            <select
              aria-label="Select Team"
              value={data.selectedTeamId}
              onChange={e => setSelectedTeamId(e.target.value)}
              className="h-8 rounded-md border border-input bg-background px-2.5 text-xs font-medium"
            >
              {data.availableTeams.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )
        }
      />

      {query.isError ? (
        <Card>
          <CardContent className="p-6 text-center space-y-2 text-xs text-destructive">
            <p>{query.error?.message || "Failed to load contribution analytics."}</p>
            <Button size="sm" variant="outline" onClick={() => query.refetch()}>
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : query.isLoading || !data ? (
        <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--teamly)]" />
          Calculating contribution intelligence...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Module 13: CareerizOS Career Sync Section */}
          <Card className="border-[var(--teamly)]/40 bg-gradient-to-br from-[var(--teamly-muted)]/50 via-card to-card">
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[var(--teamly)]" />
                    CareerizOS Portfolio & Skill Sync (Explicit Student Approval)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Completed collaborative projects are never auto-synced or falsely verified. Review your role, completed tasks, and demonstrated skills before adding them to CareerizOS Build Studio & Readiness.
                  </CardDescription>
                </div>
                <Link href="/studio">
                  <Button variant="outline" size="sm" className="h-8 text-xs gap-1">
                    Open CareerizOS Build Studio
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.achievements.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-4 text-xs text-muted-foreground">
                  Mark a project as <strong>Completed</strong> in Project Workspace to generate a reviewable CareerizOS portfolio achievement record.
                </div>
              ) : (
                data.achievements.map(ach => (
                  <div
                    key={ach.id}
                    className="rounded-xl border border-border bg-card p-4 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Award className="h-4 w-4 text-[var(--teamly)]" />
                          <span className="text-sm font-bold">{ach.projectName}</span>
                          <Badge variant="secondary" className="text-[10px]">
                            Role: {ach.roleTitle}
                          </Badge>
                          {ach.syncedToCareerOS ? (
                            <Badge className="bg-emerald-600 text-white text-[10px] gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              Synced to CareerizOS
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] border-amber-500/40 text-amber-700 dark:text-amber-300">
                              {ach.approvalStatus.replace("_", " ")}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {ach.recommendationText}
                        </p>
                      </div>

                      {!ach.syncedToCareerOS && ach.approvalStatus === "pending_review" && (
                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            size="sm"
                            className="h-8 text-xs bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                            disabled={careerSyncMutation.isPending}
                            onClick={() =>
                              careerSyncMutation.mutate({
                                achievementId: ach.id,
                                studentId: activeStudentId,
                                action: "approve",
                              })
                            }
                          >
                            Approve & Sync to CareerizOS
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs"
                            disabled={careerSyncMutation.isPending}
                            onClick={() =>
                              careerSyncMutation.mutate({
                                achievementId: ach.id,
                                studentId: activeStudentId,
                                action: "dismiss",
                              })
                            }
                          >
                            Dismiss
                          </Button>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <div className="rounded-lg bg-muted/30 p-2.5">
                        <div className="font-semibold mb-1">Completed Tasks</div>
                        <ul className="list-disc pl-4 text-muted-foreground space-y-0.5">
                          {ach.completedTasks.map((t, i) => (
                            <li key={i}>{t}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-lg bg-muted/30 p-2.5">
                        <div className="font-semibold mb-1">Approved Deliverables</div>
                        <ul className="list-disc pl-4 text-muted-foreground space-y-0.5">
                          {ach.approvedDeliverables.map((d, i) => (
                            <li key={i}>{d}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-lg bg-muted/30 p-2.5">
                        <div className="font-semibold mb-1">Demonstrated Skills (Self-Reported)</div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {ach.demonstratedSkills.map(s => (
                            <Badge key={s} variant="secondary" className="text-[10px]">
                              {s}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Individual & Team Metrics (Real Work Only, No Vanity Leaderboards) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "My Assigned Tasks", val: data.individual.assignedTasks },
              { label: "My Completed Tasks", val: data.individual.completedTasks },
              { label: "Team Project Progress", val: `${data.teamSummary.projectProgressPct}%` },
              { label: "Milestones Reached", val: `${data.teamSummary.milestoneCompletionPct}%` },
            ].map(item => (
              <Card key={item.label}>
                <CardContent className="p-4">
                  <div className="text-[11px] font-medium text-muted-foreground">{item.label}</div>
                  <div className="mt-1 font-telemetry text-2xl font-bold text-foreground">
                    {item.val}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Workload & Contribution Bar Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Team Work Distribution (Assigned vs Completed)</CardTitle>
                <CardDescription className="text-xs">
                  Reflects real persisted tasks to help spot workload imbalances — never ranked as a vanity leaderboard.
                </CardDescription>
              </CardHeader>
              <CardContent
                className="h-64"
                role="img"
                aria-label={`Team work distribution bar chart: ${data.teamSummary.memberBreakdown
                  .map(m => `${m.displayName} ${m.completedCount} completed of ${m.assignedCount} assigned`)
                  .join(", ")}`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.teamSummary.memberBreakdown}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="displayName" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="assignedCount" name="Assigned Tasks" fill="#0891B2" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="completedCount" name="Completed Tasks" fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Member Deliverable Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                {data.teamSummary.memberBreakdown.map(m => (
                  <div
                    key={m.studentId}
                    className="rounded-lg border border-border p-3 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-semibold">
                        {m.displayName}{" "}
                        <Badge variant="secondary" className="ml-1 text-[10px]">
                          {m.specialtyTitle}
                        </Badge>
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        {m.completedCount} done · {m.inProgressCount} active · {m.blockedCount} with dependencies
                      </div>
                    </div>
                    <span className="font-telemetry text-xs font-semibold text-[var(--teamly)]">
                      ~{m.estimatedHours}h
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* 5-Dimension Constructive Peer Feedback */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-1.5">
                  <MessageSquareHeart className="h-4 w-4 text-[var(--teamly)]" />
                  Share Constructive Peer Feedback
                </CardTitle>
                <CardDescription className="text-xs">
                  Project-contextual feedback only — restricted to teammates collaborating on the same project.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {peers.length === 0 ? (
                  <p className="text-muted-foreground">
                    Join a team with teammates to exchange project feedback.
                  </p>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <Label className="text-xs">Teammate</Label>
                        <select
                          aria-label="Select teammate for feedback"
                          value={fbTargetId || peers[0]?.studentId || ""}
                          onChange={e => setFbTargetId(e.target.value)}
                          className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                        >
                          {peers.map(p => (
                            <option key={p.studentId} value={p.studentId}>
                              {p.displayName} ({p.specialtyTitle})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Project Context</Label>
                        <select
                          aria-label="Select project context for feedback"
                          value={fbProjectId || data.teamSummary.projects[0]?.id || ""}
                          onChange={e => setFbProjectId(e.target.value)}
                          className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                        >
                          {data.teamSummary.projects.map(p => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {(
                        [
                          ["technical", "Technical"],
                          ["collaboration", "Teamwork"],
                          ["communication", "Comms"],
                          ["reliability", "Reliability"],
                          ["problemSolving", "Problem Solv."],
                        ] as const
                      ).map(([key, label]) => (
                        <div key={key} className="space-y-1">
                          <Label className="text-[10px]">{label}</Label>
                          <select
                            aria-label={`${label} rating out of 5`}
                            value={ratings[key]}
                            onChange={e =>
                              setRatings(prev => ({ ...prev, [key]: Number(e.target.value) }))
                            }
                            className="h-8 w-full rounded-md border border-input bg-background px-1.5 text-xs font-telemetry"
                          >
                            {[5, 4, 3, 2, 1].map(n => (
                              <option key={n} value={n}>
                                {n}/5
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>

                    <Textarea
                      rows={3}
                      value={fbComment}
                      onChange={e => setFbComment(e.target.value)}
                      placeholder="Highlight specific deliverables, strengths, or helpful collaboration moments..."
                    />
                    <Button
                      size="sm"
                      className="bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                      disabled={fbComment.trim().length < 5 || feedbackMutation.isPending}
                      onClick={() =>
                        feedbackMutation.mutate({
                          teamId: data.selectedTeamId,
                          projectId: fbProjectId || data.teamSummary.projects[0]?.id || "",
                          fromStudentId: activeStudentId,
                          toStudentId: fbTargetId || peers[0]?.studentId || "",
                          ...ratings,
                          comment: fbComment,
                        })
                      }
                    >
                      Submit Peer Feedback
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Recorded Project Peer Feedback
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs max-h-80 overflow-y-auto">
                {data.feedback.length === 0 ? (
                  <p className="text-muted-foreground">No peer feedback recorded yet.</p>
                ) : (
                  data.feedback.map(f => (
                    <div key={f.id} className="rounded-lg border border-border p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">
                          {f.fromName} → {f.toName}
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {f.projectName}
                        </Badge>
                      </div>
                      <p className="text-foreground/85 leading-relaxed">"{f.comment}"</p>
                      <div className="flex flex-wrap gap-2 font-telemetry text-[10px] text-muted-foreground">
                        <span>Tech {f.technical}/5</span>
                        <span>Collab {f.collaboration}/5</span>
                        <span>Comms {f.communication}/5</span>
                        <span>Reliab {f.reliability}/5</span>
                        <span>Prob {f.problemSolving}/5</span>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
