import React, { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { StudyTopic } from "@shared/careeros";
import { trpc } from "@/lib/trpc";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { ProviderBadge } from "@/components/CareerOSLogo";
import {
  Award,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Plus,
  Sparkles,
  XCircle,
} from "lucide-react";

export default function LearnPage() {
  const {
    activeAccount,
    snapshot,
    skillGaps,
    workspace,
    upsertSkill,
    toggleStudyTopicCompleted,
    recordStudyQuizResult,
    replaceStudyPlan,
    toggleVaultItem,
    isSavedInVault,
  } = useCareerOS();

  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillLevel, setNewSkillLevel] = useState(50);
  const [activeQuizTopicId, setActiveQuizTopicId] = useState<string | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [aiMeta, setAiMeta] = useState<{
    focusNote: string;
    provider: string;
    latencyMs: number;
  } | null>(null);

  const studyMutation = trpc.ai.generateStudyPlan.useMutation();

  const handleGeneratePlan = async (targetSkill?: string) => {
    const res = await studyMutation.mutateAsync({
      snapshot,
      targetSkill,
      aiSettings: workspace.aiSettings,
    });
    const nextTopics: StudyTopic[] = res.data.topics.map(t => ({
      ...t,
      completed: false,
      quizPassed: false,
    }));
    replaceStudyPlan(nextTopics);
    setAiMeta({
      focusNote: res.data.focusNote,
      provider: res.provider,
      latencyMs: res.latencyMs,
    });
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    upsertSkill({
      name: newSkillName.trim(),
      level: newSkillLevel,
      category: "technical",
      verifiedBy: "Self-Assessed",
    });
    setNewSkillName("");
    setNewSkillLevel(50);
  };

  const activeQuizTopic = activeAccount.studyPlan.find(t => t.id === activeQuizTopicId);

  const openQuiz = (topicId: string) => {
    setActiveQuizTopicId(topicId);
    setSelectedAnswers({});
    setQuizSubmitted(false);
  };

  const submitQuiz = () => {
    if (!activeQuizTopic || activeQuizTopic.quiz.length === 0) return;
    let correct = 0;
    for (const q of activeQuizTopic.quiz) {
      if (selectedAnswers[q.id] === q.correctIndex) correct++;
    }
    const scorePct = Math.round((correct / activeQuizTopic.quiz.length) * 100);
    setQuizSubmitted(true);
    recordStudyQuizResult(activeQuizTopic.id, scorePct);
  };

  const chartData = skillGaps.map(g => ({
    name: g.skillName.length > 15 ? `${g.skillName.slice(0, 14)}…` : g.skillName,
    Current: g.currentLevel,
    Target: g.targetLevel,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <BookOpen className="h-4 w-4" />
            <span>BLOCK 3 · SKILL GAP ANALYZER &amp; UPSKILL ENGINE</span>
          </div>
          <h1 className="text-2xl font-bold mt-1">Learn &amp; Upskill Engine</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Compare your skills against <strong>{activeAccount.activeCareerGoal.title}</strong> benchmarks. Completing drills &amp; passing Knowledge Checks upgrades proficiency live.
          </p>
        </div>

        <Button
          size="sm"
          disabled={studyMutation.isPending}
          onClick={() => handleGeneratePlan()}
          className="gap-1.5 self-start lg:self-auto"
        >
          {studyMutation.isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          AI Regenerate Study Plan
        </Button>
      </div>

      {/* Top Split: Skill Gap Chart (7 cols) + Skill Calibration Panel (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Exact Skill Gap Comparison</CardTitle>
            <CardDescription className="text-xs">
              Current level vs required threshold for {activeAccount.activeCareerGoal.title}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div
              className="h-[230px] w-full"
              role="img"
              aria-label={`Skill gap comparison chart for ${activeAccount.activeCareerGoal.title}: ${skillGaps
                .map(g => `${g.skillName} ${g.currentLevel}% of ${g.targetLevel}%`)
                .join(", ")}`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: "8px", fontSize: "12px" }} />
                  <Bar dataKey="Current" fill="var(--color-chart-1)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Target" fill="var(--color-chart-2)" radius={[4, 4, 0, 0]} fillOpacity={0.35} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {skillGaps.map(g => (
                <div
                  key={g.skillName}
                  className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{g.skillName}</div>
                    <div className="font-telemetry text-[11px] text-muted-foreground">
                      {g.currentLevel}% / {g.targetLevel}% target
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {g.gap > 0 ? (
                      <>
                        <Badge variant="outline" className="font-telemetry text-[10px] text-amber-600 border-amber-500/30">
                          -{g.gap}%
                        </Badge>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 px-2 text-[11px]"
                          disabled={studyMutation.isPending}
                          onClick={() => handleGeneratePlan(g.skillName)}
                        >
                          Drill
                        </Button>
                      </>
                    ) : (
                      <Badge className="text-[10px] bg-emerald-600 hover:bg-emerald-600">
                        Met
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Your Verified Skill Levels</CardTitle>
            <CardDescription className="text-xs">
              Adjust current skills or add new skills—updates readiness &amp; role matching instantly
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="max-h-[220px] overflow-y-auto space-y-3 pr-1">
              {activeAccount.skills.map(sk => (
                <div key={sk.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{sk.name}</span>
                    <span className="font-telemetry font-semibold text-primary">
                      {sk.level}%
                    </span>
                  </div>
                  <Slider
                    value={[sk.level]}
                    min={0}
                    max={100}
                    step={2}
                    onValueChange={v => upsertSkill({ ...sk, level: v[0] })}
                  />
                </div>
              ))}
            </div>

            <form onSubmit={handleAddSkill} className="pt-3 border-t space-y-2">
              <div className="text-xs font-semibold">Add Skill to Profile</div>
              <div className="flex gap-2">
                <Input
                  value={newSkillName}
                  onChange={e => setNewSkillName(e.target.value)}
                  placeholder="e.g., Docker, Figma, PyTorch"
                  className="h-8 text-xs"
                />
                <Button type="submit" size="sm" className="h-8 gap-1 text-xs shrink-0">
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {aiMeta && (
        <div className="rounded-lg border border-primary/25 bg-primary/6 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>{aiMeta.focusNote}</span>
          <ProviderBadge provider={aiMeta.provider} latencyMs={aiMeta.latencyMs} />
        </div>
      )}

      {/* Interactive Knowledge Check Drawer/Panel */}
      {activeQuizTopic && (
        <Card className="border-primary ring-1 ring-primary/25">
          <CardHeader className="pb-3 border-b bg-primary/5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4 text-primary" />
                  Knowledge Check: {activeQuizTopic.title}
                </CardTitle>
                <CardDescription className="text-xs">
                  Pass (&gt;= 66%) to earn a live +10% proficiency upgrade in{" "}
                  <strong>{activeQuizTopic.skillName}</strong>
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActiveQuizTopicId(null)}
              >
                Close
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-5">
            {activeQuizTopic.quiz.map((q, qIdx) => {
              const picked = selectedAnswers[q.id];
              const isCorrect = picked === q.correctIndex;
              return (
                <div key={q.id} className="space-y-2.5">
                  <div className="text-sm font-semibold">
                    Q{qIdx + 1}. {q.question}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const chosen = picked === oIdx;
                      let stateStyle = chosen
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-border hover:bg-accent/50";
                      if (quizSubmitted) {
                        if (oIdx === q.correctIndex) {
                          stateStyle = "border-emerald-600 bg-emerald-500/12 text-foreground";
                        } else if (chosen && oIdx !== q.correctIndex) {
                          stateStyle = "border-destructive bg-destructive/10 text-foreground";
                        }
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={quizSubmitted}
                          onClick={() =>
                            setSelectedAnswers(prev => ({ ...prev, [q.id]: oIdx }))
                          }
                          className={`rounded-lg border p-3 text-left text-xs transition-colors ${stateStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <div
                      className={`rounded-md p-2.5 text-xs flex items-start gap-2 ${
                        isCorrect
                          ? "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                          : "bg-amber-500/10 text-amber-800 dark:text-amber-300"
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      )}
                      <span>{q.explanation}</span>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="flex items-center justify-end gap-2 pt-2 border-t">
              {quizSubmitted ? (
                <Button size="sm" onClick={() => setActiveQuizTopicId(null)}>
                  Done &amp; Return to Study Plan
                </Button>
              ) : (
                <Button
                  size="sm"
                  disabled={
                    Object.keys(selectedAnswers).length < activeQuizTopic.quiz.length
                  }
                  onClick={submitQuiz}
                >
                  Submit Knowledge Check
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Structured Daily / Weekly Study Plan Cards */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold">
          Structured Daily &amp; Weekly Study Plan ({activeAccount.studyPlan.length} Modules)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeAccount.studyPlan.map(topic => {
            const saved = isSavedInVault("learning", topic.id);
            return (
              <Card
                key={topic.id}
                className={topic.completed ? "border-emerald-500/35 bg-emerald-500/4" : ""}
              >
                <CardHeader className="pb-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Checkbox
                        checked={topic.completed}
                        onCheckedChange={() => toggleStudyTopicCompleted(topic.id)}
                        className="mt-1"
                        aria-label={`Mark ${topic.title} complete`}
                      />
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="secondary" className="text-[10px]">
                            {topic.skillName}
                          </Badge>
                          <Badge variant="outline" className="text-[10px] capitalize">
                            {topic.cadence} · {topic.estimatedHours}h
                          </Badge>
                          {topic.quizPassed && (
                            <Badge className="text-[10px] bg-emerald-600 hover:bg-emerald-600 gap-1">
                              <Award className="h-3 w-3" />
                              Quiz {topic.quizScore ?? 100}%
                            </Badge>
                          )}
                        </div>
                        <CardTitle className="text-sm leading-snug pt-0.5">
                          {topic.title}
                        </CardTitle>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 shrink-0"
                      onClick={() =>
                        toggleVaultItem({
                          kind: "learning",
                          refId: topic.id,
                          title: topic.title,
                          subtitle: `${topic.skillName} · ${topic.estimatedHours}h`,
                          tags: [topic.cadence, topic.skillName],
                          note: topic.practiceTask,
                        })
                      }
                      aria-label="Bookmark study topic"
                    >
                      {saved ? (
                        <BookmarkCheck className="h-4 w-4 text-primary" />
                      ) : (
                        <Bookmark className="h-4 w-4 text-muted-foreground" />
                      )}
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 text-xs">
                  <p className="text-muted-foreground leading-relaxed">{topic.summary}</p>
                  <div className="rounded-lg bg-muted/45 border p-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-primary mb-1">
                      Hands-On Practice Task
                    </div>
                    <p className="text-foreground leading-relaxed">{topic.practiceTask}</p>
                  </div>
                  {topic.resources.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {topic.resources.map((res, i) => (
                        <Badge key={i} variant="outline" className="text-[10px] font-normal">
                          {res}
                        </Badge>
                      ))}
                    </div>
                  )}
                  <div className="pt-2 border-t flex items-center justify-between gap-2">
                    <Button
                      size="sm"
                      variant={topic.quizPassed ? "outline" : "default"}
                      className="h-7 text-xs gap-1.5"
                      disabled={topic.quiz.length === 0}
                      onClick={() => openQuiz(topic.id)}
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      {topic.quizPassed ? "Retake Knowledge Check" : "Take Knowledge Check"}
                    </Button>
                    <span className="text-[11px] text-muted-foreground">
                      {topic.quiz.length} questions
                    </span>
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
