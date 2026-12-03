import React, { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Streamdown } from "streamdown";
import { trpc } from "@/lib/trpc";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { ProviderBadge } from "@/components/CareerOSLogo";
import {
  Bot,
  CalendarCheck,
  CheckCircle2,
  Loader2,
  Play,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";

const AGENT_STARTERS = [
  "Analyze my largest skill gap and add both a study drill and a short-term milestone.",
  "How can I turn my current projects into stronger internship interview talking points?",
  "Build a realistic plan to push my Readiness Score past 85% this month.",
  "Which opportunity in my Radar should I prioritize first and why?",
];

export default function AgentPage() {
  const {
    activeAccount,
    snapshot,
    readiness,
    workspace,
    appendAgentMessages,
    clearAgentChat,
    executeAgentAction,
    setWeeklyPlan,
    syncWeeklyPlanToSchedule,
  } = useCareerOS();

  const [prompt, setPrompt] = useState("");
  const chatMutation = trpc.ai.agentChat.useMutation();
  const planMutation = trpc.ai.generateWeeklyPlan.useMutation();

  const handleSend = async (override?: string) => {
    const text = (override ?? prompt).trim();
    if (!text || chatMutation.isPending) return;
    setPrompt("");
    const originAccountId = activeAccount.id;

    appendAgentMessages(
      [
        {
          id: `u-${Date.now()}`,
          role: "user",
          content: text,
          timestampIso: new Date().toISOString(),
        },
      ],
      originAccountId
    );

    const recentHistory = activeAccount.agentMessages.slice(-6).map(m => ({
      role: m.role,
      content: m.content,
    }));

    try {
      const res = await chatMutation.mutateAsync({
        snapshot,
        message: text,
        recentHistory,
        aiSettings: workspace.aiSettings,
      });

      appendAgentMessages(
        [
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content: res.data.reply,
            timestampIso: new Date().toISOString(),
            provider: res.provider,
            groundedFacts: res.data.groundedFacts,
            actions: res.data.suggestedActions.map(sa => ({
              id: sa.id,
              type: sa.type,
              label: sa.label,
              summary: sa.summary,
              executed: false,
              payload: {
                title: sa.title,
                detail: sa.detail,
                phaseOrDay: sa.phaseOrDay,
                linkedSkill: sa.linkedSkill,
              },
            })),
          },
        ],
        originAccountId
      );
    } catch {
      toast.error("AI Career Agent request failed. Retry or enable Fallback Mode in Settings.");
    }
  };

  const handleGenerateWeeklyPlan = async () => {
    const originAccountId = activeAccount.id;
    try {
      const res = await planMutation.mutateAsync({
        snapshot,
        aiSettings: workspace.aiSettings,
      });
      setWeeklyPlan(
        {
          ...res.data,
          generatedAtIso: new Date().toISOString(),
          provider: res.provider,
        },
        originAccountId
      );
    } catch {
      toast.error("Could not generate Weekly Action Plan right now. Please retry.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <Bot className="h-4 w-4" />
            <span>BLOCK 8 · AUTONOMOUS AI CAREER CO-PILOT</span>
          </div>
          <h1 className="text-2xl font-bold mt-1">Autonomous AI Career Agent</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Remembers <strong>{activeAccount.name}</strong>'s full profile, executes real cross-module actions, and builds your personalized Weekly Action Plan.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Live Memory: {readiness.overall}% Ready
          </Badge>
          <Button
            size="sm"
            variant="ghost"
            onClick={clearAgentChat}
            className="gap-1.5 text-xs text-muted-foreground"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Reset Chat
          </Button>
        </div>
      </div>

      {/* Main Split: Conversational Agent (7 cols) + Weekly Action Plan (5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <Card className="xl:col-span-7 flex flex-col">
          <CardHeader className="pb-3 border-b">
            <CardTitle className="text-base">Career Companion Thread</CardTitle>
            <CardDescription className="text-xs">
              Ask questions or request tasks—click "Run Action" on any suggested action card to update your Roadmap, Study Plan, or Schedule live.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-4 space-y-4">
            <div className="max-h-[480px] overflow-y-auto space-y-4 pr-1">
              {activeAccount.agentMessages.map(msg => (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-1.5 ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[92%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted/45 border border-border text-foreground"
                    }`}
                  >
                    {msg.role === "assistant" ? (
                      <div className="prose prose-sm dark:prose-invert max-w-none [&>p]:my-1.5 [&>ol]:my-1.5 [&>ul]:my-1.5">
                        <Streamdown>{msg.content}</Streamdown>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    )}

                    {msg.role === "assistant" && msg.groundedFacts && msg.groundedFacts.length > 0 && (
                      <div className="mt-3 pt-2 border-t border-border/60 flex flex-wrap gap-1">
                        {msg.groundedFacts.map((fact, idx) => (
                          <Badge key={idx} variant="secondary" className="text-[10px] font-normal">
                            {fact}
                          </Badge>
                        ))}
                      </div>
                    )}

                    {msg.role === "assistant" && msg.actions && msg.actions.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-border/60 space-y-2">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-primary flex items-center gap-1">
                          <Sparkles className="h-3 w-3" />
                          One-Click Cross-Module Actions
                        </div>
                        {msg.actions.map(act => (
                          <div
                            key={act.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg bg-background p-2.5 border"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold">{act.label}</div>
                              <div className="text-[11px] text-muted-foreground">
                                {act.summary}
                              </div>
                            </div>
                            <Button
                              size="sm"
                              variant={act.executed ? "secondary" : "default"}
                              disabled={act.executed}
                              className="h-7 text-xs shrink-0 gap-1"
                              onClick={() => executeAgentAction(msg.id, act)}
                            >
                              {act.executed ? (
                                <>
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                  Applied
                                </>
                              ) : (
                                <>
                                  <Play className="h-3 w-3" />
                                  Run Action
                                </>
                              )}
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  {msg.role === "assistant" && msg.provider && (
                    <ProviderBadge provider={msg.provider} />
                  )}
                </div>
              ))}

              {chatMutation.isPending && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                  Synthesizing grounded guidance and executable actions...
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 pt-2 border-t">
              {AGENT_STARTERS.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={chatMutation.isPending}
                  onClick={() => handleSend(s)}
                  className="text-[11px] rounded-full border bg-muted/40 hover:bg-accent px-2.5 py-1 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>

            <form
              onSubmit={e => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-end gap-2"
            >
              <Textarea
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Ask your AI Career Agent anything or ask it to add milestones/study drills..."
                rows={2}
                className="resize-none text-sm"
              />
              <Button
                type="submit"
                disabled={!prompt.trim() || chatMutation.isPending}
                className="h-10 px-4 gap-1.5"
              >
                <Send className="h-4 w-4" />
                Send
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right 5-col Personalized Weekly Action Plan */}
        <Card className="xl:col-span-5">
          <CardHeader className="pb-3 border-b">
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle className="text-base">Personalized Weekly Action Plan</CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  {activeAccount.weeklyPlan.title}
                </CardDescription>
              </div>
              {activeAccount.weeklyPlan.provider && (
                <ProviderBadge provider={activeAccount.weeklyPlan.provider} />
              )}
            </div>
            <p className="text-xs text-muted-foreground pt-1.5 leading-relaxed">
              {activeAccount.weeklyPlan.objective}
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button
                size="sm"
                disabled={planMutation.isPending}
                onClick={handleGenerateWeeklyPlan}
                className="h-8 text-xs gap-1.5"
              >
                {planMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Generate Fresh 7-Day Plan
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={syncWeeklyPlanToSchedule}
                className="h-8 text-xs gap-1.5"
              >
                <CalendarCheck className="h-3.5 w-3.5" />
                Sync to Weekly Schedule
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-4 space-y-2.5">
            {activeAccount.weeklyPlan.days.map(d => (
              <div
                key={d.day}
                className="rounded-lg border bg-card p-3 flex items-start gap-3 text-xs"
              >
                <div className="w-12 shrink-0 text-center rounded-md bg-primary/10 text-primary py-1.5">
                  <div className="font-bold">{d.day}</div>
                  <div className="font-telemetry text-[10px] opacity-80">
                    {d.durationHours}h
                  </div>
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="font-semibold text-foreground">{d.focus}</div>
                  <ul className="space-y-0.5 text-muted-foreground">
                    {d.tasks.map((t, idx) => (
                      <li key={idx}>· {t}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
