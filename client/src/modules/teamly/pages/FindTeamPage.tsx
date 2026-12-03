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
import { trpc } from "@/lib/trpc";
import { useTeamly } from "@/modules/teamly/context/TeamlyContext";
import { TeamlyHeaderBar } from "@/modules/teamly/components/TeamlyHeaderBar";
import { MatchScoreCard } from "@/modules/teamly/components/MatchScoreCard";
import { CheckCircle2, Loader2, Search, Send, Users } from "lucide-react";

const CATEGORIES = ["All", "Healthcare", "FinTech", "EdTech", "Sustainability", "AI/ML", "Hackathons"];

export default function FindTeamPage() {
  const { activeStudentId } = useTeamly();
  const utils = trpc.useUtils();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [applyTarget, setApplyTarget] = useState<{ id: string; name: string; openPositions: string[] } | null>(null);
  const [desiredRole, setDesiredRole] = useState("Developer");
  const [message, setMessage] = useState(
    "Excited about your project objective! Here is how my skills can contribute to your upcoming milestones."
  );

  const teamsQuery = trpc.teamly.listTeams.useQuery({
    viewerStudentId: activeStudentId,
    filter: "all",
    category: category === "All" ? undefined : category,
    search: search || undefined,
  });

  const requestJoin = trpc.teamly.requestToJoinTeam.useMutation({
    onSuccess: () => {
      toast.success("Join request submitted! The team lead has been notified.");
      setApplyTarget(null);
      utils.teamly.listTeams.invalidate();
      utils.teamly.getOverview.invalidate();
    },
    onError: err => toast.error(err.message),
  });

  return (
    <div className="max-w-7xl mx-auto">
      <TeamlyHeaderBar
        title="Find a Team"
        subtitle="Explore recruiting student teams, see how your skills fill their open capability gaps, and request to join."
        actions={
          <Link href="/teamly/teams">
            <Button size="sm" variant="outline" className="h-8 text-xs">
              Create Your Own Team
            </Button>
          </Link>
        }
      />

      <Card className="mb-5">
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3 items-center">
          <div className="relative flex-1 w-full">
            <Search className="h-4 w-4 text-muted-foreground absolute left-2.5 top-2.5" />
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search teams by project topic, skill, or open position..."
              className="pl-8 h-9 text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  category === c
                    ? "border-[var(--teamly)] bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {teamsQuery.isLoading ? (
        <div className="flex min-h-[35vh] items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--teamly)]" />
          Loading recruiting teams...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(teamsQuery.data ?? []).map(team => (
            <Card key={team.id} className="flex flex-col justify-between">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: team.avatarColor }}
                      />
                      <CardTitle className="text-base">{team.name}</CardTitle>
                      {team.isDemo && (
                        <Badge variant="outline" className="text-[10px]">
                          Demo Data
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="text-xs mt-1">{team.description}</CardDescription>
                  </div>
                  <Badge
                    variant={team.recruitmentStatus === "recruiting" ? "default" : "secondary"}
                    className={
                      team.recruitmentStatus === "recruiting"
                        ? "bg-emerald-600 text-white text-[10px]"
                        : "text-[10px]"
                    }
                  >
                    {team.recruitmentStatus}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="rounded-lg bg-muted/40 border border-border/70 p-2.5 text-xs">
                    <span className="font-semibold text-foreground">Objective: </span>
                    <span className="text-muted-foreground">{team.objective}</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {team.requiredSkills.map(sk => (
                      <Badge key={sk} variant="secondary" className="text-[10px]">
                        {sk}
                      </Badge>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {team.memberCount}/{team.preferredSize} members
                    </span>
                    <span>•</span>
                    <span>{team.collaborationMode}</span>
                    <span>•</span>
                    <span>{team.availabilityRequirement}</span>
                  </div>

                  {team.openPositions.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="text-muted-foreground font-medium">Open roles:</span>
                      {team.openPositions.map(pos => (
                        <Badge
                          key={pos}
                          variant="outline"
                          className="text-[10px] border-[var(--teamly)]/40 text-[var(--teamly)]"
                        >
                          {pos}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {team.match && !team.myMembership && (
                    <MatchScoreCard match={team.match} compact />
                  )}
                </div>

                <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                  <div className="text-[11px] text-muted-foreground">
                    Members: {team.members.map(m => m.profile?.displayName ?? m.studentId).join(", ")}
                  </div>
                  {team.myMembership ? (
                    <Link href="/teamly/teams">
                      <Button size="sm" variant="outline" className="h-8 text-xs gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Member ({team.myMembership.role})
                      </Button>
                    </Link>
                  ) : team.hasPendingRequest ? (
                    <Badge variant="secondary" className="text-xs py-1 px-2.5">
                      Request Pending
                    </Badge>
                  ) : team.recruitmentStatus === "recruiting" ? (
                    <Button
                      size="sm"
                      className="h-8 text-xs bg-[var(--teamly)] text-[var(--teamly-foreground)] gap-1.5"
                      onClick={() => {
                        setApplyTarget({
                          id: team.id,
                          name: team.name,
                          openPositions: team.openPositions,
                        });
                        setDesiredRole(team.openPositions[0] ?? "Developer");
                      }}
                    >
                      <Send className="h-3.5 w-3.5" />
                      Request to Join
                    </Button>
                  ) : (
                    <Badge variant="outline" className="text-xs">
                      Team Full / Closed
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={Boolean(applyTarget)} onOpenChange={() => setApplyTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request to Join {applyTarget?.name}</DialogTitle>
            <DialogDescription>
              Tell the team lead which role you want to take and how you can help.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Desired Role</Label>
              <Input value={desiredRole} onChange={e => setDesiredRole(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Application Message</Label>
              <Textarea rows={3} value={message} onChange={e => setMessage(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApplyTarget(null)}>
              Cancel
            </Button>
            <Button
              disabled={requestJoin.isPending}
              className="bg-[var(--teamly)] text-[var(--teamly-foreground)]"
              onClick={() => {
                if (!applyTarget) return;
                requestJoin.mutate({
                  teamId: applyTarget.id,
                  applicantStudentId: activeStudentId,
                  desiredRole: desiredRole.trim() || "Contributor",
                  message: message.trim() || "Looking forward to collaborating!",
                });
              }}
            >
              Submit Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
