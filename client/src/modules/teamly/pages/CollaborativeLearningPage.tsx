import React, { useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { trpc } from "@/lib/trpc";
import { useTeamly } from "@/modules/teamly/context/TeamlyContext";
import { TeamlyHeaderBar } from "@/modules/teamly/components/TeamlyHeaderBar";
import { STUDY_GROUP_CATEGORIES } from "@shared/teamly";
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Loader2,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";

export default function CollaborativeLearningPage() {
  const { activeStudentId, activePersonaName } = useTeamly();
  const { workspace } = useCareerOS();
  const utils = trpc.useUtils();

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [createOpen, setCreateOpen] = useState(false);
  const [gName, setGName] = useState("");
  const [gCategory, setGCategory] = useState<string>(STUDY_GROUP_CATEGORIES[0]);
  const [gDesc, setGDesc] = useState("");
  const [gTarget, setGTarget] = useState("Solve 4 problems & peer-review 1 solution each week");

  const [resourceInputs, setResourceInputs] = useState<Record<string, { title: string; content: string }>>({});
  const [reviewInputs, setReviewInputs] = useState<Record<string, string>>({});

  const groupsQuery = trpc.teamly.listStudyGroups.useQuery({
    viewerStudentId: activeStudentId,
    category: selectedCategory,
  });

  const invalidate = () => utils.teamly.listStudyGroups.invalidate();

  const createGroupMutation = trpc.teamly.createStudyGroup.useMutation({
    onSuccess: () => {
      toast.success("Study group created!");
      setCreateOpen(false);
      setGName("");
      setGDesc("");
      invalidate();
    },
    onError: err => toast.error(err.message),
  });

  const joinLeaveMutation = trpc.teamly.joinOrLeaveStudyGroup.useMutation({
    onSuccess: res => {
      toast.success(res.joined ? "Joined study group!" : "Left study group.");
      invalidate();
    },
  });

  const toggleChallengeMutation = trpc.teamly.toggleStudyChallengeComplete.useMutation({
    onSuccess: () => invalidate(),
  });

  const addResourceMutation = trpc.teamly.addStudyResource.useMutation({
    onSuccess: (_res, vars) => {
      toast.success("Resource shared with group.");
      setResourceInputs(prev => ({ ...prev, [vars.groupId]: { title: "", content: "" } }));
      invalidate();
    },
  });

  const addReviewMutation = trpc.teamly.addResourcePeerReview.useMutation({
    onSuccess: (_res, vars) => {
      toast.success("Peer review posted.");
      setReviewInputs(prev => ({ ...prev, [vars.resourceId]: "" }));
      invalidate();
    },
  });

  const generateStudyPlanMutation = trpc.teamly.generateAIStudyPlan.useMutation({
    onSuccess: res => {
      toast.success(`AI Study Group Plan generated (${res.provider}).`);
      invalidate();
    },
    onError: err => toast.error(err.message),
  });

  return (
    <div className="max-w-7xl mx-auto">
      <TeamlyHeaderBar
        title="Collaborative Learning & Study Groups"
        subtitle="Learn alongside peers across 9 CS & AI tracks — tackle weekly challenges, share study notes with peer review, and generate structured AI cohort plans."
        actions={
          <Button
            size="sm"
            className="h-8 text-xs gap-1.5 bg-[var(--teamly)] text-[var(--teamly-foreground)]"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="h-3.5 w-3.5" />
            Create Study Group
          </Button>
        }
      />

      {/* 9-Category Filter Bar */}
      <div className="flex flex-wrap gap-1.5 mb-5">
        {["All", ...STUDY_GROUP_CATEGORIES].map(cat => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
              selectedCategory === cat
                ? "border-[var(--teamly)] bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {groupsQuery.isLoading ? (
        <div className="flex min-h-[35vh] items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--teamly)]" />
          Loading study groups...
        </div>
      ) : (groupsQuery.data ?? []).length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-xs text-muted-foreground">
            No study groups in this category yet. Click "Create Study Group" to start one!
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          {(groupsQuery.data ?? []).map(group => {
            const resDraft = resourceInputs[group.id] ?? { title: "", content: "" };
            return (
              <Card key={group.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="text-base">{group.name}</CardTitle>
                        <Badge variant="outline" className="text-[10px]">
                          {group.topicCategory}
                        </Badge>
                        {group.isDemo && (
                          <Badge variant="secondary" className="text-[10px]">
                            Demo Data
                          </Badge>
                        )}
                      </div>
                      <CardDescription className="text-xs mt-1">{group.description}</CardDescription>
                      <div className="mt-1.5 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">Weekly Target:</span>{" "}
                        {group.weeklyTarget} · {group.members.length} members ({group.collaborationMode})
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs gap-1"
                        disabled={generateStudyPlanMutation.isPending}
                        onClick={() =>
                          generateStudyPlanMutation.mutate({
                            groupId: group.id,
                            aiSettings: workspace.aiSettings,
                          })
                        }
                      >
                        {generateStudyPlanMutation.isPending &&
                        generateStudyPlanMutation.variables?.groupId === group.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5 text-[var(--teamly)]" />
                        )}
                        AI Study Assistant
                      </Button>
                      <Button
                        size="sm"
                        variant={group.isMember ? "outline" : "default"}
                        className={
                          group.isMember
                            ? "h-8 text-xs"
                            : "h-8 text-xs bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                        }
                        onClick={() =>
                          joinLeaveMutation.mutate({
                            groupId: group.id,
                            studentId: activeStudentId,
                          })
                        }
                      >
                        <Users className="h-3.5 w-3.5 mr-1" />
                        {group.isMember ? "Joined (Leave)" : "Join Group"}
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Group Challenges */}
                    <div className="rounded-lg border border-border p-3 space-y-2">
                      <div className="font-semibold text-foreground">Group Practice Challenges</div>
                      {group.challenges.length === 0 ? (
                        <p className="text-muted-foreground">No active challenges yet.</p>
                      ) : (
                        group.challenges.map(ch => {
                          const done = ch.completedByStudentIds.includes(activeStudentId);
                          return (
                            <div
                              key={ch.id}
                              className="flex items-start justify-between gap-2 rounded-md border border-border/70 bg-muted/20 p-2.5"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  toggleChallengeMutation.mutate({
                                    challengeId: ch.id,
                                    studentId: activeStudentId,
                                  })
                                }
                                className="flex items-start gap-2 text-left flex-1"
                              >
                                {done ? (
                                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                                ) : (
                                  <Circle className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                                )}
                                <div>
                                  <div className="font-medium text-foreground">{ch.title}</div>
                                  <div className="text-[11px] text-muted-foreground">
                                    {ch.description}
                                  </div>
                                </div>
                              </button>
                              <Badge variant="secondary" className="text-[10px] shrink-0">
                                {ch.completedByStudentIds.length} done
                              </Badge>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Shared Resources & Peer Reviews */}
                    <div className="rounded-lg border border-border p-3 space-y-2.5">
                      <div className="font-semibold text-foreground flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5 text-[var(--teamly)]" />
                        Shared Resources & Peer Reviews
                      </div>
                      {group.resources.map(res => (
                        <div key={res.id} className="rounded-md border border-border/70 bg-card p-2.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium">{res.title}</span>
                            <Badge variant="outline" className="text-[10px]">
                              {res.authorName}
                            </Badge>
                          </div>
                          <p className="text-[11px] text-muted-foreground">{res.urlOrContent}</p>
                          {res.peerReviews.length > 0 && (
                            <div className="pl-2 border-l-2 border-[var(--teamly)]/40 space-y-1">
                              {res.peerReviews.map((pr, idx) => (
                                <div key={idx} className="text-[11px] text-muted-foreground">
                                  <span className="font-medium text-foreground">
                                    {pr.authorName}:
                                  </span>{" "}
                                  {pr.note}
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="flex gap-1.5 pt-1">
                            <Input
                              value={reviewInputs[res.id] ?? ""}
                              onChange={e =>
                                setReviewInputs(prev => ({ ...prev, [res.id]: e.target.value }))
                              }
                              placeholder="Add constructive peer review..."
                              className="h-7 text-[11px]"
                            />
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-[11px]"
                              onClick={() => {
                                const note = (reviewInputs[res.id] ?? "").trim();
                                if (!note) return;
                                addReviewMutation.mutate({
                                  resourceId: res.id,
                                  authorStudentId: activeStudentId,
                                  authorName: activePersonaName,
                                  note,
                                });
                              }}
                            >
                              Review
                            </Button>
                          </div>
                        </div>
                      ))}

                      {group.isMember && (
                        <div className="pt-2 border-t border-border/60 space-y-1.5">
                          <div className="flex gap-1.5">
                            <Input
                              placeholder="Resource title..."
                              value={resDraft.title}
                              onChange={e =>
                                setResourceInputs(prev => ({
                                  ...prev,
                                  [group.id]: { ...resDraft, title: e.target.value },
                                }))
                              }
                              className="h-7 text-[11px]"
                            />
                            <Input
                              placeholder="Notes or link..."
                              value={resDraft.content}
                              onChange={e =>
                                setResourceInputs(prev => ({
                                  ...prev,
                                  [group.id]: { ...resDraft, content: e.target.value },
                                }))
                              }
                              className="h-7 text-[11px]"
                            />
                            <Button
                              size="sm"
                              className="h-7 text-[11px] bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                              onClick={() => {
                                if (!resDraft.title.trim() || !resDraft.content.trim()) return;
                                addResourceMutation.mutate({
                                  groupId: group.id,
                                  authorStudentId: activeStudentId,
                                  title: resDraft.title,
                                  urlOrContent: resDraft.content,
                                });
                              }}
                            >
                              Share
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* AI Study Plan Output */}
                  {group.aiStudyPlan && (
                    <div className="rounded-xl border border-[var(--teamly)]/40 bg-[var(--teamly-muted)]/25 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-foreground flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5 text-[var(--teamly)]" />
                          AI Group Study Plan & Revision Schedule
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {group.aiStudyPlan.provider}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                        {group.aiStudyPlan.weeklyPlan.map((wk, i) => (
                          <div key={i} className="rounded-lg border border-border bg-card p-2.5">
                            <div className="font-semibold">
                              {wk.week}: {wk.topic}
                            </div>
                            <ul className="list-disc pl-4 mt-1 text-[11px] text-muted-foreground space-y-0.5">
                              {wk.tasks.map((t, ti) => (
                                <li key={ti}>{t}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[11px]">
                        <div className="rounded-lg border border-border bg-card p-2.5">
                          <div className="font-semibold mb-1">Recommended Practice Challenges</div>
                          <ul className="list-disc pl-4 text-muted-foreground space-y-0.5">
                            {group.aiStudyPlan.practiceChallenges.map((c, i) => (
                              <li key={i}>{c}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="rounded-lg border border-border bg-card p-2.5">
                          <div className="font-semibold mb-1">Spaced Revision Schedule</div>
                          <ul className="list-disc pl-4 text-muted-foreground space-y-0.5">
                            {group.aiStudyPlan.revisionSchedule.map((r, i) => (
                              <li key={i}>{r}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Study Group Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Study Group</DialogTitle>
            <DialogDescription>
              Start a peer learning circle around a shared skill or interview track.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Group Name</Label>
              <Input value={gName} onChange={e => setGName(e.target.value)} placeholder="e.g. Cloud & Docker Study Sprint" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Topic Category</Label>
              <select
                value={gCategory}
                onChange={e => setGCategory(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
              >
                {STUDY_GROUP_CATEGORIES.map(c => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Description</Label>
              <Textarea rows={2} value={gDesc} onChange={e => setGDesc(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Weekly Target</Label>
              <Input value={gTarget} onChange={e => setGTarget(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!gName.trim() || !gDesc.trim() || createGroupMutation.isPending}
              className="bg-[var(--teamly)] text-[var(--teamly-foreground)]"
              onClick={() =>
                createGroupMutation.mutate({
                  creatorStudentId: activeStudentId,
                  name: gName,
                  topicCategory: gCategory,
                  description: gDesc,
                  weeklyTarget: gTarget,
                })
              }
            >
              Create Group
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
