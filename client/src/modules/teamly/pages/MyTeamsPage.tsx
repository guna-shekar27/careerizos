import React, { useEffect, useState } from "react";
import { Link } from "wouter";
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
import { trpc } from "@/lib/trpc";
import { useTeamly } from "@/modules/teamly/context/TeamlyContext";
import { TeamlyHeaderBar } from "@/modules/teamly/components/TeamlyHeaderBar";
import {
  TEAM_ROLES,
  canManageTeam,
  canRemoveOrTransfer,
  canTransferOwnership,
  type TeamRole,
} from "@shared/teamly";
import {
  ArrowRight,
  Crown,
  FolderPlus,
  Loader2,
  LogOut,
  Plus,
  Settings,
  Shield,
  UserMinus,
  Users,
} from "lucide-react";

export default function MyTeamsPage() {
  const { activeStudentId } = useTeamly();
  const utils = trpc.useUtils();

  const [selectedTeamId, setSelectedTeamId] = useState<string>("");
  const [createTeamOpen, setCreateTeamOpen] = useState(false);
  const [createProjectOpen, setCreateProjectOpen] = useState(false);

  // Create team form
  const [tName, setTName] = useState("");
  const [tDesc, setTDesc] = useState("");
  const [tCategory, setTCategory] = useState("AI/ML");
  const [tObjective, setTObjective] = useState("");
  const [tSkills, setTSkills] = useState("Python, React, Node.js, UI/UX");
  const [tOpenRoles, setTOpenRoles] = useState("Frontend Developer, Backend Developer, Designer");
  const [tSize, setTSize] = useState(4);
  const [tMode, setTMode] = useState<"Remote" | "Offline" | "Hybrid">("Remote");

  // Create project form
  const [pName, setPName] = useState("");
  const [pProblem, setPProblem] = useState("");
  const [pSolution, setPSolution] = useState("");
  const [pCategory, setPCategory] = useState("AI/ML");
  const [pStack, setPStack] = useState("React, TypeScript, Node.js, MySQL");
  const [pDifficulty, setPDifficulty] = useState<"Beginner" | "Intermediate" | "Advanced">("Intermediate");
  const [pTimeline, setPTimeline] = useState("4 Weeks");

  // Settings form
  const [sStatus, setSStatus] = useState<"recruiting" | "full" | "closed">("recruiting");
  const [sSize, setSSize] = useState(5);
  const [sOpenPositions, setSOpenPositions] = useState("");

  const myTeamsQuery = trpc.teamly.listTeams.useQuery({
    viewerStudentId: activeStudentId,
    filter: "mine",
  });

  useEffect(() => {
    const list = myTeamsQuery.data ?? [];
    if (list.length > 0 && !list.some(t => t.id === selectedTeamId)) {
      setSelectedTeamId(list[0].id);
    }
  }, [myTeamsQuery.data, selectedTeamId]);

  const detailQuery = trpc.teamly.getTeamDetail.useQuery(
    { teamId: selectedTeamId, viewerStudentId: activeStudentId },
    { enabled: Boolean(selectedTeamId) }
  );

  useEffect(() => {
    if (detailQuery.data?.team) {
      setSStatus(detailQuery.data.team.recruitmentStatus);
      setSSize(detailQuery.data.team.preferredSize);
      setSOpenPositions(detailQuery.data.team.openPositions.join(", "));
    }
  }, [detailQuery.data?.team]);

  const invalidateAll = () => {
    utils.teamly.listTeams.invalidate();
    utils.teamly.getTeamDetail.invalidate();
    utils.teamly.getOverview.invalidate();
  };

  const createTeamMutation = trpc.teamly.createTeam.useMutation({
    onSuccess: created => {
      toast.success(`Team "${created.name}" created!`);
      setCreateTeamOpen(false);
      setTName("");
      setTDesc("");
      setTObjective("");
      setSelectedTeamId(created.id);
      invalidateAll();
    },
    onError: err => toast.error(err.message),
  });

  const createProjectMutation = trpc.teamly.createProject.useMutation({
    onSuccess: created => {
      toast.success(`Project "${created.name}" created!`);
      setCreateProjectOpen(false);
      setPName("");
      setPProblem("");
      setPSolution("");
      invalidateAll();
      utils.teamly.listProjects.invalidate();
    },
    onError: err => toast.error(err.message),
  });

  const respondJoinMutation = trpc.teamly.respondJoinRequest.useMutation({
    onSuccess: res => {
      toast.success(res.status === "approved" ? "Member added to team!" : "Join request declined.");
      invalidateAll();
    },
    onError: err => toast.error(err.message),
  });

  const updateRoleMutation = trpc.teamly.updateMemberRole.useMutation({
    onSuccess: () => {
      toast.success("Member role updated.");
      invalidateAll();
    },
    onError: err => toast.error(err.message),
  });

  const removeLeaveMutation = trpc.teamly.removeOrLeaveMember.useMutation({
    onSuccess: () => {
      toast.success("Roster updated.");
      invalidateAll();
    },
    onError: err => toast.error(err.message),
  });

  const transferMutation = trpc.teamly.transferOwnership.useMutation({
    onSuccess: () => {
      toast.success("Ownership transferred.");
      invalidateAll();
    },
    onError: err => toast.error(err.message),
  });

  const updateSettingsMutation = trpc.teamly.updateTeamSettings.useMutation({
    onSuccess: () => {
      toast.success("Team settings saved.");
      invalidateAll();
    },
    onError: err => toast.error(err.message),
  });

  const detail = detailQuery.data;
  const myRole = detail?.myMembership?.role;

  return (
    <div className="max-w-7xl mx-auto">
      <TeamlyHeaderBar
        title="My Teams & Role Management"
        subtitle="Create multidisciplinary teams, manage roles & permissions, review join requests, and launch collaborative project workspaces."
        actions={
          <Button
            size="sm"
            className="h-8 gap-1.5 bg-[var(--teamly)] text-[var(--teamly-foreground)]"
            onClick={() => setCreateTeamOpen(true)}
          >
            <Plus className="h-3.5 w-3.5" />
            Create Team
          </Button>
        }
      />

      {myTeamsQuery.isLoading ? (
        <div className="flex min-h-[35vh] items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--teamly)]" />
          Loading your teams...
        </div>
      ) : (myTeamsQuery.data ?? []).length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center space-y-3">
            <Users className="h-8 w-8 mx-auto text-[var(--teamly)]" />
            <div className="text-sm font-medium">You aren't part of a team yet.</div>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Create your own project team or apply to a recruiting student squad in Find a Team.
            </p>
            <div className="flex justify-center gap-2">
              <Button
                size="sm"
                className="bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                onClick={() => setCreateTeamOpen(true)}
              >
                Create Team
              </Button>
              <Link href="/teamly/find-team">
                <Button size="sm" variant="outline">
                  Browse Recruiting Teams
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Team Selector List */}
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1">
              Your Teams ({myTeamsQuery.data?.length ?? 0})
            </div>
            {(myTeamsQuery.data ?? []).map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTeamId(t.id)}
                className={`w-full rounded-xl border p-3 text-left transition-colors ${
                  selectedTeamId === t.id
                    ? "border-[var(--teamly)] bg-[var(--teamly-muted)]/50"
                    : "border-border bg-card hover:border-[var(--teamly)]/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold truncate">{t.name}</span>
                  <Badge variant="secondary" className="text-[10px]">
                    {t.memberCount}/{t.preferredSize}
                  </Badge>
                </div>
                <div className="mt-1 text-[11px] text-muted-foreground flex items-center justify-between">
                  <span>{t.category}</span>
                  <span className="text-[var(--teamly)] font-medium">
                    {t.myMembership?.role}
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* Selected Team Detail Workbench */}
          <div className="lg:col-span-3">
            {detailQuery.isLoading || !detail ? (
              <Card>
                <CardContent className="p-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--teamly)]" />
                  Loading team workspace...
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className="h-3.5 w-3.5 rounded-full"
                            style={{ backgroundColor: detail.team.avatarColor }}
                          />
                          <CardTitle className="text-lg">{detail.team.name}</CardTitle>
                          <Badge variant="outline" className="text-[11px]">
                            {detail.team.recruitmentStatus}
                          </Badge>
                          {detail.team.isDemo && (
                            <Badge variant="secondary" className="text-[10px]">
                              Demo Data
                            </Badge>
                          )}
                        </div>
                        <CardDescription className="text-xs mt-1">
                          {detail.team.objective}
                        </CardDescription>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          className="h-8 text-xs gap-1.5 bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                          onClick={() => setCreateProjectOpen(true)}
                        >
                          <FolderPlus className="h-3.5 w-3.5" />
                          New Project
                        </Button>
                        {myRole && myRole !== "Team Owner" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 text-xs gap-1 text-destructive"
                            onClick={() =>
                              removeLeaveMutation.mutate({
                                teamId: detail.team.id,
                                actorStudentId: activeStudentId,
                                targetStudentId: activeStudentId,
                              })
                            }
                          >
                            <LogOut className="h-3.5 w-3.5" />
                            Leave Team
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                </Card>

                <Tabs defaultValue="members">
                  <TabsList className="flex-wrap h-auto">
                    <TabsTrigger value="members" className="text-xs">
                      Members ({detail.members.length}/{detail.team.preferredSize})
                    </TabsTrigger>
                    <TabsTrigger value="projects" className="text-xs">
                      Projects ({detail.projects.length})
                    </TabsTrigger>
                    <TabsTrigger value="requests" className="text-xs">
                      Join Requests & Invites (
                      {detail.joinRequests.filter(r => r.status === "pending").length})
                    </TabsTrigger>
                    <TabsTrigger value="activity" className="text-xs">
                      Activity Log
                    </TabsTrigger>
                    {canManageTeam(myRole) && (
                      <TabsTrigger value="settings" className="text-xs">
                        <Settings className="h-3.5 w-3.5 mr-1" />
                        Settings
                      </TabsTrigger>
                    )}
                  </TabsList>

                  {/* Members & RBAC */}
                  <TabsContent value="members" className="space-y-2.5 mt-3">
                    {detail.members.map(m => (
                      <Card key={m.id}>
                        <CardContent className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <span
                              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white shrink-0"
                              style={{
                                backgroundColor: m.profile?.avatarColor ?? "#0891B2",
                              }}
                            >
                              {(m.profile?.displayName ?? m.studentId).slice(0, 2).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-sm font-semibold">
                                  {m.profile?.displayName ?? m.studentId}
                                </span>
                                <Badge variant="secondary" className="text-[10px]">
                                  {m.specialtyTitle}
                                </Badge>
                                <Badge
                                  variant="outline"
                                  className="text-[10px] border-[var(--teamly)]/40 text-[var(--teamly)] gap-1"
                                >
                                  {m.role === "Team Owner" ? (
                                    <Crown className="h-2.5 w-2.5" />
                                  ) : (
                                    <Shield className="h-2.5 w-2.5" />
                                  )}
                                  {m.role}
                                </Badge>
                              </div>
                              {m.customResponsibilities.length > 0 && (
                                <p className="text-[11px] text-muted-foreground mt-1">
                                  {m.customResponsibilities.join(" · ")}
                                </p>
                              )}
                            </div>
                          </div>

                          {canManageTeam(myRole) && m.role !== "Team Owner" && (
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <select
                                aria-label={`Role for ${m.profile?.displayName ?? m.studentId}`}
                                value={m.role}
                                onChange={e =>
                                  updateRoleMutation.mutate({
                                    teamId: detail.team.id,
                                    actorStudentId: activeStudentId,
                                    targetStudentId: m.studentId,
                                    role: e.target.value as TeamRole,
                                  })
                                }
                                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                              >
                                {TEAM_ROLES.filter(r => r !== "Team Owner").map(r => (
                                  <option key={r} value={r}>
                                    {r}
                                  </option>
                                ))}
                              </select>
                              {canTransferOwnership(myRole) && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 text-xs gap-1"
                                  onClick={() =>
                                    transferMutation.mutate({
                                      teamId: detail.team.id,
                                      actorStudentId: activeStudentId,
                                      newOwnerStudentId: m.studentId,
                                    })
                                  }
                                >
                                  <Crown className="h-3 w-3" />
                                  Make Owner
                                </Button>
                              )}
                              {canRemoveOrTransfer(myRole) && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 text-xs text-destructive"
                                  onClick={() =>
                                    removeLeaveMutation.mutate({
                                      teamId: detail.team.id,
                                      actorStudentId: activeStudentId,
                                      targetStudentId: m.studentId,
                                    })
                                  }
                                >
                                  <UserMinus className="h-3.5 w-3.5" />
                                </Button>
                              )}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </TabsContent>

                  {/* Team Projects */}
                  <TabsContent value="projects" className="space-y-3 mt-3">
                    {detail.projects.length === 0 ? (
                      <Card>
                        <CardContent className="p-6 text-center text-xs text-muted-foreground">
                          No projects created yet for this team. Click "New Project" above to start.
                        </CardContent>
                      </Card>
                    ) : (
                      detail.projects.map(proj => (
                        <Card key={proj.id}>
                          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold">{proj.name}</span>
                                <Badge variant="secondary" className="text-[10px]">
                                  {proj.status}
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                {proj.problemStatement}
                              </p>
                              <div className="flex flex-wrap gap-1 mt-2">
                                {proj.techStack.map(t => (
                                  <Badge key={t} variant="outline" className="text-[10px]">
                                    {t}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                            <Link href={`/teamly/workspace/${proj.id}`}>
                              <Button
                                size="sm"
                                className="h-8 text-xs bg-[var(--teamly)] text-[var(--teamly-foreground)] gap-1 shrink-0"
                              >
                                Open Workspace <ArrowRight className="h-3.5 w-3.5" />
                              </Button>
                            </Link>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </TabsContent>

                  {/* Join Requests & Invitations */}
                  <TabsContent value="requests" className="space-y-4 mt-3">
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">Incoming Join Requests</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        {detail.joinRequests.length === 0 ? (
                          <p className="text-xs text-muted-foreground">No join requests yet.</p>
                        ) : (
                          detail.joinRequests.map(jr => (
                            <div
                              key={jr.id}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-border p-3"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-semibold">
                                  {jr.applicantProfile?.displayName ?? jr.applicantStudentId}{" "}
                                  <Badge variant="secondary" className="ml-1 text-[10px]">
                                    {jr.desiredRole}
                                  </Badge>
                                  <Badge variant="outline" className="ml-1 text-[10px]">
                                    {jr.status}
                                  </Badge>
                                </div>
                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                  "{jr.message}"
                                </p>
                              </div>
                              {jr.status === "pending" && canManageTeam(myRole) && (
                                <div className="flex gap-2 shrink-0">
                                  <Button
                                    size="sm"
                                    className="h-7 text-xs bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                                    disabled={respondJoinMutation.isPending}
                                    onClick={() =>
                                      respondJoinMutation.mutate({
                                        requestId: jr.id,
                                        reviewerStudentId: activeStudentId,
                                        decision: "approved",
                                      })
                                    }
                                  >
                                    Approve
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 text-xs"
                                    disabled={respondJoinMutation.isPending}
                                    onClick={() =>
                                      respondJoinMutation.mutate({
                                        requestId: jr.id,
                                        reviewerStudentId: activeStudentId,
                                        decision: "rejected",
                                      })
                                    }
                                  >
                                    Reject
                                  </Button>
                                </div>
                              )}
                            </div>
                          ))
                        )}
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">Sent Invitations</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        {detail.invitations.length === 0 ? (
                          <p className="text-xs text-muted-foreground">No invitations sent yet.</p>
                        ) : (
                          detail.invitations.map(inv => (
                            <div
                              key={inv.id}
                              className="flex items-center justify-between gap-2 rounded-lg border border-border p-2.5 text-xs"
                            >
                              <div>
                                <span className="font-medium">{inv.inviteeName}</span> ·{" "}
                                <span className="text-muted-foreground">{inv.proposedRole}</span>
                              </div>
                              <Badge variant="outline" className="text-[10px]">
                                {inv.status}
                              </Badge>
                            </div>
                          ))
                        )}
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* Activity Log */}
                  <TabsContent value="activity" className="mt-3">
                    <Card>
                      <CardContent className="p-4 space-y-2.5">
                        {detail.activities.map(act => (
                          <div
                            key={act.id}
                            className="flex items-start justify-between gap-2 border-b border-border/50 pb-2 text-xs last:border-0"
                          >
                            <div>
                              <span className="font-semibold">{act.actorName}</span>{" "}
                              <span className="text-muted-foreground">{act.summary}</span>
                            </div>
                            <span className="font-telemetry text-[10px] text-muted-foreground shrink-0">
                              {new Date(act.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* Settings */}
                  {canManageTeam(myRole) && (
                    <TabsContent value="settings" className="mt-3">
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm">Team Settings & Capacity</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <Label className="text-xs">Recruitment Status</Label>
                              <select
                                value={sStatus}
                                onChange={e =>
                                  setSStatus(e.target.value as "recruiting" | "full" | "closed")
                                }
                                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                              >
                                <option value="recruiting">Recruiting</option>
                                <option value="full">Full</option>
                                <option value="closed">Closed</option>
                              </select>
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Max Team Size</Label>
                              <Input
                                type="number"
                                min={detail.members.length}
                                max={12}
                                value={sSize}
                                onChange={e => setSSize(Number(e.target.value))}
                              />
                            </div>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Open Positions (comma-separated)</Label>
                            <Input
                              value={sOpenPositions}
                              onChange={e => setSOpenPositions(e.target.value)}
                            />
                          </div>
                          <Button
                            size="sm"
                            className="bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                            disabled={updateSettingsMutation.isPending}
                            onClick={() =>
                              updateSettingsMutation.mutate({
                                teamId: detail.team.id,
                                actorStudentId: activeStudentId,
                                recruitmentStatus: sStatus,
                                preferredSize: sSize,
                                openPositions: sOpenPositions
                                  .split(",")
                                  .map(s => s.trim())
                                  .filter(Boolean),
                              })
                            }
                          >
                            Save Team Settings
                          </Button>
                        </CardContent>
                      </Card>
                    </TabsContent>
                  )}
                </Tabs>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Team Dialog */}
      <Dialog open={createTeamOpen} onOpenChange={setCreateTeamOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create a New Team</DialogTitle>
            <DialogDescription>
              Define your mission, required skills, and open roles. You will start as Team Owner.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Team Name</Label>
                <Input value={tName} onChange={e => setTName(e.target.value)} placeholder="e.g. HealthAI Builders" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Category</Label>
                <Input value={tCategory} onChange={e => setTCategory(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Objective</Label>
              <Input
                value={tObjective}
                onChange={e => setTObjective(e.target.value)}
                placeholder="What are you building together?"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Description</Label>
              <Textarea rows={2} value={tDesc} onChange={e => setTDesc(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Preferred Size</Label>
                <Input type="number" min={2} max={10} value={tSize} onChange={e => setTSize(Number(e.target.value))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Collaboration Mode</Label>
                <select
                  value={tMode}
                  onChange={e => setTMode(e.target.value as "Remote" | "Offline" | "Hybrid")}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Offline">Offline</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Required Skills (comma-separated)</Label>
              <Input value={tSkills} onChange={e => setTSkills(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Open Positions (comma-separated)</Label>
              <Input value={tOpenRoles} onChange={e => setTOpenRoles(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateTeamOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={createTeamMutation.isPending || !tName.trim() || !tObjective.trim()}
              className="bg-[var(--teamly)] text-[var(--teamly-foreground)]"
              onClick={() =>
                createTeamMutation.mutate({
                  ownerStudentId: activeStudentId,
                  name: tName,
                  description: tDesc || tObjective,
                  category: tCategory,
                  objective: tObjective,
                  requiredSkills: tSkills.split(",").map(s => s.trim()).filter(Boolean),
                  openPositions: tOpenRoles.split(",").map(s => s.trim()).filter(Boolean),
                  preferredSize: tSize,
                  collaborationMode: tMode,
                })
              }
            >
              Create Team
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Project Dialog */}
      <Dialog open={createProjectOpen} onOpenChange={setCreateProjectOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Launch New Collaborative Project</DialogTitle>
            <DialogDescription>
              Create a shared workspace with Kanban board, milestones, and 10-part AI architecture planner.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Project Name</Label>
                <Input value={pName} onChange={e => setPName(e.target.value)} placeholder="e.g. Smart Campus Assistant" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Category</Label>
                <Input value={pCategory} onChange={e => setPCategory(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Problem Statement</Label>
              <Textarea rows={2} value={pProblem} onChange={e => setPProblem(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Proposed Solution</Label>
              <Textarea rows={2} value={pSolution} onChange={e => setPSolution(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Difficulty</Label>
                <select
                  value={pDifficulty}
                  onChange={e =>
                    setPDifficulty(e.target.value as "Beginner" | "Intermediate" | "Advanced")
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Expected Timeline</Label>
                <Input value={pTimeline} onChange={e => setPTimeline(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Tech Stack (comma-separated)</Label>
              <Input value={pStack} onChange={e => setPStack(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateProjectOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={createProjectMutation.isPending || !pName.trim() || !pProblem.trim()}
              className="bg-[var(--teamly)] text-[var(--teamly-foreground)]"
              onClick={() =>
                createProjectMutation.mutate({
                  teamId: selectedTeamId,
                  actorStudentId: activeStudentId,
                  name: pName,
                  problemStatement: pProblem,
                  proposedSolution: pSolution || pProblem,
                  category: pCategory,
                  techStack: pStack.split(",").map(s => s.trim()).filter(Boolean),
                  difficulty: pDifficulty,
                  expectedTimeline: pTimeline,
                  objectives: ["Ship clean vertical slice", "Verify with tests & documentation"],
                  deliverables: ["Working Web Prototype", "Technical README"],
                })
              }
            >
              Create Project Workspace
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
