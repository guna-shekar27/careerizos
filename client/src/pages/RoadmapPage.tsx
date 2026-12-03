import React, { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { RoadmapMilestone, RoadmapPhase } from "@shared/careeros";
import { trpc } from "@/lib/trpc";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { ProviderBadge } from "@/components/CareerOSLogo";
import {
  CheckCircle2,
  Clock,
  Loader2,
  Map,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";

const PHASES: Array<{ key: RoadmapPhase; label: string; horizon: string; accent: string }> = [
  { key: "short_term", label: "Short-Term Execution", horizon: "0–3 Months", accent: "border-l-primary" },
  { key: "mid_term", label: "Mid-Term Portfolio & Proof", horizon: "3–9 Months", accent: "border-l-emerald-600" },
  { key: "long_term", label: "Long-Term Placement & Launch", horizon: "9–18+ Months", accent: "border-l-amber-600" },
];

export default function RoadmapPage() {
  const {
    activeAccount,
    snapshot,
    readiness,
    workspace,
    toggleMilestone,
    addMilestone,
    updateMilestone,
    deleteMilestone,
    replaceRoadmap,
  } = useCareerOS();

  const [focusNotes, setFocusNotes] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newTimeline, setNewTimeline] = useState("Next 2 Weeks");
  const [newPhase, setNewPhase] = useState<RoadmapPhase>("short_term");
  const [newPriority, setNewPriority] = useState<"high" | "medium" | "low">("high");
  const [newDeliverable, setNewDeliverable] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editTimeline, setEditTimeline] = useState("");
  const [editDeliverable, setEditDeliverable] = useState("");
  const [aiMeta, setAiMeta] = useState<{
    rationale: string;
    provider: string;
    latencyMs: number;
  } | null>(null);

  const genMutation = trpc.ai.generateRoadmap.useMutation();

  const handleRegenerate = async () => {
    const originAccountId = activeAccount.id;
    try {
      const res = await genMutation.mutateAsync({
        snapshot,
        focusNotes: focusNotes.trim() || undefined,
        aiSettings: workspace.aiSettings,
      });
      const nextMilestones: RoadmapMilestone[] = res.data.milestones.map(m => ({
        ...m,
        completed: false,
      }));
      replaceRoadmap(nextMilestones, originAccountId);
      setAiMeta({
        rationale: res.data.rationale,
        provider: res.provider,
        latencyMs: res.latencyMs,
      });
    } catch {
      toast.error("Could not regenerate roadmap right now. Please retry.");
    }
  };

  const startEdit = (ms: RoadmapMilestone) => {
    setEditingId(ms.id);
    setEditTitle(ms.title);
    setEditDesc(ms.description);
    setEditTimeline(ms.timeline);
    setEditDeliverable(ms.deliverable ?? "");
  };

  const saveEdit = (msId: string) => {
    if (!editTitle.trim()) return;
    updateMilestone(msId, {
      title: editTitle.trim(),
      description: editDesc.trim(),
      timeline: editTimeline.trim() || "TBD",
      deliverable: editDeliverable.trim() || undefined,
    });
    setEditingId(null);
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addMilestone({
      phase: newPhase,
      title: newTitle.trim(),
      description: newDesc.trim() || "Custom milestone tracked in Dynamic Roadmap.",
      timeline: newTimeline.trim() || "Next 2 Weeks",
      priority: newPriority,
      deliverable: newDeliverable.trim() || undefined,
    });
    setNewTitle("");
    setNewDesc("");
    setNewDeliverable("");
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <Map className="h-4 w-4" />
            <span>BLOCK 2 · PHASED EXECUTION PLAN</span>
          </div>
          <h1 className="text-2xl font-bold mt-1">Dynamic Career Roadmap</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Tailored for <strong>{activeAccount.activeCareerGoal.title}</strong> ({activeAccount.activeCareerGoal.streamOrTrack}). Checking milestones recalculates your Readiness Score automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowAddForm(v => !v)}
            className="gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Milestone
          </Button>
          <Button
            size="sm"
            disabled={genMutation.isPending}
            onClick={handleRegenerate}
            className="gap-1.5"
          >
            {genMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            AI Tailor Roadmap
          </Button>
        </div>
      </div>

      {/* Overall Completion + AI Focus Bar */}
      <Card>
        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-medium text-muted-foreground">
                Overall Roadmap Completion
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="font-telemetry text-3xl font-bold text-foreground">
                  {readiness.roadmapPct}%
                </span>
                <span className="text-xs text-muted-foreground">
                  {readiness.completedMilestones} of {readiness.totalMilestones} milestones completed
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-96">
              <Input
                value={focusNotes}
                onChange={e => setFocusNotes(e.target.value)}
                placeholder="Optional AI focus (e.g., GSoC prep, boards balance)..."
                className="h-8 text-xs"
              />
            </div>
          </div>
          <Progress value={readiness.roadmapPct} className="h-2" />
          {aiMeta && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
              <span>{aiMeta.rationale}</span>
              <ProviderBadge provider={aiMeta.provider} latencyMs={aiMeta.latencyMs} />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Milestone Form */}
      {showAddForm && (
        <Card className="border-primary/35">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Add Custom Roadmap Milestone</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddMilestone} className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label>Milestone Title *</Label>
                <Input
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder="e.g., Deploy TypeScript API with rate limiting"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Target Timeline</Label>
                <Input
                  value={newTimeline}
                  onChange={e => setNewTimeline(e.target.value)}
                  placeholder="e.g., Weeks 3–5"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Phase</Label>
                <Select value={newPhase} onValueChange={v => setNewPhase(v as RoadmapPhase)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PHASES.map(p => (
                      <SelectItem key={p.key} value={p.key}>
                        {p.label} ({p.horizon})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select
                  value={newPriority}
                  onValueChange={v => setNewPriority(v as "high" | "medium" | "low")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="high">High Priority</SelectItem>
                    <SelectItem value="medium">Medium Priority</SelectItem>
                    <SelectItem value="low">Low Priority</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label>Description &amp; Measurable Deliverable</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    value={newDesc}
                    onChange={e => setNewDesc(e.target.value)}
                    placeholder="What will you build or master?"
                  />
                  <Input
                    value={newDeliverable}
                    onChange={e => setNewDeliverable(e.target.value)}
                    placeholder="Deliverable (e.g., GitHub PR, quiz >= 80%)"
                  />
                </div>
              </div>
              <div className="md:col-span-2 flex justify-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAddForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  Save Milestone
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Phased Swimlanes */}
      <div className="space-y-5">
        {PHASES.map(phase => {
          const items = activeAccount.roadmap.filter(m => m.phase === phase.key);
          const done = items.filter(m => m.completed).length;
          const pct = items.length > 0 ? Math.round((done / items.length) * 100) : 0;

          return (
            <Card key={phase.key} className={`border-l-4 ${phase.accent}`}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">{phase.label}</CardTitle>
                    <CardDescription className="text-xs">
                      Horizon: {phase.horizon} · {done}/{items.length} milestones complete
                    </CardDescription>
                  </div>
                  <Badge variant="secondary" className="font-telemetry text-xs">
                    {pct}% done
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {items.length === 0 ? (
                  <div className="py-4 text-center text-xs text-muted-foreground border border-dashed rounded-lg">
                    No milestones in this phase yet. Add one above or run AI Tailor Roadmap.
                  </div>
                ) : (
                  items.map(ms => (
                    <div
                      key={ms.id}
                      className={`flex items-start justify-between gap-3 rounded-lg border p-3.5 transition-colors ${
                        ms.completed
                          ? "bg-emerald-500/5 border-emerald-500/25"
                          : "bg-card border-border hover:border-primary/35"
                      }`}
                    >
                      {editingId === ms.id ? (
                        <div className="flex-1 space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <Input
                              value={editTitle}
                              onChange={e => setEditTitle(e.target.value)}
                              placeholder="Milestone title"
                              className="h-8 text-xs"
                            />
                            <Input
                              value={editTimeline}
                              onChange={e => setEditTimeline(e.target.value)}
                              placeholder="Target timeline"
                              className="h-8 text-xs"
                            />
                          </div>
                          <Input
                            value={editDesc}
                            onChange={e => setEditDesc(e.target.value)}
                            placeholder="Description"
                            className="h-8 text-xs"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <Input
                              value={editDeliverable}
                              onChange={e => setEditDeliverable(e.target.value)}
                              placeholder="Deliverable"
                              className="h-8 text-xs flex-1"
                            />
                            <Button size="sm" className="h-8 text-xs gap-1" onClick={() => saveEdit(ms.id)}>
                              <Save className="h-3 w-3" />
                              Save
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 text-xs gap-1"
                              onClick={() => setEditingId(null)}
                            >
                              <X className="h-3 w-3" />
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <>
                      <div className="flex items-start gap-3 min-w-0">
                        <Checkbox
                          checked={ms.completed}
                          onCheckedChange={() => toggleMilestone(ms.id)}
                          className="mt-0.5"
                          aria-label={`Toggle milestone ${ms.title}`}
                        />
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-sm font-semibold ${
                                ms.completed ? "line-through text-muted-foreground" : "text-foreground"
                              }`}
                            >
                              {ms.title}
                            </span>
                            <Badge
                              variant={ms.priority === "high" ? "default" : "secondary"}
                              className="text-[10px] capitalize py-0"
                            >
                              {ms.priority}
                            </Badge>
                            {ms.linkedSkill && (
                              <Badge variant="outline" className="text-[10px] py-0">
                                {ms.linkedSkill}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {ms.description}
                          </p>
                          <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1 font-telemetry">
                              <Clock className="h-3 w-3" />
                              {ms.timeline}
                            </span>
                            {ms.deliverable && (
                              <span className="inline-flex items-center gap-1 text-foreground/80">
                                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                Deliverable: {ms.deliverable}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-foreground"
                          onClick={() => startEdit(ms)}
                          aria-label="Edit milestone"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() => deleteMilestone(ms.id)}
                          aria-label="Delete milestone"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
