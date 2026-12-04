import React, { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EDUCATION_STAGE_LABELS, computeSmartNextStep, daysUntil } from "@shared/careeros";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { AccountAvatar, ReadinessRing } from "@/components/CareerOSLogo";
import { PinUnlockDialog } from "@/components/AccountSwitcherModal";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Compass,
  FolderKanban,
  Map,
  MessageSquareCode,
  Radar,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";

export default function DashboardPage() {
  const [, setLocation] = useLocation();
  const {
    workspace,
    activeAccount,
    readiness,
    skillGaps,
    switchAccount,
    setCopilotOpen,
  } = useCareerOS();

  const [pinTarget, setPinTarget] = useState<{
    id: string;
    name: string;
    pin: string;
  } | null>(null);

  const handleQuickSwitch = (accountId: string) => {
    const acc = workspace.accounts.find(a => a.id === accountId);
    if (!acc) return;
    if (acc.pin && (workspace.guestMode || acc.id !== activeAccount.id)) {
      setPinTarget({ id: acc.id, name: acc.name, pin: acc.pin });
      return;
    }
    switchAccount(acc.id);
  };

  const chartData = useMemo(
    () =>
      skillGaps.map(g => ({
        name: g.skillName.length > 16 ? `${g.skillName.slice(0, 15)}…` : g.skillName,
        fullName: g.skillName,
        Current: g.currentLevel,
        Target: g.targetLevel,
      })),
    [skillGaps]
  );

  const smartNextStep = useMemo(() => computeSmartNextStep(activeAccount), [activeAccount]);

  const nextBestActions = useMemo(() => {
    const actions: Array<{
      id: string;
      tag: string;
      title: string;
      description: string;
      impact: string;
      route: string;
      cta: string;
      icon: React.ReactNode;
    }> = [];

    const biggestGap = [...skillGaps].sort((a, b) => b.gap - a.gap)[0];
    if (biggestGap && biggestGap.gap > 0) {
      actions.push({
        id: "nba-gap",
        tag: "Highest Skill Impact",
        title: `Close ${biggestGap.gap}% gap in ${biggestGap.skillName}`,
        description: `Currently ${biggestGap.currentLevel}% vs ${biggestGap.targetLevel}% target for ${activeAccount.activeCareerGoal.title}. Pass a Knowledge Check to raise proficiency live.`,
        impact: "+6–10% Skill Readiness",
        route: "/learn",
        cta: "Open Study & Quiz",
        icon: <BookOpen className="h-4 w-4 text-primary" />,
      });
    }

    const nextMs = activeAccount.roadmap.find(m => !m.completed);
    if (nextMs) {
      actions.push({
        id: "nba-ms",
        tag: "Next Roadmap Milestone",
        title: nextMs.title,
        description: `${nextMs.timeline} · Deliverable: ${nextMs.deliverable || nextMs.description}`,
        impact: "Advances Roadmap %",
        route: "/roadmap",
        cta: "Update Milestone",
        icon: <Map className="h-4 w-4 text-emerald-600" />,
      });
    }

    const activeProj =
      activeAccount.projects.find(p => p.status === "in_progress") ??
      activeAccount.projects.find(p => p.status === "planned");
    if (activeProj) {
      const done = activeProj.milestones.filter(m => m.completed).length;
      actions.push({
        id: "nba-proj",
        tag: "Portfolio Proof",
        title: `Advance "${activeProj.title}"`,
        description: `${done}/${activeProj.milestones.length} build milestones done. Completed builds unlock verified resume & LinkedIn claims.`,
        impact: "+Project Proof Score",
        route: "/studio",
        cta: "Open Build Studio",
        icon: <FolderKanban className="h-4 w-4 text-violet-600" />,
      });
    }

    actions.push({
      id: "nba-interview",
      tag: "Interview Readiness",
      title:
        activeAccount.stage === "class_10"
          ? "Run a Stream & Admission Mock Q&A"
          : `Run a Technical Mock Interview for ${activeAccount.activeCareerGoal.title}`,
      description:
        activeAccount.interviewHistory.length > 0
          ? `Current average: ${readiness.interviewPct}% across ${activeAccount.interviewHistory.length} evaluated session(s).`
          : "Get scored rubric feedback grounded strictly in your real skills and completed projects.",
      impact: "Updates Readiness Score",
      route: "/interview",
      cta: "Start Simulator",
      icon: <MessageSquareCode className="h-4 w-4 text-amber-600" />,
    });

    return actions.slice(0, 4);
  }, [activeAccount, skillGaps, readiness]);

  const upcomingDeadlines = useMemo(() => {
    const oppItems = activeAccount.opportunities
      .filter(o => o.savedReminder || o.stages.includes(activeAccount.stage))
      .map(o => ({
        id: o.id,
        title: o.title,
        org: o.organizer,
        kind: o.category,
        days: daysUntil(o.deadlineIso),
        route: "/opportunities",
        saved: o.savedReminder,
      }));
    const roleItems = activeAccount.roles
      .filter(r => r.pipelineStage !== "untracked" || r.stages.includes(activeAccount.stage))
      .map(r => ({
        id: r.id,
        title: `${r.title} (${r.company})`,
        org: r.type,
        kind: r.pipelineStage !== "untracked" ? r.pipelineStage : "role",
        days: daysUntil(r.deadlineIso),
        route: "/internships",
        saved: r.pipelineStage !== "untracked",
      }));
    return [...oppItems, ...roleItems]
      .filter(i => i.days >= 0)
      .sort((a, b) => a.days - b.days)
      .slice(0, 6);
  }, [activeAccount]);

  const pipelineCounts = useMemo(() => {
    const tracked = activeAccount.roles.filter(r => r.pipelineStage !== "untracked");
    return {
      total: tracked.length,
      applied: tracked.filter(r => r.pipelineStage === "applied").length,
      interviewing: tracked.filter(r => r.pipelineStage === "interviewing").length,
      offer: tracked.filter(r => r.pipelineStage === "offer").length,
    };
  }, [activeAccount.roles]);

  return (
    <div className="space-y-6">
      {/* Top Asymmetric Command Strip */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left 8-col Hero Readiness Workbench */}
        <Card className="xl:col-span-8 border-border/80 shadow-xs overflow-hidden">
          <CardContent className="p-5 sm:p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-3 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary" className="font-medium text-xs">
                    {EDUCATION_STAGE_LABELS[activeAccount.stage]}
                  </Badge>
                  <Badge variant="outline" className="text-xs text-muted-foreground">
                    {activeAccount.institution}
                  </Badge>
                </div>

                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                    Command Dashboard — {activeAccount.name}
                  </h1>
                  <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
                    Active Career Goal:{" "}
                    <strong className="text-foreground">
                      {activeAccount.activeCareerGoal.title}
                    </strong>{" "}
                    <span className="text-xs">
                      ({activeAccount.activeCareerGoal.streamOrTrack})
                    </span>
                  </p>
                </div>

                {/* Quick 1-click Persona Switcher Strip for Evaluators */}
                <div className="pt-1 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Instant Switch:
                  </span>
                  {workspace.accounts.slice(0, 4).map(acc => {
                    const isCurrent = acc.id === activeAccount.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => handleQuickSwitch(acc.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                          isCurrent
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-accent"
                        }`}
                      >
                        <AccountAvatar name={acc.name} color={acc.avatarColor} size="sm" />
                        <span>{acc.name.split(" ")[0]}</span>
                        <span className="opacity-70 text-[10px]">
                          ({acc.stage === "class_10" ? "Class 10" : acc.stage === "undergrad_2nd_year" ? "2nd Yr" : acc.stage === "final_year" ? "Final Yr" : "Custom"})
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => setCopilotOpen(true)} className="gap-1.5">
                    <Bot className="h-4 w-4" />
                    Ask AI Co-Pilot
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setLocation("/discover")}
                    className="gap-1.5"
                  >
                    <Compass className="h-4 w-4" />
                    Explore Careers
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setLocation("/roadmap")}
                    className="gap-1.5"
                  >
                    <Map className="h-4 w-4" />
                    View Roadmap
                  </Button>
                </div>
              </div>

              {/* Right Telemetry Ring + 4-Factor Breakdown */}
              <div className="flex flex-row md:flex-col items-center justify-between md:justify-center gap-4 rounded-xl border border-border bg-muted/35 p-4 md:w-56 shrink-0">
                <ReadinessRing score={readiness.overall} size={116} strokeWidth={9} />
                <div className="w-full space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Roadmap</span>
                    <span className="font-telemetry font-semibold">{readiness.roadmapPct}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Skill Match</span>
                    <span className="font-telemetry font-semibold">{readiness.skillMatchPct}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Project Proof</span>
                    <span className="font-telemetry font-semibold">{readiness.projectProofPct}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Interview Avg</span>
                    <span className="font-telemetry font-semibold">{readiness.interviewPct}%</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right 4-col KPI Stack */}
        <div className="xl:col-span-4 grid grid-cols-2 gap-3.5">
          <Card
            className="cursor-pointer hover:border-primary/40 transition-colors"
            onClick={() => setLocation("/roadmap")}
          >
            <CardContent className="p-4 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Roadmap</span>
                <Map className="h-4 w-4 text-primary" />
              </div>
              <div className="mt-3">
                <div className="font-telemetry text-2xl font-bold">{readiness.roadmapPct}%</div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {readiness.completedMilestones}/{readiness.totalMilestones} milestones done
                </p>
                <Progress value={readiness.roadmapPct} className="h-1.5 mt-2" />
              </div>
            </CardContent>
          </Card>

          <Card
            className="cursor-pointer hover:border-primary/40 transition-colors"
            onClick={() => setLocation("/studio")}
          >
            <CardContent className="p-4 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Projects</span>
                <FolderKanban className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-3">
                <div className="font-telemetry text-2xl font-bold">
                  {readiness.completedProjects}/{activeAccount.projects.length}
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Completed showcase builds
                </p>
                <Progress value={readiness.projectProofPct} className="h-1.5 mt-2" />
              </div>
            </CardContent>
          </Card>

          <Card
            className="cursor-pointer hover:border-primary/40 transition-colors"
            onClick={() => setLocation("/internships")}
          >
            <CardContent className="p-4 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Pipeline</span>
                <Briefcase className="h-4 w-4 text-sky-600" />
              </div>
              <div className="mt-3">
                <div className="font-telemetry text-2xl font-bold">{pipelineCounts.total}</div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {pipelineCounts.interviewing} interviewing · {pipelineCounts.offer} offer
                </p>
              </div>
            </CardContent>
          </Card>

          <Card
            className="cursor-pointer hover:border-primary/40 transition-colors"
            onClick={() => setLocation("/learn")}
          >
            <CardContent className="p-4 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Skill Gaps</span>
                <TrendingUp className="h-4 w-4 text-amber-600" />
              </div>
              <div className="mt-3">
                <div className="font-telemetry text-2xl font-bold">
                  {skillGaps.filter(g => g.gap > 0).length}
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Active skills below target
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Next Best Actions Row */}
      <section className="space-y-3">
        {/* Deterministic 6-Part Smart Next Step Card */}
        <Card className="border-primary/30 bg-primary/[0.03]">
          <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="text-[10px] font-semibold">Smart Next Step</Badge>
                <span className="text-[11px] font-medium text-muted-foreground">
                  Est. effort: {smartNextStep.estimatedEffort}
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-semibold text-foreground">
                {smartNextStep.what}
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {smartNextStep.why}
              </p>
              <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1 text-[11px] text-muted-foreground">
                <span>
                  <strong className="text-foreground">Prerequisite:</strong>{" "}
                  {smartNextStep.prerequisite}
                </span>
                <span>
                  <strong className="text-foreground">Expected outcome:</strong>{" "}
                  {smartNextStep.expectedOutcome}
                </span>
              </div>
            </div>
            <Button
              size="sm"
              className="shrink-0 gap-1.5"
              onClick={() => setLocation(smartNextStep.actionRoute)}
            >
              {smartNextStep.actionLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardContent>
        </Card>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <h2 className="text-base font-semibold">Next Best Actions (Synced Live)</h2>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs gap-1"
            onClick={() => setLocation("/agent")}
          >
            Weekly Action Plan
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {nextBestActions.map(item => (
            <Card
              key={item.id}
              className="flex flex-col justify-between hover:border-primary/40 transition-colors"
            >
              <CardHeader className="pb-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary" className="text-[10px] font-medium">
                    {item.tag}
                  </Badge>
                  {item.icon}
                </div>
                <CardTitle className="text-sm leading-snug pt-1.5">
                  {item.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 flex flex-col justify-between flex-1 gap-3">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-border/60">
                  <span className="font-telemetry text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    {item.impact}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs gap-1"
                    onClick={() => setLocation(item.route)}
                  >
                    {item.cta}
                    <ArrowRight className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Bottom Split: Skill Gap Analytics (7 cols) + Upcoming Deadlines (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" />
                Skill Gap Summary — {activeAccount.activeCareerGoal.title}
              </CardTitle>
              <CardDescription className="text-xs">
                Current verified proficiency vs role target benchmarks
              </CardDescription>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              onClick={() => setLocation("/learn")}
            >
              Upskill Plan
            </Button>
          </CardHeader>
          <CardContent className="pt-2">
            <div
              className="h-[260px] w-full"
              role="img"
              aria-label={`Skill gap bar chart for ${activeAccount.activeCareerGoal.title}: ${skillGaps
                .map(g => `${g.skillName} at ${g.currentLevel}% of ${g.targetLevel}% target`)
                .join(", ")}`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="Current" fill="var(--color-chart-1)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Target" fill="var(--color-chart-2)" radius={[4, 4, 0, 0]} fillOpacity={0.35} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {skillGaps.map(g => (
                <div
                  key={g.skillName}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/35 px-2 py-1 text-xs"
                >
                  {g.status === "met" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                  )}
                  <span className="font-medium">{g.skillName}</span>
                  <span className="font-telemetry text-[11px] text-muted-foreground">
                    {g.currentLevel}/{g.targetLevel}%
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-amber-600" />
                Upcoming Deadlines
              </CardTitle>
              <CardDescription className="text-xs">
                Hackathons, fellowships &amp; internship cutoffs
              </CardDescription>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs gap-1"
              onClick={() => setLocation("/opportunities")}
            >
              <Radar className="h-3.5 w-3.5" />
              Radar
            </Button>
          </CardHeader>
          <CardContent className="pt-2 space-y-2.5">
            {upcomingDeadlines.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLocation(item.route)}
                className="w-full flex items-center justify-between gap-3 rounded-lg border border-border/80 bg-card hover:bg-accent/50 px-3 py-2.5 text-left transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-foreground truncate">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                    <span>{item.org}</span>
                    <span>·</span>
                    <span className="capitalize">{item.kind}</span>
                    {item.saved && (
                      <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
                        Tracked
                      </Badge>
                    )}
                  </div>
                </div>
                <Badge
                  variant={item.days <= 7 ? "destructive" : "outline"}
                  className="font-telemetry text-[11px] shrink-0"
                >
                  {item.days}d left
                </Badge>
              </button>
            ))}
          </CardContent>
        </Card>
      </div>
      {pinTarget && (
        <PinUnlockDialog
          accountName={pinTarget.name}
          expectedPin={pinTarget.pin}
          open={true}
          onOpenChange={open => {
            if (!open) setPinTarget(null);
          }}
          onUnlocked={() => {
            switchAccount(pinTarget.id);
            setPinTarget(null);
          }}
        />
      )}
    </div>
  );
}
