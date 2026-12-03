import React, { useMemo, useState } from "react";
import { useLocation } from "wouter";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useCareerOS } from "@/contexts/CareerOSContext";
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  Compass,
  FolderKanban,
  Map,
  Radar,
  Search,
} from "lucide-react";

const MODULE_ITEMS = [
  { title: "Command Dashboard", subtitle: "Readiness Score, gaps & Next Best Actions", route: "/" },
  { title: "Discover Career & Stream Finder", subtitle: "Interactive assessment & ranked career paths", route: "/discover" },
  { title: "Dynamic Career Roadmap", subtitle: "Phased milestones & progress tracking", route: "/roadmap" },
  { title: "Learn & Upskill Engine", subtitle: "Skill gap chart, study plan & quizzes", route: "/learn" },
  { title: "Build & Showcase Studio", subtitle: "Capstone blueprints, milestones & README generator", route: "/studio" },
  { title: "Opportunities Radar", subtitle: "Hackathons, buildathons, olympiads & scholarships", route: "/opportunities" },
  { title: "Professional Identity Builder", subtitle: "Evidence-backed resume, LinkedIn & pitch", route: "/identity" },
  { title: "Internships & Jobs Matcher", subtitle: "Role matching & interactive application pipeline", route: "/internships" },
  { title: "Autonomous AI Career Agent", subtitle: "Personalized companion & Weekly Action Plan", route: "/agent" },
  { title: "AI Mock Interview Simulator", subtitle: "Technical, behavioral & stream admission prep", route: "/interview" },
  { title: "Account Manager & Switcher", subtitle: "Multi-account profiles, JSON export/import & themes", route: "/accounts" },
  { title: "Notifications & Weekly Schedule", subtitle: "Reminders, snooze controls & Mon–Sun planner", route: "/notifications" },
  { title: "Saved Vault & Export Center", subtitle: "Bookmarks & print/PDF/Markdown export center", route: "/vault" },
  { title: "Settings & System Diagnostics", subtitle: "Gemini API key, AI guardrails & storage health", route: "/settings" },
];

export function GlobalSearchModal() {
  const { searchOpen, setSearchOpen, activeAccount } = useCareerOS();
  const [, setLocation] = useLocation();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches: Array<{
      id: string;
      category: string;
      title: string;
      subtitle: string;
      route: string;
      icon: React.ReactNode;
    }> = [];

    for (const mod of MODULE_ITEMS) {
      if (!q || mod.title.toLowerCase().includes(q) || mod.subtitle.toLowerCase().includes(q)) {
        matches.push({
          id: `mod-${mod.route}`,
          category: "Module",
          title: mod.title,
          subtitle: mod.subtitle,
          route: mod.route,
          icon: <Compass className="h-4 w-4 text-primary" />,
        });
      }
    }

    if (q) {
      for (const m of activeAccount.roadmap) {
        if (m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q)) {
          matches.push({
            id: `rm-${m.id}`,
            category: "Milestone",
            title: m.title,
            subtitle: `${m.timeline} · ${m.completed ? "Completed" : "Pending"}`,
            route: "/roadmap",
            icon: <Map className="h-4 w-4 text-emerald-600" />,
          });
        }
      }
      for (const p of activeAccount.projects) {
        if (p.title.toLowerCase().includes(q) || p.techStack.some(t => t.toLowerCase().includes(q))) {
          matches.push({
            id: `pr-${p.id}`,
            category: "Project",
            title: p.title,
            subtitle: `${p.difficulty} · ${p.status.replace("_", " ")}`,
            route: "/studio",
            icon: <FolderKanban className="h-4 w-4 text-violet-600" />,
          });
        }
      }
      for (const o of activeAccount.opportunities) {
        if (o.title.toLowerCase().includes(q) || o.organizer.toLowerCase().includes(q)) {
          matches.push({
            id: `op-${o.id}`,
            category: "Opportunity",
            title: o.title,
            subtitle: `${o.organizer} · ${o.mode}`,
            route: "/opportunities",
            icon: <Radar className="h-4 w-4 text-amber-600" />,
          });
        }
      }
      for (const r of activeAccount.roles) {
        if (r.title.toLowerCase().includes(q) || r.company.toLowerCase().includes(q)) {
          matches.push({
            id: `rl-${r.id}`,
            category: "Role",
            title: `${r.title} — ${r.company}`,
            subtitle: `${r.type} · ${r.location}`,
            route: "/internships",
            icon: <Briefcase className="h-4 w-4 text-sky-600" />,
          });
        }
      }
      for (const v of activeAccount.vault) {
        if (v.title.toLowerCase().includes(q) || v.note.toLowerCase().includes(q)) {
          matches.push({
            id: `vl-${v.id}`,
            category: "Vault",
            title: v.title,
            subtitle: v.subtitle,
            route: "/vault",
            icon: <Bookmark className="h-4 w-4 text-primary" />,
          });
        }
      }
    }

    return matches.slice(0, 16);
  }, [query, activeAccount]);

  const jumpTo = (route: string) => {
    setLocation(route);
    setSearchOpen(false);
    setQuery("");
  };

  return (
    <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
      <DialogContent className="sm:max-w-xl p-0 overflow-hidden gap-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Quick Search CareerOS</DialogTitle>
        </DialogHeader>
        <div className="flex items-center border-b px-3.5 py-2.5 gap-2.5">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <Input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={`Search all 14 modules, ${activeAccount.name}'s projects, milestones, roles...`}
            className="border-0 shadow-none focus-visible:ring-0 px-0 h-9 text-sm"
            autoFocus
          />
          <kbd className="hidden sm:inline-flex items-center rounded border bg-muted px-1.5 py-0.5 font-telemetry text-[10px] text-muted-foreground">
            ESC
          </kbd>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No matching modules or records found for "{query}".
            </div>
          ) : (
            results.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpTo(item.route)}
                className="w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-accent transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted/70">
                    {item.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-foreground truncate">
                      {item.title}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="secondary" className="text-[10px] font-medium">
                    {item.category}
                  </Badge>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
