import React, { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { MatchScoreCard } from "@/modules/teamly/components/MatchScoreCard";
import type { PublicCollaborationProfile } from "@shared/teamly";
import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Loader2,
  Search,
  Sparkles,
  UserPlus,
} from "lucide-react";

export default function DiscoverPeoplePage() {
  const { activeStudentId } = useTeamly();
  const { workspace } = useCareerOS();
  const utils = trpc.useUtils();

  const [search, setSearch] = useState("");
  const [skillFilter, setSkillFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [experienceLevel, setExperienceLevel] = useState<"All" | "Beginner" | "Intermediate" | "Advanced">("All");
  const [collaborationMode, setCollaborationMode] = useState<"All" | "Remote" | "Offline" | "Hybrid">("All");
  const [seekingOnly, setSeekingOnly] = useState(false);
  const [targetTeamId, setTargetTeamId] = useState("");

  // Dialog states
  const [viewingProfile, setViewingProfile] = useState<PublicCollaborationProfile | null>(null);
  const [inviteTarget, setInviteTarget] = useState<PublicCollaborationProfile | null>(null);
  const [inviteTeamId, setInviteTeamId] = useState("");
  const [inviteRole, setInviteRole] = useState("Developer");
  const [inviteMessage, setInviteMessage] = useState(
    "We think your skills would complement our team really well — would you like to collaborate with us?"
  );

  const [compatModal, setCompatModal] = useState<{
    candidateName: string;
    provider: string;
    analysis: {
      headline: string;
      synergySummary: string;
      recommendedJointRoles: string[];
      suggestedFirstProject: string;
      collaborationTips: string[];
    };
  } | null>(null);

  const myTeamsQuery = trpc.teamly.listTeams.useQuery({
    viewerStudentId: activeStudentId,
    filter: "mine",
  });

  const peopleQuery = trpc.teamly.discoverPeople.useQuery({
    viewerStudentId: activeStudentId,
    search: search || undefined,
    skill: skillFilter || undefined,
    role: roleFilter || undefined,
    category: categoryFilter || undefined,
    experienceLevel,
    collaborationMode,
    seekingOnly,
    targetTeamId: targetTeamId || undefined,
  });

  const toggleSaveMutation = trpc.teamly.toggleSaveStudent.useMutation({
    onSuccess: res => {
      toast.success(res.saved ? "Saved teammate to shortlist" : "Removed from saved list");
      utils.teamly.discoverPeople.invalidate();
    },
  });

  const inviteMutation = trpc.teamly.inviteToTeam.useMutation({
    onSuccess: () => {
      toast.success("Team invitation sent!");
      setInviteTarget(null);
      utils.teamly.getOverview.invalidate();
    },
    onError: err => toast.error(err.message),
  });

  const aiCompatMutation = trpc.teamly.askAICompatibility.useMutation({
    onSuccess: (res, vars) => {
      const cand = peopleQuery.data?.find(
        item => item.profile.studentId === vars.candidateStudentId
      );
      setCompatModal({
        candidateName: cand?.profile.displayName ?? "Student",
        provider: res.provider,
        analysis: res.analysis,
      });
    },
    onError: err => toast.error(err.message),
  });

  const manageableTeams = (myTeamsQuery.data ?? []).filter(
    t =>
      t.myMembership &&
      ["Team Owner", "Team Leader", "Project Manager"].includes(t.myMembership.role)
  );

  const openInviteDialog = (profile: PublicCollaborationProfile) => {
    setInviteTarget(profile);
    setInviteTeamId(manageableTeams[0]?.id ?? "");
    setInviteRole(profile.preferredRoles[0] ?? "Developer");
  };

  return (
    <div className="max-w-7xl mx-auto">
      <TeamlyHeaderBar
        title="Discover People & Smart Teammate Matching"
        subtitle="Find complementary student builders using transparent, configurable heuristic matching — never relying on protected attributes or auto-assigning teammates."
      />

      {/* Multi-Facet Search & Filter Bar */}
      <Card className="mb-5">
        <CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
            <div className="relative md:col-span-2">
              <Search className="h-4 w-4 text-muted-foreground absolute left-2.5 top-2.5" />
              <Input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by name, skill, role, interest, or college..."
                className="pl-8 h-9 text-sm"
              />
            </div>
            <Input
              value={skillFilter}
              onChange={e => setSkillFilter(e.target.value)}
              placeholder="Filter skill (e.g. React, Docker)"
              className="h-9 text-xs"
            />
            <Input
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value)}
              placeholder="Filter role (e.g. Designer)"
              className="h-9 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <Input
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              placeholder="Project interest (e.g. Healthcare)"
              className="h-8 w-48 text-xs"
            />
            <select
              aria-label="Filter by experience level"
              value={experienceLevel}
              onChange={e =>
                setExperienceLevel(
                  e.target.value as "All" | "Beginner" | "Intermediate" | "Advanced"
                )
              }
              className="h-8 rounded-md border border-input bg-background px-2.5 text-xs"
            >
              <option value="All">All Experience Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>

            <select
              aria-label="Filter by collaboration mode"
              value={collaborationMode}
              onChange={e =>
                setCollaborationMode(
                  e.target.value as "All" | "Remote" | "Offline" | "Hybrid"
                )
              }
              className="h-8 rounded-md border border-input bg-background px-2.5 text-xs"
            >
              <option value="All">Any Mode</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Offline">Offline</option>
            </select>

            {myTeamsQuery.data && myTeamsQuery.data.length > 0 && (
              <select
                aria-label="Match candidates against target team"
                value={targetTeamId}
                onChange={e => setTargetTeamId(e.target.value)}
                className="h-8 rounded-md border border-[var(--teamly)]/40 bg-background px-2.5 text-xs"
              >
                <option value="">Match against my profile</option>
                {myTeamsQuery.data.map(t => (
                  <option key={t.id} value={t.id}>
                    Fill capability gaps for: {t.name}
                  </option>
                ))}
              </select>
            )}

            <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground ml-auto">
              <input
                type="checkbox"
                checked={seekingOnly}
                onChange={e => setSeekingOnly(e.target.checked)}
                className="rounded border-border"
              />
              Seeking team only
            </label>
          </div>
        </CardContent>
      </Card>

      {peopleQuery.isLoading ? (
        <div className="flex min-h-[35vh] items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--teamly)]" />
          Computing explainable teammate compatibility...
        </div>
      ) : (peopleQuery.data ?? []).length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No students matched your current filters. Try broadening your skill or role criteria.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(peopleQuery.data ?? []).map(({ profile, isSaved, match }) => (
            <Card key={profile.studentId} className="flex flex-col justify-between">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold text-white shrink-0"
                      style={{ backgroundColor: profile.avatarColor }}
                    >
                      {profile.displayName.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <CardTitle className="text-base truncate">{profile.displayName}</CardTitle>
                        <span className="text-xs text-muted-foreground">{profile.handle}</span>
                        {profile.isDemo && (
                          <Badge variant="outline" className="text-[10px]">
                            Demo Data
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        {profile.education} · {profile.institution}
                      </div>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    aria-label={isSaved ? "Unsave student" : "Save student"}
                    onClick={() =>
                      toggleSaveMutation.mutate({
                        ownerStudentId: activeStudentId,
                        targetStudentId: profile.studentId,
                      })
                    }
                  >
                    {isSaved ? (
                      <BookmarkCheck className="h-4 w-4 text-[var(--teamly)]" />
                    ) : (
                      <Bookmark className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-3">
                  <p className="text-xs text-foreground/85 leading-relaxed line-clamp-2">
                    {profile.bio}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {profile.technicalSkills.slice(0, 5).map(sk => (
                      <Badge key={sk.name} variant="secondary" className="text-[10px]">
                        {sk.name} · {sk.level}
                      </Badge>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                    <span>Roles: {profile.preferredRoles.slice(0, 2).join(", ")}</span>
                    <span>•</span>
                    <span>{match.availabilitySummary}</span>
                    {profile.seekingTeam && (
                      <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[10px]">
                        Open to Teams
                      </Badge>
                    )}
                  </div>

                  <MatchScoreCard match={match} />
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60">
                  <Button
                    size="sm"
                    className="h-8 text-xs bg-[var(--teamly)] text-[var(--teamly-foreground)] gap-1"
                    onClick={() => openInviteDialog(profile)}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Invite to Team
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs gap-1"
                    disabled={aiCompatMutation.isPending}
                    onClick={() =>
                      aiCompatMutation.mutate({
                        viewerStudentId: activeStudentId,
                        candidateStudentId: profile.studentId,
                        aiSettings: workspace.aiSettings,
                      })
                    }
                  >
                    {aiCompatMutation.isPending &&
                    aiCompatMutation.variables?.candidateStudentId === profile.studentId ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-[var(--teamly)]" />
                    )}
                    Ask AI Compatibility
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 text-xs ml-auto"
                    onClick={() => setViewingProfile(profile)}
                  >
                    View Profile
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* View Full Sanitized Profile Dialog */}
      <Dialog open={Boolean(viewingProfile)} onOpenChange={() => setViewingProfile(null)}>
        <DialogContent className="max-w-lg">
          {viewingProfile && (
            <>
              <DialogHeader>
                <DialogTitle>{viewingProfile.displayName}</DialogTitle>
                <DialogDescription>
                  {viewingProfile.education} · {viewingProfile.institution}
                  {viewingProfile.city ? ` · ${viewingProfile.city}` : ""}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-xs">
                <p className="leading-relaxed text-foreground/90">{viewingProfile.bio}</p>
                <div>
                  <div className="font-semibold mb-1">Technical Skills (Self-Reported)</div>
                  <div className="flex flex-wrap gap-1.5">
                    {viewingProfile.technicalSkills.map(s => (
                      <Badge key={s.name} variant="secondary" className="text-[11px]">
                        {s.name} ({s.level})
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="font-semibold mb-1">Preferred Roles & Career Goal</div>
                  <p className="text-muted-foreground">
                    Roles: {viewingProfile.preferredRoles.join(", ")} · Goal:{" "}
                    {viewingProfile.careerGoalTitle || "Not specified"}
                  </p>
                </div>
                {viewingProfile.achievements.length > 0 && (
                  <div>
                    <div className="font-semibold mb-1">Highlights</div>
                    <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                      {viewingProfile.achievements.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {(viewingProfile.githubUrl || viewingProfile.linkedinUrl) && (
                  <div className="flex items-center gap-3 pt-1">
                    {viewingProfile.githubUrl && (
                      <a
                        href={viewingProfile.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--teamly)] hover:underline"
                      >
                        GitHub <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {viewingProfile.linkedinUrl && (
                      <a
                        href={viewingProfile.linkedinUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--teamly)] hover:underline"
                      >
                        LinkedIn <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Invite to Team Dialog */}
      <Dialog open={Boolean(inviteTarget)} onOpenChange={() => setInviteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite {inviteTarget?.displayName} to Collaborate</DialogTitle>
            <DialogDescription>
              Select a team you lead or manage and propose a role.
            </DialogDescription>
          </DialogHeader>
          {manageableTeams.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              You need to be a Team Owner, Team Leader, or Project Manager of a team to send invitations. Create a team in My Teams first!
            </p>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">Select Team</Label>
                <select
                  value={inviteTeamId}
                  onChange={e => setInviteTeamId(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {manageableTeams.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.memberCount}/{t.preferredSize} members)
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Proposed Role</Label>
                <Input value={inviteRole} onChange={e => setInviteRole(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Personal Note</Label>
                <Textarea
                  rows={3}
                  value={inviteMessage}
                  onChange={e => setInviteMessage(e.target.value)}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteTarget(null)}>
              Cancel
            </Button>
            <Button
              disabled={manageableTeams.length === 0 || !inviteTeamId || inviteMutation.isPending}
              className="bg-[var(--teamly)] text-[var(--teamly-foreground)]"
              onClick={() => {
                if (!inviteTarget) return;
                inviteMutation.mutate({
                  teamId: inviteTeamId,
                  inviterStudentId: activeStudentId,
                  inviteeStudentId: inviteTarget.studentId,
                  proposedRole: inviteRole.trim() || "Developer",
                  message: inviteMessage.trim() || "Would love to build together!",
                });
              }}
            >
              Send Invitation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AI Compatibility Deep-Dive Dialog */}
      <Dialog open={Boolean(compatModal)} onOpenChange={() => setCompatModal(null)}>
        <DialogContent className="max-w-lg">
          {compatModal && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[var(--teamly)]" />
                  AI Compatibility Analysis · {compatModal.candidateName}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Grounded strictly in public skills, availability, and project interests ({compatModal.provider}).
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-xs">
                <div className="font-semibold text-sm text-foreground">
                  {compatModal.analysis.headline}
                </div>
                <p className="text-foreground/85 leading-relaxed">
                  {compatModal.analysis.synergySummary}
                </p>
                <div>
                  <div className="font-semibold mb-1">Recommended Complementary Roles</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                    {compatModal.analysis.recommendedJointRoles.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-lg bg-muted/50 p-2.5 border border-border">
                  <div className="font-semibold mb-0.5">Suggested Starter Collaboration</div>
                  <p className="text-muted-foreground">
                    {compatModal.analysis.suggestedFirstProject}
                  </p>
                </div>
                <div>
                  <div className="font-semibold mb-1">Practical Working Tips</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                    {compatModal.analysis.collaborationTips.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
