import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import type { InterviewMode } from "@shared/careeros";
import { trpc } from "@/lib/trpc";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { ProviderBadge } from "@/components/CareerOSLogo";
import {
  CheckCircle2,
  Clock,
  HelpCircle,
  Loader2,
  MessageSquareCode,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";

const MODES: Array<{ key: InterviewMode; label: string; desc: string }> = [
  { key: "technical", label: "Technical Deep-Dive", desc: "Code, architecture, trade-offs & debugging" },
  { key: "behavioral", label: "Behavioral (STAR)", desc: "Ownership, teamwork, conflict & prioritization" },
  { key: "admission_stream", label: "Stream / College Prep", desc: "Class 10 stream clarity, university & fellowship panels" },
];

export default function InterviewPage() {
  const {
    activeAccount,
    snapshot,
    readiness,
    workspace,
    addInterviewTurn,
    clearInterviewHistory,
  } = useCareerOS();

  const defaultMode: InterviewMode =
    activeAccount.stage === "class_10" || activeAccount.stage === "class_11_12"
      ? "admission_stream"
      : "technical";

  const [mode, setMode] = useState<InterviewMode>(defaultMode);
  const [currentQ, setCurrentQ] = useState<{
    question: string;
    focusArea: string;
    hint: string;
    groundedIn: string;
    provider: string;
    mode: InterviewMode;
  } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [answer, setAnswer] = useState("");
  const [seconds, setSeconds] = useState(0);

  const nextQMutation = trpc.ai.mockInterviewNext.useMutation();
  const evalMutation = trpc.ai.mockInterviewEvaluate.useMutation();

  // Reset active question when switching account
  useEffect(() => {
    setMode(
      activeAccount.stage === "class_10" || activeAccount.stage === "class_11_12"
        ? "admission_stream"
        : "technical"
    );
    setCurrentQ(null);
    setAnswer("");
    setSeconds(0);
  }, [activeAccount.id, activeAccount.stage]);

  useEffect(() => {
    if (!currentQ) return;
    const id = window.setInterval(() => setSeconds(s => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [currentQ]);

  const askNextQuestion = async (selectedMode = mode) => {
    setMode(selectedMode);
    setShowHint(false);
    setAnswer("");
    setSeconds(0);

    const prevQuestions = activeAccount.interviewHistory.slice(-15).map(t => t.question);
    try {
      const res = await nextQMutation.mutateAsync({
        snapshot,
        mode: selectedMode,
        previousQuestions: prevQuestions,
        aiSettings: workspace.aiSettings,
      });

      setCurrentQ({
        ...res.data,
        provider: res.provider,
        mode: selectedMode,
      });
    } catch {
      toast.error("Could not reach AI interview service. Retry or enable Fallback Mode in Settings.");
    }
  };

  const submitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentQ || answer.trim().length < 8 || evalMutation.isPending) return;

    const originAccountId = activeAccount.id;
    try {
      const res = await evalMutation.mutateAsync({
        snapshot,
        mode: currentQ.mode,
        question: currentQ.question,
        answer: answer.trim(),
        aiSettings: workspace.aiSettings,
      });

      addInterviewTurn(
        {
          id: `turn-${Date.now()}`,
          mode: currentQ.mode,
          question: currentQ.question,
          focusArea: currentQ.focusArea,
          answer: answer.trim(),
          evaluation: {
            ...res.data,
            provider: res.provider,
          },
          timestampIso: new Date().toISOString(),
        },
        originAccountId
      );

      setCurrentQ(null);
      setAnswer("");
      setSeconds(0);
    } catch {
      toast.error("Interview evaluation failed. Please retry or check Settings.");
    }
  };

  const formatTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <MessageSquareCode className="h-4 w-4" />
            <span>MODULE 10 · INTERACTIVE INTERVIEW SIMULATOR</span>
          </div>
          <h1 className="text-2xl font-bold mt-1">AI Mock Interview &amp; Readiness Simulator</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            One grounded question at a time for <strong>{activeAccount.activeCareerGoal.title}</strong>, evaluated with a structured rubric that updates your live Readiness Score.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="font-telemetry text-xs">
            Avg Score: {readiness.interviewPct}% ({activeAccount.interviewHistory.length} rounds)
          </Badge>
          {activeAccount.interviewHistory.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              onClick={clearInterviewHistory}
              className="text-xs text-muted-foreground gap-1"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Mode Selection Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {MODES.map(m => (
          <button
            key={m.key}
            type="button"
            disabled={Boolean(currentQ)}
            onClick={() => setMode(m.key)}
            className={`rounded-xl border p-4 text-left transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
              mode === m.key
                ? "border-primary bg-primary/8 ring-1 ring-primary/25"
                : "border-border bg-card hover:border-primary/35"
            }`}
          >
            <div className="text-sm font-semibold text-foreground">{m.label}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{m.desc}</div>
          </button>
        ))}
      </div>

      {/* Active Interview Booth */}
      <Card>
        <CardHeader className="pb-3 border-b">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Live Interview Booth</CardTitle>
              <CardDescription className="text-xs">
                Mode: <strong className="capitalize">{mode.replace("_", " / ")}</strong> · Grounded in {activeAccount.name}'s verified skills &amp; completed projects
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {currentQ && (
                <Badge variant="outline" className="font-telemetry text-xs gap-1">
                  <Clock className="h-3 w-3" />
                  {formatTime(seconds)}
                </Badge>
              )}
              <Button
                size="sm"
                disabled={nextQMutation.isPending}
                onClick={() => askNextQuestion(mode)}
                className="gap-1.5"
              >
                {nextQMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                {currentQ ? "Draw Another Question" : "Start Next Question"}
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-5">
          {!currentQ ? (
            <div className="py-10 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Sparkles className="h-6 w-6" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="text-sm font-semibold">Ready for your next mock round?</h3>
                <p className="text-xs text-muted-foreground">
                  CareerOS asks one role- and stage-appropriate question at a time, then grades your response across Clarity, Depth, Grounded Evidence, and Communication.
                </p>
              </div>
              <Button
                size="sm"
                disabled={nextQMutation.isPending}
                onClick={() => askNextQuestion(mode)}
                className="gap-1.5"
              >
                {nextQMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                Generate Tailored Question
              </Button>
            </div>
          ) : (
            <form onSubmit={submitAnswer} className="space-y-4">
              <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary" className="text-[11px]">
                      {currentQ.focusArea}
                    </Badge>
                    <Badge variant="outline" className="text-[10px] gap-1">
                      <ShieldCheck className="h-3 w-3 text-emerald-600" />
                      {currentQ.groundedIn}
                    </Badge>
                  </div>
                  <ProviderBadge provider={currentQ.provider} />
                </div>
                <p className="text-base font-semibold text-foreground leading-snug pt-1">
                  {currentQ.question}
                </p>
                <div>
                  <button
                    type="button"
                    onClick={() => setShowHint(v => !v)}
                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    {showHint ? "Hide coaching hint" : "Show structure hint"}
                  </button>
                  {showHint && (
                    <p className="mt-1.5 text-xs text-muted-foreground bg-background rounded-md p-2.5 border">
                      {currentQ.hint}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Textarea
                  value={answer}
                  onChange={e => setAnswer(e.target.value)}
                  rows={5}
                  placeholder="Type your response clearly (aim for 60–150 words citing real skills, steps, or project decisions)..."
                  className="text-sm leading-relaxed"
                />
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-telemetry">
                    {answer.trim().split(/\s+/).filter(Boolean).length} words
                  </span>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={answer.trim().length < 10 || evalMutation.isPending}
                    className="gap-1.5"
                  >
                    {evalMutation.isPending ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Evaluating Answer...
                      </>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        Submit &amp; Score Answer
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Evaluated Transcript History */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold">
          Evaluated Interview History ({activeAccount.interviewHistory.length})
        </h2>
        {activeAccount.interviewHistory.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-xs text-muted-foreground">
              Complete your first mock question above to unlock rubric scorecards and live Readiness updates.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {activeAccount.interviewHistory.map(turn => (
              <Card key={turn.id}>
                <CardHeader className="pb-3 border-b">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className="text-[10px] capitalize">
                          {turn.mode.replace("_", " / ")}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px]">
                          {turn.focusArea}
                        </Badge>
                        {turn.evaluation.provider && (
                          <ProviderBadge provider={turn.evaluation.provider} />
                        )}
                      </div>
                      <CardTitle className="text-sm leading-snug pt-1">
                        {turn.question}
                      </CardTitle>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-telemetry text-2xl font-bold text-primary">
                        {turn.evaluation.score}/100
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        Overall Score
                      </div>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-4 space-y-4 text-xs">
                  <div className="rounded-lg bg-muted/40 border p-3">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                      Your Response
                    </div>
                    <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                      {turn.answer}
                    </p>
                  </div>

                  {/* 4-Factor Rubric */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {(
                      [
                        { label: "Clarity", val: turn.evaluation.rubric.clarity },
                        { label: "Depth", val: turn.evaluation.rubric.depth },
                        { label: "Evidence", val: turn.evaluation.rubric.evidence },
                        { label: "Communication", val: turn.evaluation.rubric.communication },
                      ] as const
                    ).map(r => (
                      <div key={r.label} className="rounded-lg border p-2.5 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">{r.label}</span>
                          <span className="font-telemetry font-bold">{r.val}%</span>
                        </div>
                        <Progress value={r.val} className="h-1.5" />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3 space-y-1.5">
                      <div className="font-semibold text-emerald-700 dark:text-emerald-300">
                        Strengths
                      </div>
                      {turn.evaluation.strengths.map((s, i) => (
                        <div key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </div>
                      ))}
                    </div>
                    <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-3 space-y-1.5">
                      <div className="font-semibold text-amber-700 dark:text-amber-300">
                        Concrete Improvement Advice
                      </div>
                      {turn.evaluation.improvements.map((imp, i) => (
                        <div key={i} className="flex items-start gap-1.5">
                          <span className="font-bold text-amber-600">→</span>
                          <span>{imp}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-lg bg-primary/5 border border-primary/20 p-3">
                    <span className="font-semibold text-primary">How to Upgrade: </span>
                    <span className="text-foreground">{turn.evaluation.sampleUpgrade}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
