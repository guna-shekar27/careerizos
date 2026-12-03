import React, { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EDUCATION_STAGE_LABELS,
  type CareerPath,
  type DiscoverAssessment,
  type EducationStage,
} from "@shared/careeros";
import { trpc } from "@/lib/trpc";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { ProviderBadge } from "@/components/CareerOSLogo";
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Compass,
  Loader2,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";

const SUBJECT_CHIPS = [
  "Mathematics",
  "Computer Science",
  "Physics",
  "Economics",
  "Design & Art",
  "Biology",
  "Data Structures",
  "Operating Systems",
  "Statistics",
  "Business Studies",
];

const STRENGTH_CHIPS = [
  "Logical Reasoning",
  "Rapid Prototyping",
  "Systems Architecture",
  "Visual Design",
  "Debugging & Analysis",
  "Writing & Storytelling",
  "Team Leadership",
  "Hands-On Tinkering",
];

const INTEREST_CHIPS = [
  "AI & Agents",
  "Full-Stack Web",
  "Robotics & Hardware",
  "Distributed Systems",
  "Product Design",
  "FinTech & Quant",
  "Cybersecurity",
  "Open Source",
  "Space & Climate Tech",
];

const WORK_STYLES: Array<{
  value: DiscoverAssessment["workStyle"];
  label: string;
  desc: string;
}> = [
  { value: "builder", label: "Builder", desc: "Loves shipping apps, prototypes & tangible systems" },
  { value: "analyst", label: "Systems Analyst", desc: "Enjoys dissecting data, bottlenecks & trade-offs" },
  { value: "researcher", label: "Deep Researcher", desc: "Drawn to first principles, experiments & papers" },
  { value: "creative", label: "Creative Designer", desc: "Blends human empathy, visuals & interaction" },
  { value: "collaborator", label: "Tech Collaborator", desc: "Thrives guiding teams, users & product strategy" },
];

export default function DiscoverPage() {
  const [, setLocation] = useLocation();
  const {
    activeAccount,
    snapshot,
    workspace,
    setDiscoveredCareers,
    setActiveCareerGoal,
    updateActiveAccountProfile,
    toggleVaultItem,
    isSavedInVault,
  } = useCareerOS();

  const [step, setStep] = useState(1);
  const [stage, setStage] = useState<EducationStage>(activeAccount.stage);
  const [favoriteSubjects, setFavoriteSubjects] = useState<string[]>(activeAccount.favoriteSubjects);
  const [strengths, setStrengths] = useState<string[]>(activeAccount.strengths);
  const [interests, setInterests] = useState<string[]>(activeAccount.interests);
  const [workStyle, setWorkStyle] = useState<DiscoverAssessment["workStyle"]>(activeAccount.workStyle);
  const [weeklyHours, setWeeklyHours] = useState<number>(10);
  const [constraints, setConstraints] = useState("");
  const [customSubject, setCustomSubject] = useState("");
  const [lastMeta, setLastMeta] = useState<{
    summary: string;
    provider: string;
    latencyMs: number;
  } | null>(null);

  const discoverMutation = trpc.ai.discoverCareers.useMutation();

  const toggleChip = (list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, value: string) => {
    setList(prev =>
      prev.includes(value) ? prev.filter(item => item !== value) : [...prev, value]
    );
  };

  const runDiscovery = async () => {
    const assessment: DiscoverAssessment = {
      stage,
      favoriteSubjects: favoriteSubjects.length ? favoriteSubjects : ["Mathematics", "Computer Science"],
      strengths: strengths.length ? strengths : ["Logical Reasoning"],
      interests: interests.length ? interests : ["Technology & Building"],
      workStyle,
      weeklyHours,
      constraints,
    };

    updateActiveAccountProfile({
      stage,
      favoriteSubjects: assessment.favoriteSubjects,
      strengths: assessment.strengths,
      interests: assessment.interests,
      workStyle,
    });

    const res = await discoverMutation.mutateAsync({
      snapshot: {
        ...snapshot,
        stage,
        stageLabel: EDUCATION_STAGE_LABELS[stage],
        favoriteSubjects: assessment.favoriteSubjects,
        strengths: assessment.strengths,
        interests: assessment.interests,
        workStyle,
      },
      assessment,
      aiSettings: workspace.aiSettings,
    });

    const mapped: CareerPath[] = res.data.recommendations.map(r => ({
      ...r,
      stages: [stage],
    }));
    setDiscoveredCareers(mapped);
    setLastMeta({
      summary: res.data.summary,
      provider: res.provider,
      latencyMs: res.latencyMs,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <Compass className="h-4 w-4" />
            <span>BLOCK 1 · CAREER &amp; STREAM INTELLIGENCE</span>
          </div>
          <h1 className="text-2xl font-bold mt-1">Discover Career &amp; Stream Finder</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Supports Class 10 stream selection, undergraduate specialization, and career pivots—grounded in your actual strengths.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            Active Goal: {activeAccount.activeCareerGoal.title}
          </Badge>
        </div>
      </div>

      {/* Multi-Step Assessment Card */}
      <Card>
        <CardHeader className="pb-3 border-b">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Interactive 4-Step Fit Assessment</CardTitle>
              <CardDescription className="text-xs">
                Step {step} of 4 — complete all steps to rank personalized career &amp; stream tracks
              </CardDescription>
            </div>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4].map(n => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setStep(n)}
                  className={`font-telemetry h-7 px-2.5 rounded-md text-xs font-semibold transition-colors ${
                    step === n
                      ? "bg-primary text-primary-foreground"
                      : step > n
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  0{n}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-5 space-y-5">
          {step === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label>Current Education Stage</Label>
                <Select value={stage} onValueChange={v => setStage(v as EducationStage)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(EDUCATION_STAGE_LABELS).map(([k, label]) => (
                      <SelectItem key={k} value={k}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {stage === "class_10" || stage === "class_11_12"
                    ? "Includes explicit Class 11–12 stream guidance (PCM+CS, Commerce+Math, Design) & degree pathways."
                    : "Focuses on specialization tracks, portfolio differentiation, and role readiness."}
                </p>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Weekly Focused Career Prep Hours</Label>
                  <span className="font-telemetry text-sm font-bold text-primary">
                    {weeklyHours} hrs/wk
                  </span>
                </div>
                <Slider
                  value={[weeklyHours]}
                  min={2}
                  max={30}
                  step={1}
                  onValueChange={v => setWeeklyHours(v[0])}
                />
                <p className="text-xs text-muted-foreground">
                  Calibrates realistic roadmaps and project complexity around your classes or job.
                </p>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Favorite Subjects (select all that energize you)</Label>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set([...SUBJECT_CHIPS, ...favoriteSubjects])).map(sub => {
                    const selected = favoriteSubjects.includes(sub);
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => toggleChip(favoriteSubjects, setFavoriteSubjects, sub)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                          selected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-muted/40 hover:bg-accent text-foreground"
                        }`}
                      >
                        {sub}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2 max-w-sm pt-1">
                  <Input
                    value={customSubject}
                    onChange={e => setCustomSubject(e.target.value)}
                    placeholder="Add another subject..."
                    className="h-8 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    onClick={() => {
                      if (customSubject.trim()) {
                        setFavoriteSubjects(p => Array.from(new Set([...p, customSubject.trim()])));
                        setCustomSubject("");
                      }
                    }}
                  >
                    Add
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Core Strengths</Label>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set([...STRENGTH_CHIPS, ...strengths])).map(str => {
                    const selected = strengths.includes(str);
                    return (
                      <button
                        key={str}
                        type="button"
                        onClick={() => toggleChip(strengths, setStrengths, str)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                          selected
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-border bg-muted/40 hover:bg-accent text-foreground"
                        }`}
                      >
                        {str}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-2">
              <Label>Domains &amp; Interests You Want to Explore</Label>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Set([...INTEREST_CHIPS, ...interests])).map(item => {
                  const selected = interests.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleChip(interests, setInterests, item)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-muted/40 hover:bg-accent text-foreground"
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Preferred Work Style</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {WORK_STYLES.map(ws => (
                    <button
                      key={ws.value}
                      type="button"
                      onClick={() => setWorkStyle(ws.value)}
                      className={`rounded-lg border p-3 text-left transition-colors ${
                        workStyle === ws.value
                          ? "border-primary bg-primary/8"
                          : "border-border hover:bg-accent/50"
                      }`}
                    >
                      <div className="text-xs font-semibold text-foreground">{ws.label}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">{ws.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="discover-constraints">
                  Optional Goals or Constraints (e.g., exam prep, remote internships, avoiding rote memorization)
                </Label>
                <Input
                  id="discover-constraints"
                  value={constraints}
                  onChange={e => setConstraints(e.target.value)}
                  placeholder="Optional: Tell CareerOS any preferences or constraints..."
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={step === 1}
              onClick={() => setStep(s => Math.max(1, s - 1))}
            >
              Previous Step
            </Button>
            <div className="flex items-center gap-2">
              {step < 4 ? (
                <Button type="button" size="sm" onClick={() => setStep(s => Math.min(4, s + 1))}>
                  Next Step
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                variant={step === 4 ? "default" : "secondary"}
                disabled={discoverMutation.isPending}
                onClick={runDiscovery}
                className="gap-1.5"
              >
                {discoverMutation.isPending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Analyzing Fit...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Generate Ranked Paths
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* AI Summary Banner */}
      {lastMeta && (
        <div className="rounded-xl border border-primary/25 bg-primary/6 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-primary">Assessment Synthesis</div>
            <p className="text-sm text-foreground leading-relaxed">{lastMeta.summary}</p>
          </div>
          <div className="shrink-0">
            <ProviderBadge provider={lastMeta.provider} latencyMs={lastMeta.latencyMs} />
          </div>
        </div>
      )}

      {/* Ranked Career & Stream Recommendations */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">
            Ranked Career &amp; Stream Recommendations ({activeAccount.discoveredCareers.length})
          </h2>
          <span className="text-xs text-muted-foreground">
            Click "Set as Active Career Goal" to sync all 14 modules
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {activeAccount.discoveredCareers.map((career, idx) => {
            const isActive = activeAccount.activeCareerGoal.id === career.id ||
              activeAccount.activeCareerGoal.title === career.title;
            const saved = isSavedInVault("career", career.id);

            return (
              <Card
                key={career.id}
                className={`flex flex-col justify-between transition-colors ${
                  isActive ? "border-primary ring-1 ring-primary/30" : ""
                }`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className="font-telemetry text-[11px]">
                          #{idx + 1} Match · {career.matchScore}%
                        </Badge>
                        <Badge variant="secondary" className="text-[11px]">
                          {career.streamOrTrack}
                        </Badge>
                        {isActive && (
                          <Badge className="text-[11px] gap-1 bg-emerald-600 hover:bg-emerald-600">
                            <CheckCircle2 className="h-3 w-3" />
                            Active Goal
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-lg pt-1">{career.title}</CardTitle>
                    </div>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0"
                      onClick={() =>
                        toggleVaultItem({
                          kind: "career",
                          refId: career.id,
                          title: career.title,
                          subtitle: career.streamOrTrack,
                          tags: [`${career.matchScore}% Match`, ...career.requiredSkills.slice(0, 2).map(s => s.name)],
                          note: career.whyThisFits.slice(0, 140),
                        })
                      }
                      aria-label="Bookmark career path"
                    >
                      {saved ? (
                        <BookmarkCheck className="h-4 w-4 text-primary" />
                      ) : (
                        <Bookmark className="h-4 w-4 text-muted-foreground" />
                      )}
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="rounded-lg bg-muted/45 border border-border/60 p-3">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-primary mb-1">
                        Why This Fits You
                      </div>
                      <p className="text-xs text-foreground leading-relaxed">
                        {career.whyThisFits}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-lg border p-2.5">
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                          Compensation Outlook
                        </div>
                        <div className="font-medium mt-0.5 text-foreground">
                          {career.salaryOutlook}
                        </div>
                      </div>
                      <div className="rounded-lg border p-2.5">
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                          <TrendingUp className="h-3 w-3 text-emerald-600" />
                          Growth Trajectory
                        </div>
                        <div className="font-medium mt-0.5 text-foreground">
                          {career.growthOutlook}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-muted-foreground">
                        Required Core Skills
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {career.requiredSkills.map(rs => (
                          <Badge key={rs.name} variant="outline" className="text-[11px]">
                            {rs.name} · {rs.targetLevel}%
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {career.recommendedDegrees.length > 0 && (
                      <div className="text-xs text-muted-foreground">
                        <strong className="text-foreground">Degrees / Tracks:</strong>{" "}
                        {career.recommendedDegrees.join(" · ")}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t flex flex-wrap items-center justify-between gap-2">
                    <Button
                      size="sm"
                      variant={isActive ? "secondary" : "default"}
                      disabled={isActive}
                      onClick={() => setActiveCareerGoal(career)}
                      className="gap-1.5"
                    >
                      <Target className="h-3.5 w-3.5" />
                      {isActive ? "Active Career Goal" : "Set as Active Career Goal"}
                    </Button>
                    {isActive && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setLocation("/roadmap")}
                        className="text-xs"
                      >
                        Sync Roadmap →
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
