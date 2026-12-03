import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EDUCATION_STAGE_LABELS,
  computeReadiness,
  type EducationStage,
} from "@shared/careeros";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { AccountAvatar } from "@/components/CareerOSLogo";
import { CreateAccountDialog, PinUnlockDialog } from "@/components/AccountSwitcherModal";
import { triggerJsonDownload } from "@/lib/storage";
import {
  CheckCircle2,
  Download,
  Lock,
  LogOut,
  Moon,
  RotateCcw,
  Save,
  Sun,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from "lucide-react";

const AVATAR_COLORS = [
  "#2554D9",
  "#0E9F6E",
  "#7C3AED",
  "#0284C7",
  "#D97706",
  "#DC2626",
  "#0F766E",
];

export default function AccountsPage() {
  const {
    workspace,
    activeAccount,
    switchAccount,
    enterGuestMode,
    updateActiveAccountProfile,
    upsertSkill,
    removeSkill,
    deleteAccount,
    resetAccount,
    importJsonData,
  } = useCareerOS();

  const fileRef = useRef<HTMLInputElement>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [pinTarget, setPinTarget] = useState<{
    id: string;
    name: string;
    pin: string;
  } | null>(null);

  const [name, setName] = useState(activeAccount.name);
  const [handle, setHandle] = useState(activeAccount.handle);
  const [email, setEmail] = useState(activeAccount.email);
  const [stage, setStage] = useState<EducationStage>(activeAccount.stage);
  const [institution, setInstitution] = useState(activeAccount.institution);
  const [bio, setBio] = useState(activeAccount.bio);
  const [interests, setInterests] = useState(activeAccount.interests.join(", "));
  const [subjects, setSubjects] = useState(activeAccount.favoriteSubjects.join(", "));
  const [pin, setPin] = useState(activeAccount.pin ?? "");
  const [avatarColor, setAvatarColor] = useState(activeAccount.avatarColor);
  const [quickSkillName, setQuickSkillName] = useState("");
  const [quickSkillLevel, setQuickSkillLevel] = useState("60");

  useEffect(() => {
    setName(activeAccount.name);
    setHandle(activeAccount.handle);
    setEmail(activeAccount.email);
    setStage(activeAccount.stage);
    setInstitution(activeAccount.institution);
    setBio(activeAccount.bio);
    setInterests(activeAccount.interests.join(", "));
    setSubjects(activeAccount.favoriteSubjects.join(", "));
    setPin(activeAccount.pin ?? "");
    setAvatarColor(activeAccount.avatarColor);
  }, [activeAccount]);

  const handleSelectAccount = (accountId: string) => {
    const acc = workspace.accounts.find(a => a.id === accountId);
    if (!acc) return;
    if (acc.pin && acc.id !== activeAccount.id) {
      setPinTarget({ id: acc.id, name: acc.name, pin: acc.pin });
      return;
    }
    switchAccount(acc.id);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    updateActiveAccountProfile({
      name: name.trim(),
      handle: handle.trim() || activeAccount.handle,
      email: email.trim() || activeAccount.email,
      stage,
      institution: institution.trim(),
      bio: bio.trim(),
      interests: interests
        .split(",")
        .map(s => s.trim())
        .filter(Boolean),
      favoriteSubjects: subjects
        .split(",")
        .map(s => s.trim())
        .filter(Boolean),
      pin: pin.trim() || undefined,
      avatarColor,
    });
    toast.success(`Updated profile details for ${name.trim()}.`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importJsonData(text);
      if (!res.ok) toast.error(res.message);
    } catch {
      toast.error("Failed to read JSON file.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-primary">
            <Users className="h-4 w-4" />
            <span>MODULE 11 · MULTI-ACCOUNT WORKSPACE &amp; PORTABLE BACKUPS</span>
          </div>
          <h1 className="text-2xl font-bold mt-1">Account Manager &amp; Workspace Switcher</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Switch between pre-built student personas and custom accounts in one click, customize profile &amp; theme, or export/import JSON backups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5">
            <UserPlus className="h-3.5 w-3.5" />
            New Account
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              triggerJsonDownload(
                `careeros-account-${activeAccount.handle.replace("@", "")}.json`,
                activeAccount
              )
            }
            className="gap-1.5"
          >
            <Download className="h-3.5 w-3.5" />
            Export Active JSON
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              triggerJsonDownload("careeros-full-workspace-v1.json", workspace)
            }
            className="gap-1.5"
          >
            <Download className="h-3.5 w-3.5" />
            Export All
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => fileRef.current?.click()}
            className="gap-1.5"
          >
            <Upload className="h-3.5 w-3.5" />
            Import JSON
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleImportFile}
          />
          <Button
            size="sm"
            variant="ghost"
            onClick={enterGuestMode}
            className="gap-1.5 text-muted-foreground"
          >
            <LogOut className="h-3.5 w-3.5" />
            Guest Mode
          </Button>
        </div>
      </div>

      {/* All Workspace Accounts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {workspace.accounts.map(acc => {
          const isCurrent = acc.id === activeAccount.id;
          const r = computeReadiness(acc);
          return (
            <Card
              key={acc.id}
              className={isCurrent ? "border-primary ring-1 ring-primary/30" : ""}
            >
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <AccountAvatar name={acc.name} color={acc.avatarColor} size="md" />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate flex items-center gap-1.5">
                        {acc.name}
                        {acc.pin && <Lock className="h-3 w-3 text-muted-foreground" />}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        {acc.handle} · {acc.email}
                      </div>
                    </div>
                  </div>
                  <Badge variant={isCurrent ? "default" : "secondary"} className="text-[10px] shrink-0">
                    {isCurrent ? "Active" : acc.isPreset ? "Preset" : "Custom"}
                  </Badge>
                </div>

                <div className="text-xs space-y-1">
                  <div className="text-muted-foreground">
                    <strong className="text-foreground">{EDUCATION_STAGE_LABELS[acc.stage]}</strong>
                  </div>
                  <div className="text-muted-foreground truncate">
                    Goal: <span className="text-foreground">{acc.activeCareerGoal.title}</span>
                  </div>
                  <div className="flex items-center gap-3 pt-1 font-telemetry text-[11px]">
                    <span className="text-primary font-semibold">Readiness {r.overall}%</span>
                    <span className="text-muted-foreground">Roadmap {r.roadmapPct}%</span>
                    <span className="text-muted-foreground">{acc.projects.length} projects</span>
                  </div>
                </div>

                <div className="pt-2 border-t flex flex-wrap items-center justify-between gap-2">
                  <Button
                    size="sm"
                    variant={isCurrent ? "secondary" : "default"}
                    disabled={isCurrent}
                    className="h-7 text-xs gap-1"
                    onClick={() => handleSelectAccount(acc.id)}
                  >
                    {isCurrent ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Current Workspace
                      </>
                    ) : (
                      "Switch Account"
                    )}
                  </Button>

                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-muted-foreground"
                      title="Reset this account to clean defaults"
                      onClick={() => resetAccount(acc.id)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </Button>
                    {!acc.isPreset && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        title="Delete custom account"
                        onClick={() => deleteAccount(acc.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Active Account Profile & Theme Editor */}
      <Card>
        <CardHeader className="pb-3 border-b">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">
                Edit Active Account — {activeAccount.name}
              </CardTitle>
              <CardDescription className="text-xs">
                Changes persist immediately to browser storage and re-ground all AI modules
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={activeAccount.themePreference === "light" ? "default" : "outline"}
                className="h-8 text-xs gap-1.5"
                onClick={() => updateActiveAccountProfile({ themePreference: "light" })}
              >
                <Sun className="h-3.5 w-3.5" />
                Light
              </Button>
              <Button
                type="button"
                size="sm"
                variant={activeAccount.themePreference === "dark" ? "default" : "outline"}
                className="h-8 text-xs gap-1.5"
                onClick={() => updateActiveAccountProfile({ themePreference: "dark" })}
              >
                <Moon className="h-3.5 w-3.5" />
                Dark
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-5">
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label>Full Name</Label>
                <Input value={name} onChange={e => setName(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Handle</Label>
                <Input value={handle} onChange={e => setHandle(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input value={email} onChange={e => setEmail(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Education Stage</Label>
                <Select value={stage} onValueChange={v => setStage(v as EducationStage)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(EDUCATION_STAGE_LABELS).map(([k, label]) => (
                      <SelectItem key={k} value={k}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>School / University / Organization</Label>
                <Input value={institution} onChange={e => setInstitution(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Optional Account Switch PIN</Label>
                <Input
                  type="password"
                  maxLength={8}
                  value={pin}
                  onChange={e => setPin(e.target.value)}
                  placeholder="Blank = instant 1-click switch"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Interests (comma-separated)</Label>
                <Input value={interests} onChange={e => setInterests(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Favorite Subjects (comma-separated)</Label>
                <Input value={subjects} onChange={e => setSubjects(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Short Bio &amp; Career Context</Label>
              <Textarea value={bio} onChange={e => setBio(e.target.value)} rows={3} />
            </div>

            {/* Target Role & Verified Skills Inline Editor */}
            <div className="rounded-lg border bg-muted/30 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs">
                  <span className="font-semibold text-foreground">Active Target Role:</span>{" "}
                  <span className="text-primary font-medium">{activeAccount.activeCareerGoal.title}</span>{" "}
                  <span className="text-muted-foreground">({activeAccount.activeCareerGoal.streamOrTrack})</span>
                </div>
                <Badge variant="outline" className="text-[10px]">
                  {activeAccount.skills.length} tracked skills
                </Badge>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeAccount.skills.map(sk => (
                  <Badge key={sk.name} variant="secondary" className="text-xs gap-1.5 py-0.5 pr-1">
                    <span>{sk.name}</span>
                    <span className="font-telemetry text-[10px] text-primary">{sk.level}%</span>
                    <button
                      type="button"
                      onClick={() => removeSkill(sk.name)}
                      className="ml-0.5 rounded hover:text-destructive px-0.5"
                      aria-label={`Remove ${sk.name}`}
                    >
                      ×
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  value={quickSkillName}
                  onChange={e => setQuickSkillName(e.target.value)}
                  placeholder="Add or update a skill (e.g., Docker, Figma)..."
                  className="h-8 text-xs flex-1 min-w-[180px] bg-background"
                />
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={quickSkillLevel}
                  onChange={e => setQuickSkillLevel(e.target.value)}
                  className="h-8 text-xs w-20 font-telemetry bg-background"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs"
                  onClick={() => {
                    if (!quickSkillName.trim()) return;
                    upsertSkill({
                      name: quickSkillName.trim(),
                      level: Math.max(0, Math.min(100, Number(quickSkillLevel) || 50)),
                      category: "technical",
                      verifiedBy: "Account Profile",
                    });
                    setQuickSkillName("");
                    toast.success("Skill saved to active account.");
                  }}
                >
                  Add / Update Skill
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">Avatar Accent:</span>
                {AVATAR_COLORS.map(hex => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setAvatarColor(hex)}
                    className={`h-6 w-6 rounded-md transition-transform ${
                      avatarColor === hex ? "ring-2 ring-offset-2 ring-primary scale-105" : "opacity-75 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Color ${hex}`}
                  />
                ))}
              </div>
              <Button type="submit" size="sm" className="gap-1.5">
                <Save className="h-3.5 w-3.5" />
                Save Account Profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <CreateAccountDialog open={createOpen} onOpenChange={setCreateOpen} />
      {pinTarget && (
        <PinUnlockDialog
          accountName={pinTarget.name}
          expectedPin={pinTarget.pin}
          open={true}
          onOpenChange={open => {
            if (!open) setPinTarget(null);
          }}
          onUnlocked={() => {
            switchAccount(pinTarget.id);
            setPinTarget(null);
          }}
        />
      )}
    </div>
  );
}
