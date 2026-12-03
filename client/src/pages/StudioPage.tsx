import React, { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CapstoneProject, ProjectStatus } from "@shared/careeros";
import { trpc } from "@/lib/trpc";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { ProviderBadge } from "@/components/CareerOSLogo";
import { triggerTextDownload } from "@/lib/storage";
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  FolderKanban,
  Layers,
  Loader2,
  Sparkles,
} from "lucide-react";

export default function StudioPage() {
  const {
    activeAccount,
    snapshot,
    skillGaps,
    workspace,
    updateProjectStatus,
    toggleProjectMilestone,
    updateProjectReadme,
    addCapstoneProject,
    toggleVaultItem,
    isSavedInVault,
  } = useCareerOS();

  const [statusFilter, setStatusFilter] = useState<"all" | ProjectStatus>("all");
  const [selectedId, setSelectedId] = useState<string>(
    activeAccount.projects[0]?.id ?? ""
  );
  const [focusSkill, setFocusSkill] = useState<string>(
    skillGaps[0]?.skillName ?? ""
  );
  const [themePrompt, setThemePrompt] = useState("");
  const [lastProvider, setLastProvider] = useState<{
    provider: string;
    latencyMs: number;
  } | null>(null);

  const genBlueprint = trpc.ai.generateProjectBlueprint.useMutation();

  const filtered = activeAccount.projects.filter(p =>
    statusFilter === "all" ? true : p.status === statusFilter
  );

  const selectedProject =
    activeAccount.projects.find(p => p.id === selectedId) ??
    filtered[0] ??
    activeAccount.projects[0];

  const [readmeDraft, setReadmeDraft] = useState<string>(
    selectedProject?.readmeTemplate ?? ""
  );
  const [repoDraft, setRepoDraft] = useState<string>(
    selectedProject?.repoUrl ?? ""
  );

  const selectProject = (proj: CapstoneProject) => {
    setSelectedId(proj.id);
    setReadmeDraft(proj.readmeTemplate);
    setRepoDraft(proj.repoUrl ?? "");
  };

  const handleGenerateBlueprint = async () => {
    const res = await genBlueprint.mutateAsync({
      snapshot,
      focusSkill: focusSkill || undefined,
      themePrompt: themePrompt.trim() || undefined,
      aiSettings: workspace.aiSettings,
    });

    const created: CapstoneProject = {
      ...res.data,
      status: "planned",
      milestones: res.data.milestones.map(m => ({ ...m, completed: false })),
    };
    addCapstoneProject(created);
    selectProject(created);
    setThemePrompt("");
    setLastProvider({ provider: res.provider, latencyMs: res.latencyMs });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <FolderKanban className="h-4 w-4" />
            <span>BLOCK 4 · PORTFOLIO PROOF &amp; CAPSTONE BLUEPRINTS</span>
          </div>
          <h1 className="text-2xl font-bold mt-1">Build &amp; Showcase Studio</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Ship real projects matched to your skill gaps. Marking a build <strong>Completed</strong> boosts your Readiness Score and unlocks verified Identity claims.
          </p>
        </div>
        {lastProvider && (
          <ProviderBadge
            provider={lastProvider.provider}
            latencyMs={lastProvider.latencyMs}
          />
        )}
      </div>

      {/* AI Custom Capstone Generator Strip */}
      <Card>
        <CardContent className="p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <Select value={focusSkill} onValueChange={setFocusSkill}>
            <SelectTrigger className="md:w-56 h-9 text-xs">
              <SelectValue placeholder="Target skill gap" />
            </SelectTrigger>
            <SelectContent>
              {skillGaps.map(g => (
                <SelectItem key={g.skillName} value={g.skillName}>
                  {g.skillName} (gap {g.gap}%)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            value={themePrompt}
            onChange={e => setThemePrompt(e.target.value)}
            placeholder="Optional project theme (e.g., campus transit tracker, climate sensor)..."
            className="h-9 text-xs flex-1"
          />
          <Button
            size="sm"
            disabled={genBlueprint.isPending}
            onClick={handleGenerateBlueprint}
            className="h-9 gap-1.5 shrink-0"
          >
            {genBlueprint.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            Generate Custom Blueprint
          </Button>
        </CardContent>
      </Card>

      {/* Main Split: Project List (4 cols) + Active Blueprint Workbench (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(["all", "planned", "in_progress", "completed"] as const).map(st => (
              <Button
                key={st}
                size="sm"
                variant={statusFilter === st ? "default" : "outline"}
                className="h-7 text-xs capitalize"
                onClick={() => setStatusFilter(st)}
              >
                {st.replace("_", " ")}
              </Button>
            ))}
          </div>

          <div className="space-y-2.5">
            {filtered.map(proj => {
              const isSelected = selectedProject?.id === proj.id;
              const done = proj.milestones.filter(m => m.completed).length;
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => selectProject(proj)}
                  className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                    isSelected
                      ? "border-primary bg-primary/6 ring-1 ring-primary/25"
                      : "border-border bg-card hover:border-primary/35"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant={
                        proj.status === "completed"
                          ? "default"
                          : proj.status === "in_progress"
                            ? "secondary"
                            : "outline"
                      }
                      className={`text-[10px] capitalize ${
                        proj.status === "completed" ? "bg-emerald-600 hover:bg-emerald-600" : ""
                      }`}
                    >
                      {proj.status.replace("_", " ")}
                    </Badge>
                    <span className="font-telemetry text-[11px] text-muted-foreground">
                      {done}/{proj.milestones.length} steps
                    </span>
                  </div>
                  <div className="font-semibold text-sm mt-2 text-foreground">
                    {proj.title}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                    {proj.tagline}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {proj.techStack.slice(0, 3).map(t => (
                      <Badge key={t} variant="outline" className="text-[10px] py-0">
                        {t}
                      </Badge>
                    ))}
                  </div>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
                No projects with status "{statusFilter.replace("_", " ")}".
              </div>
            )}
          </div>
        </div>

        {/* Right 8-col Blueprint Detail + README Showcase */}
        {selectedProject && (
          <div className="lg:col-span-8 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="text-[11px]">
                        {selectedProject.difficulty}
                      </Badge>
                      {selectedProject.targetSkills.map(ts => (
                        <Badge key={ts} variant="secondary" className="text-[11px]">
                          {ts}
                        </Badge>
                      ))}
                    </div>
                    <CardTitle className="text-xl pt-1">
                      {selectedProject.title}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {selectedProject.tagline}
                    </CardDescription>
                  </div>

                  <div className="flex items-center gap-2">
                    <Select
                      value={selectedProject.status}
                      onValueChange={v =>
                        updateProjectStatus(selectedProject.id, v as ProjectStatus)
                      }
                    >
                      <SelectTrigger className="w-36 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="planned">Planned</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() =>
                        toggleVaultItem({
                          kind: "project",
                          refId: selectedProject.id,
                          title: selectedProject.title,
                          subtitle: `${selectedProject.difficulty} · ${selectedProject.status.replace("_", " ")}`,
                          tags: selectedProject.techStack.slice(0, 3),
                          note: selectedProject.tagline,
                        })
                      }
                      aria-label="Bookmark project"
                    >
                      {isSavedInVault("project", selectedProject.id) ? (
                        <BookmarkCheck className="h-4 w-4 text-primary" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-lg border bg-muted/35 p-3.5 space-y-1.5">
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 text-primary" />
                      Architecture &amp; Stack Spec
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {selectedProject.architectureNotes}
                    </p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {selectedProject.techStack.map(t => (
                        <Badge key={t} variant="secondary" className="text-[10px]">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-lg border bg-muted/35 p-3.5 space-y-1.5">
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      Verified Deliverables
                    </div>
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      {selectedProject.deliverables.map((d, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-primary font-bold">·</span>
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Step-by-Step Build Milestones */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Step-by-Step Build Milestones
                  </div>
                  <div className="space-y-2">
                    {selectedProject.milestones.map((m, idx) => (
                      <div
                        key={m.id}
                        className="flex items-center gap-3 rounded-lg border px-3 py-2.5 text-xs"
                      >
                        <Checkbox
                          checked={m.completed}
                          onCheckedChange={() =>
                            toggleProjectMilestone(selectedProject.id, m.id)
                          }
                        />
                        <span className="font-telemetry text-muted-foreground">
                          0{idx + 1}
                        </span>
                        <span
                          className={
                            m.completed
                              ? "line-through text-muted-foreground"
                              : "font-medium text-foreground"
                          }
                        >
                          {m.title}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* GitHub README & Portfolio Showcase Template */}
                <div className="space-y-2.5 pt-3 border-t">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <FileCode2 className="h-4 w-4 text-primary" />
                      GitHub README &amp; Portfolio Showcase Template
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs gap-1"
                        onClick={() => {
                          navigator.clipboard?.writeText(readmeDraft);
                          toast.success("Copied README Markdown to clipboard.");
                        }}
                      >
                        <Copy className="h-3 w-3" />
                        Copy
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs gap-1"
                        onClick={() =>
                          triggerTextDownload(
                            `${selectedProject.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-README.md`,
                            readmeDraft
                          )
                        }
                      >
                        <Download className="h-3 w-3" />
                        README.md
                      </Button>
                      <Button
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() =>
                          updateProjectReadme(selectedProject.id, readmeDraft, repoDraft)
                        }
                      >
                        Save Template
                      </Button>
                    </div>
                  </div>
                  <Input
                    value={repoDraft}
                    onChange={e => setRepoDraft(e.target.value)}
                    placeholder="Optional GitHub repository or live demo URL..."
                    className="h-8 text-xs font-telemetry"
                  />
                  <Textarea
                    value={readmeDraft}
                    onChange={e => setReadmeDraft(e.target.value)}
                    rows={8}
                    className="font-telemetry text-xs leading-relaxed"
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
