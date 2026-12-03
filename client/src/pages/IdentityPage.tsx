import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { ProviderBadge } from "@/components/CareerOSLogo";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileDown,
  IdCard,
  Loader2,
  Save,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

export default function IdentityPage() {
  const [, setLocation] = useLocation();
  const { activeAccount, snapshot, workspace, updateIdentityPack } = useCareerOS();

  const [resumeSummary, setResumeSummary] = useState(activeAccount.identity.resumeSummary);
  const [linkedinHeadline, setLinkedinHeadline] = useState(activeAccount.identity.linkedinHeadline);
  const [linkedinAbout, setLinkedinAbout] = useState(activeAccount.identity.linkedinAbout);
  const [portfolioPitch, setPortfolioPitch] = useState(activeAccount.identity.portfolioPitch);
  const [style, setStyle] = useState<"impact" | "concise" | "early_career">("impact");
  const [providerMeta, setProviderMeta] = useState<{
    provider: string;
    latencyMs: number;
  } | null>(null);

  // Resync drafts whenever active account switches or AI regenerates
  useEffect(() => {
    setResumeSummary(activeAccount.identity.resumeSummary);
    setLinkedinHeadline(activeAccount.identity.linkedinHeadline);
    setLinkedinAbout(activeAccount.identity.linkedinAbout);
    setPortfolioPitch(activeAccount.identity.portfolioPitch);
  }, [activeAccount.id, activeAccount.identity]);

  const refineMutation = trpc.ai.refineIdentity.useMutation();

  const handleGenerate = async (selectedStyle = style) => {
    setStyle(selectedStyle);
    const res = await refineMutation.mutateAsync({
      snapshot,
      style: selectedStyle,
      aiSettings: workspace.aiSettings,
    });
    updateIdentityPack({
      ...res.data,
      lastUpdatedIso: new Date().toISOString(),
    });
    setProviderMeta({ provider: res.provider, latencyMs: res.latencyMs });
    toast.success("Generated strictly evidence-grounded Professional Identity Pack.");
  };

  const handleSaveManual = () => {
    updateIdentityPack({
      ...activeAccount.identity,
      resumeSummary,
      linkedinHeadline,
      linkedinAbout,
      portfolioPitch,
      lastUpdatedIso: new Date().toISOString(),
    });
    toast.success("Saved Professional Identity edits to active account.");
  };

  const copyField = (label: string, text: string) => {
    navigator.clipboard?.writeText(text);
    toast.success(`Copied ${label} to clipboard.`);
  };

  const completedProjects = activeAccount.projects.filter(p => p.status === "completed");

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <IdCard className="h-4 w-4" />
            <span>BLOCK 6 · EVIDENCE-BACKED RESUME, LINKEDIN &amp; PITCH</span>
          </div>
          <h1 className="text-2xl font-bold mt-1">Professional Identity Builder</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Every sentence is anchored strictly in <strong>{activeAccount.name}</strong>'s verified skills and completed projects—zero fabricated degrees, internships, or inflated metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {providerMeta && (
            <ProviderBadge
              provider={providerMeta.provider}
              latencyMs={providerMeta.latencyMs}
            />
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => setLocation("/vault")}
            className="gap-1.5"
          >
            <FileDown className="h-3.5 w-3.5" />
            Export / Print View
          </Button>
          <Button size="sm" onClick={handleSaveManual} className="gap-1.5">
            <Save className="h-3.5 w-3.5" />
            Save Edits
          </Button>
        </div>
      </div>

      {/* AI Generation Controls + Evidence Audit Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              AI Evidence-Grounded Refinement
            </CardTitle>
            <CardDescription className="text-xs">
              Pick a voice style to regenerate Resume Summary, LinkedIn Headline/About, and Portfolio Pitch from your live profile
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "impact", label: "Impact-Focused" },
                { id: "concise", label: "Executive Concise" },
                { id: "early_career", label: "Student / Early-Career" },
              ] as const
            ).map(opt => (
              <Button
                key={opt.id}
                size="sm"
                variant={style === opt.id ? "default" : "outline"}
                disabled={refineMutation.isPending}
                onClick={() => handleGenerate(opt.id)}
                className="gap-1.5"
              >
                {refineMutation.isPending && style === opt.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {opt.label}
              </Button>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5 border-emerald-500/30 bg-emerald-500/4">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              Anti-Hallucination Evidence Audit
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 text-xs">
            {activeAccount.identity.evidenceUsed.map((ev, i) => (
              <div key={i} className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span className="text-foreground">{ev}</span>
              </div>
            ))}
            {completedProjects.length === 0 && (
              <div className="flex items-start gap-2 pt-1 text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>
                  0 completed projects detected—CareerOS intentionally refuses to invent shipped projects.
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Main Editable Identity Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 space-y-4">
          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Resume Professional Summary</CardTitle>
                <CardDescription className="text-xs">
                  Ready for top of a 1-page student or early-career resume
                </CardDescription>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1"
                onClick={() => copyField("Resume Summary", resumeSummary)}
              >
                <Copy className="h-3 w-3" />
                Copy
              </Button>
            </CardHeader>
            <CardContent>
              <Textarea
                value={resumeSummary}
                onChange={e => setResumeSummary(e.target.value)}
                rows={4}
                className="text-sm leading-relaxed"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">LinkedIn Headline &amp; About Section</CardTitle>
                <CardDescription className="text-xs">
                  Search-optimized headline and authentic student narrative
                </CardDescription>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1"
                onClick={() =>
                  copyField("LinkedIn Profile", `${linkedinHeadline}\n\n${linkedinAbout}`)
                }
              >
                <Copy className="h-3 w-3" />
                Copy Both
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Headline</Label>
                <Input
                  value={linkedinHeadline}
                  onChange={e => setLinkedinHeadline(e.target.value)}
                  className="text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">About Section</Label>
                <Textarea
                  value={linkedinAbout}
                  onChange={e => setLinkedinAbout(e.target.value)}
                  rows={5}
                  className="text-sm leading-relaxed"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">30-Second Portfolio &amp; Networking Pitch</CardTitle>
                <CardDescription className="text-xs">
                  Use in career fairs, hackathon intros, and cold outreach
                </CardDescription>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1"
                onClick={() => copyField("Portfolio Pitch", portfolioPitch)}
              >
                <Copy className="h-3 w-3" />
                Copy
              </Button>
            </CardHeader>
            <CardContent>
              <Textarea
                value={portfolioPitch}
                onChange={e => setPortfolioPitch(e.target.value)}
                rows={3}
                className="text-sm leading-relaxed"
              />
            </CardContent>
          </Card>
        </div>

        {/* Right 4-col Readiness Feedback */}
        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Actionable Readiness Feedback</CardTitle>
              <CardDescription className="text-xs">
                Specific improvements to elevate recruiter credibility
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {activeAccount.identity.readinessFeedback.map((fb, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border bg-muted/40 p-3 text-xs leading-relaxed text-foreground"
                >
                  <Badge variant="outline" className="font-telemetry text-[10px] mb-1.5">
                    Action 0{idx + 1}
                  </Badge>
                  <p>{fb}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
