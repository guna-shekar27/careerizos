import React, { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EDUCATION_STAGE_LABELS, type VaultItem } from "@shared/careeros";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { triggerJsonDownload, triggerTextDownload } from "@/lib/storage";
import {
  Bookmark,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Printer,
  Search,
  Trash2,
} from "lucide-react";

const KIND_ROUTE: Record<VaultItem["kind"], string> = {
  career: "/discover",
  learning: "/learn",
  project: "/studio",
  opportunity: "/opportunities",
};

export default function VaultPage() {
  const [, setLocation] = useLocation();
  const { activeAccount, readiness, updateVaultNote, removeVaultItem } = useCareerOS();

  const [kindFilter, setKindFilter] = useState<"all" | VaultItem["kind"]>("all");
  const [query, setQuery] = useState("");
  const [exportDoc, setExportDoc] = useState<"resume" | "roadmap" | "weekly">("resume");

  const filteredVault = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeAccount.vault
      .filter(v => (kindFilter === "all" ? true : v.kind === kindFilter))
      .filter(
        v =>
          !q ||
          v.title.toLowerCase().includes(q) ||
          v.subtitle.toLowerCase().includes(q) ||
          v.note.toLowerCase().includes(q)
      );
  }, [activeAccount.vault, kindFilter, query]);

  const markdownBundle = useMemo(() => {
    if (exportDoc === "resume") {
      const completed = activeAccount.projects.filter(p => p.status === "completed");
      return [
        `# ${activeAccount.name} — Professional Identity & Resume Summary`,
        `> ${EDUCATION_STAGE_LABELS[activeAccount.stage]} · ${activeAccount.institution} · Target: ${activeAccount.activeCareerGoal.title}`,
        "",
        "## Resume Summary",
        activeAccount.identity.resumeSummary,
        "",
        "## LinkedIn Headline",
        activeAccount.identity.linkedinHeadline,
        "",
        "## LinkedIn About",
        activeAccount.identity.linkedinAbout,
        "",
        "## 30-Second Portfolio Pitch",
        activeAccount.identity.portfolioPitch,
        "",
        "## Verified Skills",
        ...activeAccount.skills.map(s => `- **${s.name}**: ${s.level}%${s.verifiedBy ? ` (${s.verifiedBy})` : ""}`),
        "",
        "## Completed Projects",
        ...(completed.length > 0
          ? completed.map(p => `- **${p.title}** (${p.techStack.join(", ")}): ${p.tagline}`)
          : ["- In progress (no unverified projects claimed)"]),
      ].join("\n");
    }

    if (exportDoc === "roadmap") {
      return [
        `# ${activeAccount.name} — Dynamic Career Roadmap`,
        `> Active Goal: ${activeAccount.activeCareerGoal.title} (${activeAccount.activeCareerGoal.streamOrTrack}) · Completion: ${readiness.roadmapPct}%`,
        "",
        ...activeAccount.roadmap.map(
          m =>
            `- [${m.completed ? "x" : " "}] **[${m.phase.replace("_", " ").toUpperCase()}] ${m.title}** (${m.timeline})\n  - ${m.description}${m.deliverable ? `\n  - Deliverable: ${m.deliverable}` : ""}`
        ),
      ].join("\n");
    }

    return [
      `# ${activeAccount.weeklyPlan.title}`,
      `> ${activeAccount.name} · Objective: ${activeAccount.weeklyPlan.objective}`,
      "",
      ...activeAccount.weeklyPlan.days.map(
        d => `## ${d.day} — ${d.focus} (${d.durationHours}h)\n${d.tasks.map(t => `- ${t}`).join("\n")}`
      ),
    ].join("\n");
  }, [activeAccount, exportDoc, readiness.roadmapPct]);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <Bookmark className="h-4 w-4" />
            <span>MODULE 13 · BOOKMARKS LIBRARY &amp; CLEAN EXPORT CENTER</span>
          </div>
          <h1 className="text-2xl font-bold mt-1">Saved Vault &amp; Export Center</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Access all bookmarked careers, study drills, project blueprints, and opportunities—or print/download clean CareerOS deliverables.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            triggerJsonDownload(
              `careeros-${activeAccount.handle.replace("@", "")}-backup.json`,
              activeAccount
            )
          }
          className="gap-1.5 self-start sm:self-auto"
        >
          <Download className="h-3.5 w-3.5" />
          Export Account JSON
        </Button>
      </div>

      <Tabs defaultValue="vault" className="space-y-5">
        <TabsList className="no-print">
          <TabsTrigger value="vault">
            Saved Vault ({activeAccount.vault.length})
          </TabsTrigger>
          <TabsTrigger value="export">
            Export &amp; Print Center
          </TabsTrigger>
        </TabsList>

        <TabsContent value="vault" className="space-y-4 no-print">
          <Card>
            <CardContent className="p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-2.5" />
                <Input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Filter saved careers, projects, study topics, opportunities..."
                  className="pl-9 h-9 text-xs"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(["all", "career", "learning", "project", "opportunity"] as const).map(k => (
                  <Button
                    key={k}
                    size="sm"
                    variant={kindFilter === k ? "default" : "outline"}
                    className="h-8 text-xs capitalize"
                    onClick={() => setKindFilter(k)}
                  >
                    {k}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredVault.map(item => (
              <Card key={item.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <Badge variant="secondary" className="text-[10px] capitalize">
                        {item.kind}
                      </Badge>
                      <CardTitle className="text-sm">{item.title}</CardTitle>
                      <CardDescription className="text-xs">{item.subtitle}</CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                      onClick={() => removeVaultItem(item.id)}
                      aria-label="Remove bookmark"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  {item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {item.tags.map(t => (
                        <Badge key={t} variant="outline" className="text-[10px] py-0">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  )}
                  <Input
                    value={item.note}
                    onChange={e => updateVaultNote(item.id, e.target.value)}
                    placeholder="Add personal note..."
                    className="h-8 text-xs"
                  />
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      variant="link"
                      className="h-6 px-0 text-xs gap-1"
                      onClick={() => setLocation(KIND_ROUTE[item.kind])}
                    >
                      Open in Module
                      <ExternalLink className="h-3 w-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}

            {filteredVault.length === 0 && (
              <Card className="md:col-span-2">
                <CardContent className="py-10 text-center text-xs text-muted-foreground">
                  No bookmarked items here yet. Use the bookmark buttons in Discover, Learn, Build Studio, or Opportunities Radar!
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="export" className="space-y-4">
          {/* Document Selector + Actions */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "resume", label: "Resume & Identity Pack" },
                  { id: "roadmap", label: "Career Roadmap" },
                  { id: "weekly", label: "Weekly Action Plan" },
                ] as const
              ).map(doc => (
                <Button
                  key={doc.id}
                  size="sm"
                  variant={exportDoc === doc.id ? "default" : "outline"}
                  onClick={() => setExportDoc(doc.id)}
                  className="gap-1.5 text-xs"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {doc.label}
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 text-xs"
                onClick={() => {
                  navigator.clipboard?.writeText(markdownBundle);
                  toast.success("Copied formatted Markdown to clipboard.");
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Markdown
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 text-xs"
                onClick={() =>
                  triggerTextDownload(
                    `careeros-${exportDoc}-${activeAccount.handle.replace("@", "")}.md`,
                    markdownBundle
                  )
                }
              >
                <Download className="h-3.5 w-3.5" />
                Download .md
              </Button>
              <Button
                size="sm"
                className="gap-1.5 text-xs"
                onClick={() => window.print()}
              >
                <Printer className="h-3.5 w-3.5" />
                Print / Save PDF
              </Button>
            </div>
          </div>

          {/* Clean Printable Sheet */}
          <Card className="print-sheet max-w-4xl">
            <CardContent className="p-6 sm:p-8 space-y-5">
              <div className="border-b pb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-widest text-primary">
                    CareerOS Evidence-Grounded Export
                  </div>
                  <h2 className="text-2xl font-bold mt-1">{activeAccount.name}</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {EDUCATION_STAGE_LABELS[activeAccount.stage]} · {activeAccount.institution} · {activeAccount.email}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs font-semibold text-foreground">
                    {activeAccount.activeCareerGoal.title}
                  </div>
                  <div className="font-telemetry text-xs text-primary font-bold">
                    Live Readiness: {readiness.overall}%
                  </div>
                </div>
              </div>

              {exportDoc === "resume" && (
                <div className="space-y-4 text-sm">
                  <section>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                      Resume Summary
                    </h3>
                    <p className="leading-relaxed">{activeAccount.identity.resumeSummary}</p>
                  </section>
                  <section>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                      LinkedIn Headline &amp; About
                    </h3>
                    <p className="font-semibold">{activeAccount.identity.linkedinHeadline}</p>
                    <p className="mt-1.5 whitespace-pre-wrap text-muted-foreground leading-relaxed">
                      {activeAccount.identity.linkedinAbout}
                    </p>
                  </section>
                  <section>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                      Verified Skills
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {activeAccount.skills.map(s => (
                        <Badge key={s.name} variant="outline" className="font-telemetry text-xs">
                          {s.name} ({s.level}%)
                        </Badge>
                      ))}
                    </div>
                  </section>
                  <section>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                      Completed Projects (Verified)
                    </h3>
                    {activeAccount.projects.filter(p => p.status === "completed").length === 0 ? (
                      <p className="text-xs text-muted-foreground italic">
                        No completed projects claimed yet.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {activeAccount.projects
                          .filter(p => p.status === "completed")
                          .map(p => (
                            <li key={p.id} className="text-xs">
                              <strong>{p.title}</strong> ({p.techStack.join(", ")}) — {p.tagline}
                            </li>
                          ))}
                      </ul>
                    )}
                  </section>
                </div>
              )}

              {exportDoc === "roadmap" && (
                <div className="space-y-3">
                  {activeAccount.roadmap.map(m => (
                    <div key={m.id} className="border-b pb-2.5 last:border-0 text-xs space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">
                          [{m.completed ? "DONE" : "OPEN"}] {m.title}
                        </span>
                        <span className="font-telemetry text-muted-foreground">
                          {m.phase.replace("_", " ")} · {m.timeline}
                        </span>
                      </div>
                      <p className="text-muted-foreground">{m.description}</p>
                    </div>
                  ))}
                </div>
              )}

              {exportDoc === "weekly" && (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">
                    <strong>{activeAccount.weeklyPlan.title}:</strong> {activeAccount.weeklyPlan.objective}
                  </p>
                  {activeAccount.weeklyPlan.days.map(d => (
                    <div key={d.day} className="border-b pb-2.5 last:border-0 text-xs">
                      <div className="font-semibold">
                        {d.day} — {d.focus} ({d.durationHours}h)
                      </div>
                      <ul className="mt-1 text-muted-foreground space-y-0.5">
                        {d.tasks.map((t, i) => (
                          <li key={i}>· {t}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
