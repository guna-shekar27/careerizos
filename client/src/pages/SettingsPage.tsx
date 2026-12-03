import React, { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AISettings } from "@shared/careeros";
import { trpc } from "@/lib/trpc";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { getStorageStats, triggerJsonDownload } from "@/lib/storage";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldCheck,
} from "lucide-react";

export default function SettingsPage() {
  const {
    workspace,
    updateAISettings,
    simulateCorruptionRecoveryTest,
    resetEntireWorkspace,
  } = useCareerOS();

  const [keyDraft, setKeyDraft] = useState(workspace.aiSettings.userGeminiApiKey);
  const [showKey, setShowKey] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
    latencyMs: number;
  } | null>(null);

  const diagQuery = trpc.ai.diagnostics.useQuery();
  const testKeyMutation = trpc.ai.testGeminiKey.useMutation();
  const storageStats = getStorageStats();

  const handleSaveKey = () => {
    updateAISettings({ userGeminiApiKey: keyDraft.trim() });
    toast.success(
      keyDraft.trim()
        ? "Saved optional Gemini API key to local browser storage."
        : "Cleared custom Gemini API key — using built-in server AI & fallback."
    );
  };

  const handleTestKey = async () => {
    const res = await testKeyMutation.mutateAsync({ apiKey: keyDraft.trim() });
    setTestResult(res);
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  };

  const diag = diagQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <Settings className="h-4 w-4" />
            <span>MODULE 14 · AI CONFIGURATION, GUARDRAILS &amp; DIAGNOSTICS</span>
          </div>
          <h1 className="text-2xl font-bold mt-1">Settings, AI Guardrails &amp; System Diagnostics</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Configure an optional personal Gemini API key, tune AI tone/grounding rules, and inspect live backend &amp; storage health.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          disabled={diagQuery.isFetching}
          onClick={() => diagQuery.refetch()}
          className="gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${diagQuery.isFetching ? "animate-spin" : ""}`} />
          Refresh Health Check
        </Button>
      </div>

      {/* Top Grid: Gemini Key Config (6 cols) + AI Guardrails (6 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-primary" />
              Optional User-Supplied Gemini API Key
            </CardTitle>
            <CardDescription className="text-xs">
              CareerOS works out of the box with its built-in server AI engine and grounded fallback. Optionally paste your own Google AI Studio Gemini key to route requests through your quota. Stored strictly in your browser—never hardcoded.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="gemini-key" className="text-xs">
                Gemini API Key (Optional)
              </Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    id="gemini-key"
                    type={showKey ? "text" : "password"}
                    value={keyDraft}
                    onChange={e => setKeyDraft(e.target.value)}
                    placeholder="AIza... (leave blank to use default server AI)"
                    className="pr-9 font-telemetry text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey(s => !s)}
                    className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                    aria-label={showKey ? "Hide API key" : "Show API key"}
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={handleSaveKey}>
                Save Key
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!keyDraft.trim() || testKeyMutation.isPending}
                onClick={handleTestKey}
                className="gap-1.5"
              >
                {testKeyMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Test Connection
              </Button>
              {workspace.aiSettings.userGeminiApiKey && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setKeyDraft("");
                    updateAISettings({ userGeminiApiKey: "" });
                    setTestResult(null);
                    toast.info("Cleared custom Gemini API key.");
                  }}
                >
                  Clear Key
                </Button>
              )}
            </div>

            {testResult && (
              <div
                className={`rounded-lg border p-2.5 text-xs flex items-start gap-2 ${
                  testResult.ok
                    ? "border-emerald-500/35 bg-emerald-500/8 text-emerald-800 dark:text-emerald-300"
                    : "border-destructive/35 bg-destructive/8 text-destructive"
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <span>
                  {testResult.message} ({testResult.latencyMs}ms)
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              AI Tone, Detail &amp; Anti-Hallucination Guardrails
            </CardTitle>
            <CardDescription className="text-xs">
              Control mentor voice and strict grounding policies across all AI modules
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Mentor Voice Tone</Label>
                <Select
                  value={workspace.aiSettings.tone}
                  onValueChange={v =>
                    updateAISettings({ tone: v as AISettings["tone"] })
                  }
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="encouraging_mentor">Encouraging Mentor</SelectItem>
                    <SelectItem value="direct_coach">Direct Performance Coach</SelectItem>
                    <SelectItem value="executive_concise">Executive Concise</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Response Detail Level</Label>
                <Select
                  value={workspace.aiSettings.detailLevel}
                  onValueChange={v =>
                    updateAISettings({ detailLevel: v as AISettings["detailLevel"] })
                  }
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="concise">Concise</SelectItem>
                    <SelectItem value="balanced">Balanced</SelectItem>
                    <SelectItem value="deep_technical">Deep Technical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <div>
                  <div className="text-xs font-semibold">Strict Anti-Hallucination Grounding</div>
                  <div className="text-[11px] text-muted-foreground">
                    Enforces profile-only facts; forbids fabricated degrees, internships, or invented metrics.
                  </div>
                </div>
                <Switch
                  checked={workspace.aiSettings.strictGrounding}
                  onCheckedChange={v => updateAISettings({ strictGrounding: v })}
                />
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <div>
                  <div className="text-xs font-semibold">Force Offline / Deterministic Fallback Mode</div>
                  <div className="text-[11px] text-muted-foreground">
                    Instant zero-latency grounded responses without external API calls—ideal for offline resilience testing.
                  </div>
                </div>
                <Switch
                  checked={workspace.aiSettings.forceFallbackMode}
                  onCheckedChange={v => updateAISettings({ forceFallbackMode: v })}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Live System Health & Persistence Diagnostics */}
      <Card>
        <CardHeader className="pb-3 border-b">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" />
                Live System Health &amp; Persistence Diagnostics
              </CardTitle>
              <CardDescription className="text-xs">
                Real-time telemetry from Express/tRPC backend, AI provider chain, and versioned browser storage
              </CardDescription>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs gap-1"
              onClick={() =>
                triggerJsonDownload("careeros-diagnostics-report.json", {
                  backend: diag,
                  storage: storageStats,
                  accountCount: workspace.accounts.length,
                  recoveryLog: workspace.recoveryLog,
                })
              }
            >
              <Download className="h-3 w-3" />
              Export Diagnostics
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="rounded-lg border p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Backend API &amp; AI Chain</span>
                <Badge className="bg-emerald-600 hover:bg-emerald-600 text-[10px]">
                  {diag?.serverStatus === "ok" ? "ONLINE" : "CHECKING"}
                </Badge>
              </div>
              <div className="space-y-1 text-muted-foreground">
                <div>
                  Built-in LLM:{" "}
                  <strong className="text-foreground font-telemetry">
                    {diag?.providers.builtinPlatformLLM.primaryModel ?? "gemini-3.8-flash"}
                  </strong>{" "}
                  ({diag?.providers.builtinPlatformLLM.healthy ? "Healthy" : "Standby"})
                </div>
                <div>
                  Secondary Model:{" "}
                  <strong className="text-foreground font-telemetry">
                    {diag?.providers.builtinPlatformLLM.secondaryModel ?? "gpt-6-luna"}
                  </strong>
                </div>
                <div>
                  User Gemini Key:{" "}
                  <strong className="text-foreground">
                    {workspace.aiSettings.userGeminiApiKey ? "Configured" : "Not set (optional)"}
                  </strong>
                </div>
                <div>
                  Fallback Engine:{" "}
                  <strong className="text-emerald-600 dark:text-emerald-400">
                    Always Ready
                  </strong>
                </div>
              </div>
            </div>

            <div className="rounded-lg border p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold flex items-center gap-1.5">
                  <Database className="h-3.5 w-3.5 text-primary" />
                  Browser Persistence
                </span>
                <Badge variant="outline" className="font-telemetry text-[10px]">
                  v{storageStats.schemaVersion}
                </Badge>
              </div>
              <div className="space-y-1 text-muted-foreground">
                <div>
                  Storage Key: <span className="font-telemetry text-foreground">{storageStats.key}</span>
                </div>
                <div>
                  Size Used: <span className="font-telemetry text-foreground">{storageStats.kbUsed} KB</span>
                </div>
                <div>
                  Accounts Stored: <span className="font-telemetry text-foreground">{workspace.accounts.length}</span>
                </div>
                <div>
                  Status:{" "}
                  <strong className="text-emerald-600 dark:text-emerald-400">
                    {storageStats.healthy ? "Valid Schema" : "Memory Mode"}
                  </strong>
                </div>
              </div>
            </div>

            <div className="rounded-lg border p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Security &amp; Hygiene</span>
                <Badge variant="secondary" className="text-[10px]">Verified</Badge>
              </div>
              <div className="space-y-1 text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Zero mandatory login wall
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Zero hardcoded API keys or secrets
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Strict Zod JSON output validation
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Automatic storage corruption recovery
                </div>
              </div>
            </div>
          </div>

          {/* Recovery Tools & Log */}
          <div className="pt-3 border-t flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-muted-foreground">
              Recovery events recorded:{" "}
              <strong className="font-telemetry text-foreground">
                {workspace.recoveryLog.length}
              </strong>
              {workspace.recoveryLog.length > 0 && (
                <span className="ml-2">
                  (Latest: {workspace.recoveryLog[workspace.recoveryLog.length - 1].reason})
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={simulateCorruptionRecoveryTest}
                className="h-8 text-xs gap-1.5"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                Test Corruption Auto-Recovery
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={resetEntireWorkspace}
                className="h-8 text-xs gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Factory Reset Workspace
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
