import React, { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  computeRoleMatch,
  daysUntil,
  type ApplicationStage,
  type RoleOpportunity,
} from "@shared/careeros";
import { useCareerOS } from "@/contexts/CareerOSContext";
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  MapPin,
  Plus,
  Sparkles,
} from "lucide-react";

const PIPELINE_STAGES: Array<{ key: ApplicationStage; label: string; color: string }> = [
  { key: "saved", label: "Saved", color: "bg-slate-500/12 text-slate-700 dark:text-slate-300" },
  { key: "applied", label: "Applied", color: "bg-primary/12 text-primary" },
  { key: "interviewing", label: "Interviewing", color: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
  { key: "offer", label: "Offer", color: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
];

export default function InternshipsPage() {
  const [, setLocation] = useLocation();
  const { activeAccount, readiness, updateRolePipeline, addCustomRole } = useCareerOS();

  const [tab, setTab] = useState("matcher");
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCompany, setNewCompany] = useState("");
  const [newType, setNewType] = useState<RoleOpportunity["type"]>("Internship");
  const [newLocation, setNewLocation] = useState("Remote");
  const [newComp, setNewComp] = useState("₹40,000 / mo");
  const [newSkillsRaw, setNewSkillsRaw] = useState("TypeScript & React, Node.js & REST/tRPC APIs");
  const [noteEdits, setNoteEdits] = useState<Record<string, string>>({});

  const enrichedRoles = useMemo(() => {
    return activeAccount.roles
      .map(role => ({
        role,
        match: computeRoleMatch(activeAccount, role),
      }))
      .sort((a, b) => b.match.matchPct - a.match.matchPct);
  }, [activeAccount]);

  const handleAddRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newCompany.trim()) return;
    addCustomRole({
      title: newTitle.trim(),
      company: newCompany.trim(),
      type: newType,
      location: newLocation.trim() || "Remote",
      stipendOrComp: newComp.trim() || "Competitive",
      deadlineIso: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
      requiredSkills: newSkillsRaw
        .split(",")
        .map(s => s.trim())
        .filter(Boolean),
      minReadiness: 60,
      stages: [activeAccount.stage],
      pipelineStage: "saved",
      notes: "",
    });
    setNewTitle("");
    setNewCompany("");
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <Briefcase className="h-4 w-4" />
            <span>BLOCK 7 · READINESS MATCHING &amp; APPLICATION PIPELINE</span>
          </div>
          <h1 className="text-2xl font-bold mt-1">Internships &amp; Jobs Matcher</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Live match scoring against your <strong>{readiness.overall}%</strong> Readiness Score and verified skills, with full pipeline tracking.
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">
            Note: Pre-loaded roles are illustrative benchmark listings; add live target companies directly via "Add Role to Tracker".
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={() => setShowAdd(v => !v)}
          className="gap-1.5 self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Role to Tracker
        </Button>
      </div>

      {/* Add Custom Role Form */}
      {showAdd && (
        <Card className="border-primary/35">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Add Custom Internship / Job</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddRole} className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div className="space-y-1.5">
                <Label>Role Title *</Label>
                <Input
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder="e.g., SWE Intern"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Company *</Label>
                <Input
                  value={newCompany}
                  onChange={e => setNewCompany(e.target.value)}
                  placeholder="e.g., Stripe / Razorpay"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select
                  value={newType}
                  onValueChange={v => setNewType(v as RoleOpportunity["type"])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Internship">Internship</SelectItem>
                    <SelectItem value="Apprenticeship">Apprenticeship</SelectItem>
                    <SelectItem value="Entry-Level">Entry-Level</SelectItem>
                    <SelectItem value="Research Fellowship">Research Fellowship</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Location</Label>
                <Input value={newLocation} onChange={e => setNewLocation(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Stipend / Compensation</Label>
                <Input value={newComp} onChange={e => setNewComp(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Required Skills (comma-separated)</Label>
                <Input value={newSkillsRaw} onChange={e => setNewSkillsRaw(e.target.value)} />
              </div>
              <div className="md:col-span-3 flex justify-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAdd(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  Add to Saved Pipeline
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Pipeline Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {PIPELINE_STAGES.map(st => {
          const count = activeAccount.roles.filter(r => r.pipelineStage === st.key).length;
          return (
            <Card key={st.key} className="cursor-pointer hover:border-primary/40" onClick={() => setTab("pipeline")}>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground">{st.label}</div>
                  <div className="font-telemetry text-2xl font-bold mt-0.5">{count}</div>
                </div>
                <Badge className={`${st.color} border-0`}>{st.label}</Badge>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="matcher">Matched Roles ({enrichedRoles.length})</TabsTrigger>
          <TabsTrigger value="pipeline">
            Application Pipeline (
            {activeAccount.roles.filter(r => r.pipelineStage !== "untracked").length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="matcher" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {enrichedRoles.map(({ role, match }) => {
              const days = daysUntil(role.deadlineIso);
              return (
                <Card key={role.id} className="flex flex-col justify-between">
                  <CardHeader className="pb-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary" className="text-[10px]">
                          {role.type}
                        </Badge>
                        <Badge
                          variant={match.readinessMet ? "default" : "outline"}
                          className={`font-telemetry text-[10px] ${
                            match.readinessMet ? "bg-emerald-600 hover:bg-emerald-600" : ""
                          }`}
                        >
                          {match.matchPct}% Match
                        </Badge>
                      </div>
                      <span className="font-telemetry text-xs font-semibold text-foreground">
                        {role.stipendOrComp}
                      </span>
                    </div>
                    <CardTitle className="text-base pt-1">{role.title}</CardTitle>
                    <CardDescription className="text-xs flex flex-wrap items-center gap-2">
                      <span className="font-medium text-foreground">{role.company}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {role.location}
                      </span>
                      <span>·</span>
                      <span className="font-telemetry">{days}d left</span>
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-3 text-xs">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">Readiness Benchmark</span>
                        <span
                          className={`font-telemetry font-medium ${
                            match.readinessMet
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          You: {readiness.overall}% / Target: {role.minReadiness}%
                        </span>
                      </div>

                      {match.matchedSkills.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {match.matchedSkills.map(sk => (
                            <Badge
                              key={sk}
                              variant="outline"
                              className="text-[10px] border-emerald-500/35 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300 gap-1"
                            >
                              <CheckCircle2 className="h-2.5 w-2.5" />
                              {sk}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {match.missingSkills.length > 0 && (
                        <div className="pt-1 space-y-1">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            Missing Requirements (click to upskill)
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {match.missingSkills.map(sk => (
                              <button
                                key={sk}
                                type="button"
                                onClick={() => setLocation("/learn")}
                                className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 transition-colors"
                              >
                                + {sk}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t flex items-center justify-between gap-2">
                      <span className="text-[11px] text-muted-foreground">Pipeline Stage:</span>
                      <Select
                        value={role.pipelineStage}
                        onValueChange={v =>
                          updateRolePipeline(role.id, v as ApplicationStage)
                        }
                      >
                        <SelectTrigger className="w-40 h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="untracked">Not Tracked</SelectItem>
                          <SelectItem value="saved">Saved</SelectItem>
                          <SelectItem value="applied">Applied</SelectItem>
                          <SelectItem value="interviewing">Interviewing</SelectItem>
                          <SelectItem value="offer">Offer</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="pipeline">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {PIPELINE_STAGES.map(col => {
              const items = enrichedRoles.filter(r => r.role.pipelineStage === col.key);
              return (
                <Card key={col.key} className="flex flex-col">
                  <CardHeader className="pb-2.5 border-b">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm">{col.label}</CardTitle>
                      <Badge variant="secondary" className="font-telemetry text-xs">
                        {items.length}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="p-3 space-y-3 flex-1">
                    {items.length === 0 ? (
                      <div className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-lg">
                        No applications in {col.label}.
                      </div>
                    ) : (
                      items.map(({ role, match }) => {
                        const draftNote = noteEdits[role.id] ?? role.notes;
                        return (
                          <div
                            key={role.id}
                            className="rounded-lg border bg-card p-3 space-y-2 text-xs shadow-2xs"
                          >
                            <div className="flex items-start justify-between gap-1.5">
                              <div>
                                <div className="font-semibold text-foreground leading-snug">
                                  {role.company}
                                </div>
                                <div className="text-[11px] text-muted-foreground">
                                  {role.title}
                                </div>
                              </div>
                              <Badge variant="outline" className="font-telemetry text-[10px] shrink-0">
                                {match.matchPct}%
                              </Badge>
                            </div>

                            <Input
                              value={draftNote}
                              onChange={e =>
                                setNoteEdits(prev => ({ ...prev, [role.id]: e.target.value }))
                              }
                              onBlur={() =>
                                updateRolePipeline(role.id, role.pipelineStage, draftNote)
                              }
                              placeholder="Add interview/follow-up notes..."
                              className="h-7 text-[11px]"
                            />

                            <div className="flex items-center justify-between gap-1.5 pt-1">
                              <Select
                                value={role.pipelineStage}
                                onValueChange={v =>
                                  updateRolePipeline(role.id, v as ApplicationStage, draftNote)
                                }
                              >
                                <SelectTrigger className="h-7 text-[11px]">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="saved">Saved</SelectItem>
                                  <SelectItem value="applied">Applied</SelectItem>
                                  <SelectItem value="interviewing">Interviewing</SelectItem>
                                  <SelectItem value="offer">Offer</SelectItem>
                                  <SelectItem value="untracked">Remove</SelectItem>
                                </SelectContent>
                              </Select>
                              {col.key === "interviewing" && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 px-2 text-[11px] gap-1 shrink-0"
                                  onClick={() => setLocation("/interview")}
                                >
                                  <Sparkles className="h-3 w-3 text-primary" />
                                  Prep
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
