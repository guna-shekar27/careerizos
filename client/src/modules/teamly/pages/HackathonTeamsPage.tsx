import React, { useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { trpc } from "@/lib/trpc";
import { useTeamly } from "@/modules/teamly/context/TeamlyContext";
import { TeamlyHeaderBar } from "@/modules/teamly/components/TeamlyHeaderBar";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  ExternalLink,
  Loader2,
  Plus,
  Rocket,
  ShieldCheck,
  Users,
} from "lucide-react";

export default function HackathonTeamsPage() {
  const { activeStudentId } = useTeamly();
  const { activeAccount } = useCareerOS();
  const utils = trpc.useUtils();

  const hackathonsQuery = trpc.teamly.listHackathonTeams.useQuery({
    viewerStudentId: activeStudentId,
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [teamName, setTeamName] = useState("");
  const [selectedOppId, setSelectedOppId] = useState("");
  const [hackathonName, setHackathonName] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [eventDate, setEventDate] = useState(() =>
    new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
  );
  const [regDeadline, setRegDeadline] = useState(() =>
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );
  const [problemStatement, setProblemStatement] = useState("");
  const [officialUrl, setOfficialUrl] = useState("");
  const [verificationStatus, setVerificationStatus] = useState<
    "verified" | "community_submitted" | "unverified"
  >("community_submitted");
  const [recruitmentPost, setRecruitmentPost] = useState(
    "Recruiting balanced builders (Frontend, Backend, UI/UX) for our hackathon submission!"
  );

  const createHackMutation = trpc.teamly.createHackathonTeam.useMutation({
    onSuccess: res => {
      toast.success(
        "Hackathon team formed and linked Project Workspace auto-created with starter tasks!"
      );
      setCreateOpen(false);
      setTeamName("");
      setHackathonName("");
      setProblemStatement("");
      utils.teamly.listHackathonTeams.invalidate();
      utils.teamly.listTeams.invalidate();
      utils.teamly.listProjects.invalidate();
      utils.teamly.getOverview.invalidate();
      void res;
    },
    onError: err => toast.error(err.message),
  });

  const updateReadiness = trpc.teamly.updateHackathonReadiness.useMutation({
    onSuccess: () => utils.teamly.listHackathonTeams.invalidate(),
    onError: err => toast.error(err.message),
  });

  // Pull real hackathons / competitions from CareerizOS Opportunities Radar
  const careerOSHackathons = activeAccount.opportunities.filter(
    opp => opp.category === "hackathon" || opp.category === "buildathon" || opp.category === "competition"
  );

  const prefillFromOpportunity = (opp: (typeof careerOSHackathons)[number]) => {
    setSelectedOppId(opp.id);
    setHackathonName(opp.title);
    setOrganizer(opp.organizer);
    setEventDate(opp.deadlineIso.slice(0, 10));
    setRegDeadline(opp.deadlineIso.slice(0, 10));
    setOfficialUrl(opp.url ?? "");
    setVerificationStatus("verified");
    setTeamName(`${opp.title.split(" ")[0]} Builders`);
    setCreateOpen(true);
  };

  return (
    <div className="max-w-7xl mx-auto">
      <TeamlyHeaderBar
        title="Hackathon Teams & Readiness Studio"
        subtitle="Reuse CareerizOS Opportunities Radar hackathons or add community events, auto-generate linked project workspaces, and track your 8-point readiness checklist."
        actions={
          <Button
            size="sm"
            className="h-8 text-xs gap-1.5 bg-[var(--teamly)] text-[var(--teamly-foreground)]"
            onClick={() => {
              setSelectedOppId("");
              setVerificationStatus("community_submitted");
              setCreateOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Form Hackathon Team
          </Button>
        }
      />

      {/* CareerizOS Opportunities Radar Integration Strip */}
      <Card className="mb-6 border-[var(--teamly)]/30">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm flex items-center gap-2">
                <Rocket className="h-4 w-4 text-[var(--teamly)]" />
                From Your CareerizOS Opportunities Radar
              </CardTitle>
              <CardDescription className="text-xs">
                Never fabricated — synced directly from your CareerizOS Opportunities module. Click any event to form a Teamly squad and auto-provision a project board.
              </CardDescription>
            </div>
            <Link href="/opportunities">
              <Button variant="outline" size="sm" className="h-7 text-xs">
                Open Radar →
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {careerOSHackathons.length === 0 ? (
            <p className="text-xs text-muted-foreground col-span-full">
              No hackathons currently tracked in Opportunities Radar — add a custom hackathon team using the button above.
            </p>
          ) : (
            careerOSHackathons.map(opp => (
              <div
                key={opp.id}
                className="rounded-lg border border-border bg-muted/25 p-3 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold line-clamp-1">{opp.title}</span>
                    <Badge variant="outline" className="text-[10px] shrink-0">
                      {opp.category}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    {opp.organizer} · Deadline {new Date(opp.deadlineIso).toLocaleDateString()}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs w-full border-[var(--teamly)]/40 text-[var(--teamly)]"
                  onClick={() => prefillFromOpportunity(opp)}
                >
                  Form Team for This Event
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Active Hackathon Teams */}
      {hackathonsQuery.isLoading ? (
        <div className="flex min-h-[30vh] items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--teamly)]" />
          Loading hackathon squads...
        </div>
      ) : (
        <div className="space-y-4">
          {(hackathonsQuery.data ?? []).map(h => (
            <Card key={h.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-base">{h.hackathonName}</CardTitle>
                      <Badge
                        variant="outline"
                        className="text-[10px] gap-1 border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                      >
                        <ShieldCheck className="h-3 w-3" />
                        {h.verificationStatus.replace("_", " ")}
                      </Badge>
                      {h.isDemo && (
                        <Badge variant="secondary" className="text-[10px]">
                          Demo Data
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="text-xs">
                      Team: <span className="font-semibold text-foreground">{h.team?.name}</span> ·
                      Organizer: {h.organizer} · Size: {h.teamSizeRequirement}
                    </CardDescription>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      aria-label="Registration Progress"
                      disabled={!h.isMember}
                      value={h.registrationProgress}
                      onChange={e =>
                        updateReadiness.mutate({
                          hackathonTeamId: h.id,
                          actorStudentId: activeStudentId,
                          registrationProgress: e.target.value as
                            | "not_started"
                            | "team_forming"
                            | "registered"
                            | "submitted",
                        })
                      }
                      className="h-8 rounded-md border border-input bg-background px-2.5 text-xs"
                    >
                      <option value="not_started">Not Started</option>
                      <option value="team_forming">Team Forming</option>
                      <option value="registered">Registered</option>
                      <option value="submitted">Submitted</option>
                    </select>
                    {h.projectId && (
                      <Link href={`/teamly/workspace/${h.projectId}`}>
                        <Button
                          size="sm"
                          className="h-8 text-xs gap-1 bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                        >
                          Open Project Workspace
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    )}
                    {h.officialUrl && (
                      <a href={h.officialUrl} target="_blank" rel="noreferrer">
                        <Button size="sm" variant="outline" className="h-8 text-xs gap-1">
                          Event Site <ExternalLink className="h-3 w-3" />
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                <div className="space-y-2.5">
                  <div className="rounded-lg bg-muted/40 border border-border p-3 space-y-1">
                    <div className="font-semibold text-foreground">Problem Statement</div>
                    <p className="text-muted-foreground leading-relaxed">{h.problemStatement}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
                    <span className="inline-flex items-center gap-1 font-telemetry">
                      <Calendar className="h-3.5 w-3.5 text-[var(--teamly)]" />
                      Reg: {new Date(h.registrationDeadlineIso).toLocaleDateString()}
                    </span>
                    <span className="inline-flex items-center gap-1 font-telemetry">
                      Event: {new Date(h.eventDateIso).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="rounded-lg border border-border p-3 space-y-1">
                    <div className="font-semibold flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-[var(--teamly)]" />
                      Team Roster ({h.members.length})
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {h.members.map(m => (
                        <Badge key={m.id} variant="secondary" className="text-[10px]">
                          {m.profile?.displayName ?? m.studentId} ({m.specialtyTitle})
                        </Badge>
                      ))}
                    </div>
                    {h.recruitmentPost && (
                      <p className="text-[11px] text-muted-foreground pt-1">
                        Recruitment note: {h.recruitmentPost}
                      </p>
                    )}
                  </div>
                </div>

                {/* 8-Item Team Readiness Checklist */}
                <div className="lg:col-span-2 rounded-xl border border-border p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-semibold text-sm">Hackathon Readiness Checklist</div>
                    <span className="font-telemetry font-bold text-[var(--teamly)]">
                      {h.readinessPct}% Ready
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--teamly)] transition-all"
                      style={{ width: `${h.readinessPct}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {h.checklist.map(item => (
                      <button
                        key={item.key}
                        type="button"
                        disabled={!h.isMember}
                        onClick={() =>
                          updateReadiness.mutate({
                            hackathonTeamId: h.id,
                            actorStudentId: activeStudentId,
                            checklistKeyToToggle: item.key,
                          })
                        }
                        className={`flex items-center gap-2 rounded-lg border p-2.5 text-left transition-colors ${
                          item.completed
                            ? "border-emerald-500/35 bg-emerald-500/5 text-foreground"
                            : "border-border bg-card text-muted-foreground hover:border-[var(--teamly)]/40"
                        }`}
                      >
                        {item.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0" />
                        )}
                        <span className="text-xs font-medium">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Hackathon Team Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Form a Hackathon Team</DialogTitle>
            <DialogDescription>
              Creates the hackathon squad, links a Project Workspace with starter tasks & milestones, and initializes your 8-point readiness checklist.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Team Name</Label>
                <Input value={teamName} onChange={e => setTeamName(e.target.value)} placeholder="e.g. MedAI Sprinters" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Hackathon Name</Label>
                <Input value={hackathonName} onChange={e => setHackathonName(e.target.value)} placeholder="e.g. Smart India Hackathon" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Organizer</Label>
                <Input value={organizer} onChange={e => setOrganizer(e.target.value)} placeholder="e.g. Campus Tech Council" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Source Verification</Label>
                <select
                  value={verificationStatus}
                  onChange={e =>
                    setVerificationStatus(
                      e.target.value as "verified" | "community_submitted" | "unverified"
                    )
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                >
                  <option value="verified">Verified (Official Listing)</option>
                  <option value="community_submitted">Community Submitted</option>
                  <option value="unverified">Unverified / Draft</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Registration Deadline</Label>
                <Input type="date" value={regDeadline} onChange={e => setRegDeadline(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Event / Submission Date</Label>
                <Input type="date" value={eventDate} onChange={e => setEventDate(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Problem Statement</Label>
              <Textarea
                rows={2}
                value={problemStatement}
                onChange={e => setProblemStatement(e.target.value)}
                placeholder="Describe the hackathon track or challenge your team will solve..."
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Official Event URL (optional)</Label>
              <Input value={officialUrl} onChange={e => setOfficialUrl(e.target.value)} placeholder="https://..." />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Teammate Recruitment Post</Label>
              <Input value={recruitmentPost} onChange={e => setRecruitmentPost(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={
                !teamName.trim() ||
                !hackathonName.trim() ||
                !problemStatement.trim() ||
                createHackMutation.isPending
              }
              className="bg-[var(--teamly)] text-[var(--teamly-foreground)]"
              onClick={() =>
                createHackMutation.mutate({
                  creatorStudentId: activeStudentId,
                  teamName,
                  opportunityId: selectedOppId || undefined,
                  hackathonName,
                  organizer: organizer || "Student Community",
                  eventDateIso: new Date(eventDate).toISOString(),
                  registrationDeadlineIso: new Date(regDeadline).toISOString(),
                  problemStatement,
                  officialUrl,
                  verificationStatus,
                  recruitmentPost,
                })
              }
            >
              Create Team & Workspace
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
