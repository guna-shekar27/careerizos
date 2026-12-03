import React, { useState } from "react";
import { useLocation } from "wouter";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Streamdown } from "streamdown";
import { trpc } from "@/lib/trpc";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { ProviderBadge } from "@/components/CareerOSLogo";
import {
  Bot,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const QUICK_PROMPTS = [
  "What should I focus on this week to boost my Readiness Score?",
  "Add a study drill and milestone for my largest skill gap",
  "How ready am I for my target internships right now?",
];

export function AICopilotDrawer() {
  const {
    copilotOpen,
    setCopilotOpen,
    activeAccount,
    snapshot,
    readiness,
    workspace,
    appendAgentMessages,
    executeAgentAction,
  } = useCareerOS();
  const [, setLocation] = useLocation();
  const [input, setInput] = useState("");

  const chatMutation = trpc.ai.agentChat.useMutation();

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || chatMutation.isPending) return;
    setInput("");

    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user" as const,
      content,
      timestampIso: new Date().toISOString(),
    };
    appendAgentMessages([userMsg]);

    const recentHistory = activeAccount.agentMessages.slice(-6).map(m => ({
      role: m.role,
      content: m.content,
    }));

    try {
      const res = await chatMutation.mutateAsync({
        snapshot,
        message: content,
        recentHistory,
        aiSettings: workspace.aiSettings,
      });

      appendAgentMessages([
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
      ]);
    } catch {
      appendAgentMessages([
        {
          id: `a-err-${Date.now()}`,
          role: "assistant",
          content: `I ran into a temporary network error, so here's your grounded summary: **${activeAccount.name}** is at **${readiness.overall}%** readiness for **${activeAccount.activeCareerGoal.title}**. Open the full AI Agent workspace or retry your question.`,
          timestampIso: new Date().toISOString(),
          provider: "deterministic_fallback",
        },
      ]);
    }
  };

  return (
    <Sheet open={copilotOpen} onOpenChange={setCopilotOpen}>
      <SheetContent side="right" className="w-full sm:max-w-lg flex flex-col p-0 gap-0">
        <SheetHeader className="px-5 py-4 border-b bg-muted/30">
          <div className="flex items-center justify-between gap-2 pr-6">
            <SheetTitle className="flex items-center gap-2 text-base">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Bot className="h-4 w-4" />
              </div>
              AI Career Co-Pilot
            </SheetTitle>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs gap-1"
              onClick={() => {
                setCopilotOpen(false);
                setLocation("/agent");
              }}
            >
              Full Workspace
              <ExternalLink className="h-3 w-3" />
            </Button>
          </div>
          <SheetDescription className="flex flex-wrap items-center gap-1.5 text-xs pt-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span>
              Synced to <strong>{activeAccount.name}</strong> · {activeAccount.activeCareerGoal.title} ({readiness.overall}%)
            </span>
          </SheetDescription>
        </SheetHeader>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {activeAccount.agentMessages.map(msg => (
            <div
              key={msg.id}
              className={`flex flex-col gap-2 ${
                msg.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-card border border-border text-card-foreground shadow-2xs"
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
                  <div className="mt-2.5 pt-2 border-t border-border/60 flex flex-wrap gap-1">
                    {msg.groundedFacts.slice(0, 3).map((fact, idx) => (
                      <Badge
                        key={idx}
                        variant="secondary"
                        className="text-[10px] font-normal py-0"
                      >
                        {fact}
                      </Badge>
                    ))}
                  </div>
                )}

                {msg.role === "assistant" && msg.actions && msg.actions.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-border/60 space-y-1.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                      <Sparkles className="h-3 w-3 text-primary" />
                      Executable Cross-Module Actions
                    </div>
                    {msg.actions.map(act => (
                      <div
                        key={act.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-2.5 py-1.5 border border-border/60"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-foreground truncate">
                            {act.label}
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate">
                            {act.summary}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant={act.executed ? "secondary" : "default"}
                          disabled={act.executed}
                          className="h-7 px-2.5 text-xs shrink-0 gap-1"
                          onClick={() => executeAgentAction(msg.id, act)}
                        >
                          {act.executed ? (
                            <>
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                              Done
                            </>
                          ) : (
                            <>
                              <Play className="h-3 w-3" />
                              Run
                            </>
                          )}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {msg.role === "assistant" && msg.provider && (
                <div className="px-1">
                  <ProviderBadge provider={msg.provider} />
                </div>
              )}
            </div>
          ))}

          {chatMutation.isPending && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground px-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              Reasoning against {activeAccount.name}'s verified profile...
            </div>
          )}
        </div>

        {/* Quick prompts + input */}
        <div className="border-t bg-background p-3.5 space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((qp, i) => (
              <button
                key={i}
                type="button"
                disabled={chatMutation.isPending}
                onClick={() => sendMessage(qp)}
                className="text-[11px] rounded-full border border-border bg-muted/50 hover:bg-accent px-2.5 py-1 text-muted-foreground hover:text-foreground transition-colors truncate max-w-full"
              >
                {qp}
              </button>
            ))}
          </div>
          <form
            onSubmit={e => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-end gap-2"
          >
            <Textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Ask your AI Career Co-Pilot or request a roadmap/study action..."
              className="min-h-[44px] max-h-[110px] resize-none text-sm"
              rows={2}
            />
            <Button
              type="submit"
              size="icon"
              disabled={!input.trim() || chatMutation.isPending}
              className="h-10 w-10 shrink-0"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
