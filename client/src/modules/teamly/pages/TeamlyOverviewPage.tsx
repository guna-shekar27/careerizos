import React from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { useTeamly } from "@/modules/teamly/context/TeamlyContext";
import { TeamlyHeaderBar } from "@/modules/teamly/components/TeamlyHeaderBar";
import { MatchScoreCard } from "@/modules/teamly/components/MatchScoreCard";
import {
  ArrowRight,
  Bell,
  CalendarClock,
  CheckCircle2,
  FolderKanban,
  Loader2,
  MailOpen,
  Sparkles,
  Users,
} from "lucide-react";

export default function TeamlyOverviewPage() {
  const { activeStudentId } = useTeamly();
  const utils = trpc.useUtils();

  const overviewQuery = trpc.teamly.getOverview.useQuery(
    { studentId: activeStudentId },
    { refetchOnWindowFocus: false }
  );

  const respondInvite = trpc.teamly.respondInvitation.useMutation({
    onSuccess: res => {
      toast.success(
        res.status === "accepted" ? "Joined team successfully!" : "Invitation declined."
      );
      utils.teamly.getOverview.invalidate();
      utils.teamly.listTeams.invalidate();
    },
    onError: err => toast.error(err.message),
  });

  const markNotifRead = trpc.teamly.markNotificationRead.useMutation({
    onSuccess: () => utils.teamly.getOverview.invalidate(),
  });

  const data = overviewQuery.data;

  return (
    <div className="max-w-7xl mx-auto">
      <TeamlyHeaderBar
        title="Let's build something meaningful together."
        subtitle="Your collaborative execution hub inside CareerizOS — assemble balanced teams, deliver real projects, and grow your verified portfolio."
        actions={
          <div className="flex items-center gap-2">
            <Link href="/teamly/discover">
              <Button size="sm" className="h-8 text-xs bg-[var(--teamly)] hover:bg-[var(--teamly)]/90 text-[var(--teamly-foreground)]">
                Find Teammates
              </Button>
            </Link>
            <Link href="/teamly/teams">
              <Button size="sm" variant="outline" className="h-8 text-xs">
                Manage Teams
              </Button>
            </Link>
          </div>
        }
      />

      {overviewQuery.isLoading || !data ? (
        <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--teamly)]" />
          Loading your Teamly collaboration hub...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Profile Completion + Contextual AI Recommendation */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-2 border-[var(--teamly)]/30 bg-gradient-to-br from-[var(--teamly-muted)]/60 via-card to-card">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--teamly)]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Recommended Next Step
                  </div>
                  {data.stats.pendingCareerSyncCount > 0 && (
                    <Badge className="bg-emerald-600 text-white text-[10px]">
                      {data.stats.pendingCareerSyncCount} Career Sync Ready
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-lg">{data.contextualRecommendation.title}</CardTitle>
                <CardDescription className="text-foreground/80">
                  {data.contextualRecommendation.detail}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-1 flex flex-wrap items-center gap-2">
                <Link href={data.contextualRecommendation.actionRoute}>
                  <Button
                    size="sm"
                    className="bg-[var(--teamly)] hover:bg-[var(--teamly)]/90 text-[var(--teamly-foreground)] gap-1.5"
                  >
                    {data.contextualRecommendation.actionLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
                <Link href="/teamly/agent">
                  <Button size="sm" variant="outline">
                    Open Team AI Agent
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold">Collaboration Profile</CardTitle>
                  <span className="font-telemetry text-sm font-bold text-[var(--teamly)]">
                    {data.viewerProfile?.profileCompletionPct ?? 0}%
                  </span>
                </div>
                <CardDescription className="text-xs">
                  {data.viewerProfile?.seekingTeam
                    ? "Actively visible & seeking teammates"
                    : "Not actively seeking new teams"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--teamly)] transition-all"
                    style={{ width: `${data.viewerProfile?.profileCompletionPct ?? 0}%` }}
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {(data.viewerProfile?.preferredRoles ?? []).slice(0, 3).map(r => (
                    <Badge key={r} variant="secondary" className="text-[10px]">
                      {r}
                    </Badge>
                  ))}
                </div>
                <Link href="/teamly/profile">
                  <Button variant="outline" size="sm" className="w-full h-8 text-xs">
                    Edit Skills, Availability & Privacy
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          {/* Honest Dashboard Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: "Active Teams", value: data.stats.activeTeams, icon: Users, route: "/teamly/teams" },
              { label: "Active Projects", value: data.stats.activeProjects, icon: FolderKanban, route: "/teamly/workspace" },
              { label: "Pending Invites", value: data.stats.pendingInvitations, icon: MailOpen, route: "/teamly/teams" },
              { label: "Open Tasks", value: data.stats.openTasks, icon: CalendarClock, route: "/teamly/workspace" },
              { label: "Completed Tasks", value: data.stats.completedTasks, icon: CheckCircle2, route: "/teamly/contributions" },
              { label: "Deadlines (7d)", value: data.stats.upcomingDeadlinesCount, icon: Bell, route: "/teamly/workspace" },
            ].map(stat => {
              const Icon = stat.icon;
              return (
                <Link key={stat.label} href={stat.route}>
                  <Card className="hover:border-[var(--teamly)]/50 transition-colors cursor-pointer h-full">
                    <CardContent className="p-3.5">
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span className="text-[11px] font-medium">{stat.label}</span>
                        <Icon className="h-3.5 w-3.5 text-[var(--teamly)]" />
                      </div>
                      <div className="mt-1.5 font-telemetry text-2xl font-bold text-foreground">
                        {stat.value}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>

          {/* Pending Invitations Banner */}
          {data.pendingInvitations.length > 0 && (
            <Card className="border-amber-500/40 bg-amber-500/5">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <MailOpen className="h-4 w-4 text-amber-600" />
                  Pending Team Invitations ({data.pendingInvitations.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {data.pendingInvitations.map(inv => (
                  <div
                    key={inv.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-border bg-card p-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold">
                        {inv.teamName}{" "}
                        <Badge variant="secondary" className="ml-1 text-[10px]">
                          Role: {inv.proposedRole}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        From {inv.inviterName}: "{inv.message}"
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        className="h-7 text-xs bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                        disabled={respondInvite.isPending}
                        onClick={() =>
                          respondInvite.mutate({
                            invitationId: inv.id,
                            studentId: activeStudentId,
                            decision: "accepted",
                          })
                        }
                      >
                        Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        disabled={respondInvite.isPending}
                        onClick={() =>
                          respondInvite.mutate({
                            invitationId: inv.id,
                            studentId: activeStudentId,
                            decision: "rejected",
                          })
                        }
                      >
                        Decline
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Active Teams & Upcoming Deadlines */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">Your Active Teams</h2>
                <Link href="/teamly/teams" className="text-xs text-[var(--teamly)] hover:underline">
                  View all teams →
                </Link>
              </div>
              {data.myTeams.length === 0 ? (
                <Card>
                  <CardContent className="p-6 text-center space-y-2">
                    <p className="text-sm text-muted-foreground">
                      You have not joined a team yet under this identity.
                    </p>
                    <div className="flex justify-center gap-2">
                      <Link href="/teamly/find-team">
                        <Button size="sm" className="bg-[var(--teamly)] text-[var(--teamly-foreground)]">
                          Browse Recruiting Teams
                        </Button>
                      </Link>
                      <Link href="/teamly/teams">
                        <Button size="sm" variant="outline">
                          Create a Team
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {data.myTeams.map(team => (
                    <Card key={team.id} className="flex flex-col justify-between">
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span
                                className="h-3 w-3 rounded-full shrink-0"
                                style={{ backgroundColor: team.avatarColor }}
                              />
                              <CardTitle className="text-base">{team.name}</CardTitle>
                            </div>
                            <CardDescription className="text-xs mt-1 line-clamp-2">
                              {team.objective}
                            </CardDescription>
                          </div>
                          <Badge variant="outline" className="text-[10px] shrink-0">
                            {team.category}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>
                            {team.memberCount}/{team.preferredSize} members · {team.collaborationMode}
                          </span>
                          <span className="font-telemetry">
                            {team.completedTaskCount}/{team.openTaskCount + team.completedTaskCount} tasks
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {team.members.slice(0, 4).map(m => (
                            <Badge key={m.id} variant="secondary" className="text-[10px]">
                              {m.profile?.displayName ?? m.studentId} ({m.specialtyTitle})
                            </Badge>
                          ))}
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          {team.projects[0] ? (
                            <Link href={`/teamly/workspace/${team.projects[0].id}`} className="flex-1">
                              <Button size="sm" className="w-full h-8 text-xs bg-[var(--teamly)] text-[var(--teamly-foreground)]">
                                Open Project Workspace
                              </Button>
                            </Link>
                          ) : (
                            <Link href="/teamly/teams" className="flex-1">
                              <Button size="sm" variant="outline" className="w-full h-8 text-xs">
                                Manage Team
                              </Button>
                            </Link>
                          )}
                          <Link href="/teamly/messages">
                            <Button size="sm" variant="outline" className="h-8 text-xs">
                              Chat
                            </Button>
                          </Link>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {/* Upcoming Deadlines + Notifications */}
            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Upcoming Team Deadlines</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {data.upcomingDeadlines.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No urgent deadlines within the next 7 days.
                    </p>
                  ) : (
                    data.upcomingDeadlines.map(task => (
                      <Link
                        key={task.id}
                        href={`/teamly/workspace/${task.projectId}`}
                        className="block rounded-lg border border-border p-2.5 hover:border-[var(--teamly)]/50 transition-colors"
                      >
                        <div className="text-xs font-medium text-foreground line-clamp-1">
                          {task.title}
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                          <span>{task.assigneeName}</span>
                          <span className="font-telemetry">
                            Due{" "}
                            {new Date(task.dueDateIso).toLocaleDateString(undefined, {
                              month: "short",
                              day: "numeric",
                            })}
                          </span>
                        </div>
                      </Link>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm">Teamly Notifications</CardTitle>
                    {data.stats.unreadNotifications > 0 && (
                      <Badge className="bg-[var(--teamly)] text-[var(--teamly-foreground)] text-[10px]">
                        {data.stats.unreadNotifications} unread
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 max-h-56 overflow-y-auto">
                  {data.notifications.length === 0 ? (
                    <p className="text-xs text-muted-foreground">All caught up.</p>
                  ) : (
                    data.notifications.slice(0, 6).map(n => (
                      <div
                        key={n.id}
                        className={`rounded-lg border p-2.5 text-xs ${
                          n.isRead
                            ? "border-border/60 bg-background/50 text-muted-foreground"
                            : "border-[var(--teamly)]/40 bg-[var(--teamly-muted)]/40 text-foreground"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-medium">{n.title}</span>
                          {!n.isRead && (
                            <button
                              type="button"
                              onClick={() =>
                                markNotifRead.mutate({
                                  notificationId: n.id,
                                  studentId: activeStudentId,
                                })
                              }
                              className="text-[10px] text-[var(--teamly)] hover:underline shrink-0"
                            >
                              Mark read
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{n.message}</p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Recommended Teammates & Recruiting Teams */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">AI-Recommended Complementary Teammates</h2>
                <Link href="/teamly/discover" className="text-xs text-[var(--teamly)] hover:underline">
                  Explore directory →
                </Link>
              </div>
              <div className="space-y-3">
                {data.recommendedTeammates.slice(0, 3).map(({ profile, match }) => (
                  <Card key={profile.studentId}>
                    <CardContent className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white shrink-0"
                            style={{ backgroundColor: profile.avatarColor }}
                          >
                            {profile.displayName.slice(0, 2).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold truncate">
                              {profile.displayName}
                              {profile.isDemo && (
                                <Badge variant="outline" className="ml-1.5 text-[9px]">
                                  Demo
                                </Badge>
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground truncate">
                              {profile.preferredRoles[0] ?? "Collaborator"} · {profile.education}
                            </div>
                          </div>
                        </div>
                        <Link href="/teamly/discover">
                          <Button size="sm" variant="outline" className="h-7 text-xs">
                            View
                          </Button>
                        </Link>
                      </div>
                      <MatchScoreCard match={match} compact />
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">Recruiting Teams & Recent Activity</h2>
                <Link href="/teamly/find-team" className="text-xs text-[var(--teamly)] hover:underline">
                  Find a team →
                </Link>
              </div>
              <div className="space-y-3">
                {data.recommendedTeams.slice(0, 2).map(team => (
                  <Card key={team.id}>
                    <CardContent className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold">{team.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {team.category} · {team.memberCount}/{team.preferredSize} members · Open:{" "}
                            {team.openPositions.join(", ") || "Contributors"}
                          </div>
                        </div>
                        <Link href="/teamly/find-team">
                          <Button size="sm" variant="outline" className="h-7 text-xs">
                            Apply
                          </Button>
                        </Link>
                      </div>
                      {team.match && <MatchScoreCard match={team.match} compact />}
                    </CardContent>
                  </Card>
                ))}

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Recent Team Activity</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {data.recentActivity.slice(0, 5).map(act => (
                      <div
                        key={act.id}
                        className="flex items-start justify-between gap-2 text-xs border-b border-border/50 pb-2 last:border-0 last:pb-0"
                      >
                        <div>
                          <span className="font-medium text-foreground">{act.actorName}</span>{" "}
                          <span className="text-muted-foreground">{act.summary}</span>
                        </div>
                        <Badge variant="secondary" className="text-[10px] shrink-0">
                          {act.teamName}
                        </Badge>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
