import React, { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EDUCATION_STAGE_LABELS,
  daysUntil,
  type OpportunityCategory,
} from "@shared/careeros";
import { useCareerOS } from "@/contexts/CareerOSContext";
import {
  Bell,
  BellRing,
  Calendar,
  ExternalLink,
  Plus,
  Radar,
  Search,
  ShieldCheck,
} from "lucide-react";

const CATEGORIES: Array<{ value: "all" | OpportunityCategory; label: string }> = [
  { value: "all", label: "All Types" },
  { value: "hackathon", label: "Hackathons" },
  { value: "buildathon", label: "Buildathons" },
  { value: "competition", label: "Competitions" },
  { value: "workshop", label: "Workshops" },
  { value: "scholarship", label: "Scholarships" },
  { value: "fellowship", label: "Fellowships" },
];

export default function OpportunitiesPage() {
  const { activeAccount, toggleOpportunityReminder, addCustomOpportunity } = useCareerOS();

  const [category, setCategory] = useState<"all" | OpportunityCategory>("all");
  const [modeFilter, setModeFilter] = useState<"all" | "Online" | "Hybrid" | "In-Person">("all");
  const [onlyMyStage, setOnlyMyStage] = useState(true);
  const [query, setQuery] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  const [title, setTitle] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [newCat, setNewCat] = useState<OpportunityCategory>("hackathon");
  const [newMode, setNewMode] = useState<"Online" | "Hybrid" | "In-Person">("Online");
  const [daysAhead, setDaysAhead] = useState("14");
  const [eligibility, setEligibility] = useState("");
  const [prize, setPrize] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeAccount.opportunities
      .filter(o => (category === "all" ? true : o.category === category))
      .filter(o => (modeFilter === "all" ? true : o.mode === modeFilter))
      .filter(o => (onlyMyStage ? o.stages.includes(activeAccount.stage) : true))
      .filter(
        o =>
          !q ||
          o.title.toLowerCase().includes(q) ||
          o.organizer.toLowerCase().includes(q) ||
          o.tags.some(t => t.toLowerCase().includes(q))
      )
      .sort((a, b) => daysUntil(a.deadlineIso) - daysUntil(b.deadlineIso));
  }, [activeAccount, category, modeFilter, onlyMyStage, query]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !organizer.trim()) return;
    const days = Math.max(1, Number(daysAhead) || 14);
    const deadlineIso = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
    addCustomOpportunity({
      title: title.trim(),
      organizer: organizer.trim(),
      category: newCat,
      mode: newMode,
      deadlineIso,
      eligibility: eligibility.trim() || `Open to ${EDUCATION_STAGE_LABELS[activeAccount.stage]}`,
      stages: [activeAccount.stage],
      tags: [newCat, newMode],
      prizeOrBenefit: prize.trim() || "Experience, mentorship & portfolio proof",
    });
    setTitle("");
    setOrganizer("");
    setEligibility("");
    setPrize("");
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <Radar className="h-4 w-4" />
            <span>BLOCK 5 · HACKATHONS, SCHOLARSHIPS &amp; FELLOWSHIPS</span>
          </div>
          <h1 className="text-2xl font-bold mt-1">Opportunities Radar</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Curated for <strong>{EDUCATION_STAGE_LABELS[activeAccount.stage]}</strong>. Clicking <strong>Remind Me / Save</strong> syncs directly to Notifications &amp; Saved Vault.
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">
            Note: Pre-loaded opportunities are curated illustrative samples for planning; verify official organizer dates or add your own custom deadlines above.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={() => setShowAdd(v => !v)}
          className="gap-1.5 self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Opportunity
        </Button>
      </div>

      {/* Add Custom Opportunity Form */}
      {showAdd && (
        <Card className="border-primary/35">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Track Custom Opportunity</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div className="space-y-1.5">
                <Label>Title *</Label>
                <Input
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g., HackMIT / Campus Buildathon"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Organizer *</Label>
                <Input
                  value={organizer}
                  onChange={e => setOrganizer(e.target.value)}
                  placeholder="e.g., ACM Student Chapter"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={newCat} onValueChange={v => setNewCat(v as OpportunityCategory)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.filter(c => c.value !== "all").map(c => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Mode</Label>
                <Select
                  value={newMode}
                  onValueChange={v => setNewMode(v as "Online" | "Hybrid" | "In-Person")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Online">Online</SelectItem>
                    <SelectItem value="Hybrid">Hybrid</SelectItem>
                    <SelectItem value="In-Person">In-Person</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Days Until Deadline</Label>
                <Input
                  type="number"
                  min={1}
                  max={365}
                  value={daysAhead}
                  onChange={e => setDaysAhead(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Prize / Benefit</Label>
                <Input
                  value={prize}
                  onChange={e => setPrize(e.target.value)}
                  placeholder="e.g., Stipend + mentorship"
                />
              </div>
              <div className="space-y-1.5 md:col-span-3">
                <Label>Eligibility Notes</Label>
                <Input
                  value={eligibility}
                  onChange={e => setEligibility(e.target.value)}
                  placeholder="Team size, grade/year eligibility, prerequisites..."
                />
              </div>
              <div className="md:col-span-3 flex justify-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAdd(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  Save &amp; Sync Reminder
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-2.5" />
              <Input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search hackathons, fellowships, tags..."
                className="pl-9 h-9 text-xs"
              />
            </div>
            <Select
              value={modeFilter}
              onValueChange={v =>
                setModeFilter(v as "all" | "Online" | "Hybrid" | "In-Person")
              }
            >
              <SelectTrigger className="md:w-36 h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Modes</SelectItem>
                <SelectItem value="Online">Online</SelectItem>
                <SelectItem value="Hybrid">Hybrid</SelectItem>
                <SelectItem value="In-Person">In-Person</SelectItem>
              </SelectContent>
            </Select>
            <Button
              size="sm"
              variant={onlyMyStage ? "default" : "outline"}
              className="h-9 text-xs gap-1.5"
              onClick={() => setOnlyMyStage(v => !v)}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {onlyMyStage ? "Eligible for My Stage" : "Showing All Stages"}
            </Button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map(c => (
              <Button
                key={c.value}
                size="sm"
                variant={category === c.value ? "default" : "outline"}
                className="h-7 text-xs"
                onClick={() => setCategory(c.value)}
              >
                {c.label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Opportunities Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map(opp => {
          const days = daysUntil(opp.deadlineIso);
          const eligible = opp.stages.includes(activeAccount.stage);
          return (
            <Card
              key={opp.id}
              className={`flex flex-col justify-between ${
                opp.savedReminder ? "border-primary/45 bg-primary/3" : ""
              }`}
            >
              <CardHeader className="pb-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary" className="text-[10px] capitalize">
                      {opp.category}
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">
                      {opp.mode}
                    </Badge>
                    {eligible && (
                      <Badge className="text-[10px] bg-emerald-600 hover:bg-emerald-600">
                        Stage Match
                      </Badge>
                    )}
                  </div>
                  <Badge
                    variant={days <= 7 ? "destructive" : "outline"}
                    className="font-telemetry text-[11px] shrink-0 gap-1"
                  >
                    <Calendar className="h-3 w-3" />
                    {days >= 0 ? `${days}d left` : "Closed"}
                  </Badge>
                </div>
                <CardTitle className="text-base pt-1.5">{opp.title}</CardTitle>
                <CardDescription className="text-xs">{opp.organizer}</CardDescription>
              </CardHeader>

              <CardContent className="space-y-3 text-xs flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="rounded-lg bg-muted/45 border p-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Eligibility
                    </div>
                    <p className="text-foreground mt-0.5 leading-relaxed">
                      {opp.eligibility}
                    </p>
                  </div>
                  <div>
                    <strong className="text-foreground">Benefit / Prize:</strong>{" "}
                    <span className="text-muted-foreground">{opp.prizeOrBenefit}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {opp.tags.map(t => (
                      <Badge key={t} variant="outline" className="text-[10px] py-0">
                        {t}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t flex items-center justify-between gap-2">
                  <Button
                    size="sm"
                    variant={opp.savedReminder ? "default" : "outline"}
                    className="h-8 text-xs gap-1.5"
                    onClick={() => toggleOpportunityReminder(opp.id)}
                  >
                    {opp.savedReminder ? (
                      <>
                        <BellRing className="h-3.5 w-3.5" />
                        Reminder Active (Saved)
                      </>
                    ) : (
                      <>
                        <Bell className="h-3.5 w-3.5" />
                        Remind Me / Save
                      </>
                    )}
                  </Button>
                  {opp.url && (
                    <a
                      href={opp.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      Details
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}

        {filtered.length === 0 && (
          <Card className="md:col-span-2">
            <CardContent className="py-10 text-center space-y-2">
              <p className="text-sm text-muted-foreground">
                No opportunities matched your current filters.
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setCategory("all");
                  setModeFilter("all");
                  setOnlyMyStage(false);
                  setQuery("");
                }}
              >
                Reset Filters
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
