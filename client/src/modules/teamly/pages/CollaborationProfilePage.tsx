import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { useTeamly } from "@/modules/teamly/context/TeamlyContext";
import { TeamlyHeaderBar } from "@/modules/teamly/components/TeamlyHeaderBar";
import type { NonTechnicalSkill, TechnicalSkill, VisibilitySettings } from "@shared/teamly";
import { Eye, Loader2, Lock, Plus, Save, ShieldCheck, Trash2 } from "lucide-react";

const WORKING_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SKILL_CATEGORIES: Array<{ value: TechnicalSkill["category"]; label: string }> = [
  { value: "language", label: "Programming Language" },
  { value: "framework", label: "Framework / Library" },
  { value: "database", label: "Database" },
  { value: "ai_ml", label: "AI / ML Tool" },
  { value: "cloud", label: "Cloud / DevOps" },
  { value: "dev_tool", label: "Development Tool" },
  { value: "design_tool", label: "Design Tool" },
];

export default function CollaborationProfilePage() {
  const { activeStudentId } = useTeamly();
  const utils = trpc.useUtils();

  const profileQuery = trpc.teamly.getProfile.useQuery({
    studentId: activeStudentId,
    viewerStudentId: activeStudentId,
  });

  const updateMutation = trpc.teamly.updateProfile.useMutation({
    onSuccess: () => {
      toast.success("Collaboration profile saved to database.");
      utils.teamly.getProfile.invalidate();
      utils.teamly.getOverview.invalidate();
      utils.teamly.discoverPeople.invalidate();
    },
    onError: err => toast.error(err.message),
  });

  const [displayName, setDisplayName] = useState("");
  const [education, setEducation] = useState("");
  const [institution, setInstitution] = useState("");
  const [courseBranch, setCourseBranch] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [technicalSkills, setTechnicalSkills] = useState<TechnicalSkill[]>([]);
  const [nonTechnicalSkills, setNonTechnicalSkills] = useState<NonTechnicalSkill[]>([]);
  const [experienceLevel, setExperienceLevel] = useState<"Beginner" | "Intermediate" | "Advanced">("Intermediate");
  const [preferredTeamSize, setPreferredTeamSize] = useState("3-5");
  const [categoriesText, setCategoriesText] = useState("");
  const [availableHoursPerWeek, setAvailableHoursPerWeek] = useState(10);
  const [preferredWorkingDays, setPreferredWorkingDays] = useState<string[]>([]);
  const [collaborationMode, setCollaborationMode] = useState<"Remote" | "Offline" | "Hybrid">("Remote");
  const [communicationLanguage, setCommunicationLanguage] = useState("English");
  const [leadershipPreference, setLeadershipPreference] = useState<
    "Lead" | "Co-Lead" | "Contributor" | "Flexible"
  >("Flexible");
  const [rolesText, setRolesText] = useState("");
  const [careerGoalTitle, setCareerGoalTitle] = useState("");
  const [learningObjectivesText, setLearningObjectivesText] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [seekingTeam, setSeekingTeam] = useState(true);
  const [visibility, setVisibility] = useState<VisibilitySettings>({
    showCity: true,
    showInstitution: true,
    showPortfolioLinks: true,
    showAvailability: true,
    discoverable: true,
  });

  // New skill quick-add state
  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillCategory, setNewSkillCategory] = useState<TechnicalSkill["category"]>("framework");
  const [newSkillLevel, setNewSkillLevel] = useState<TechnicalSkill["level"]>("Intermediate");
  const [newNonTechName, setNewNonTechName] = useState("");
  const [newNonTechLevel, setNewNonTechLevel] = useState<NonTechnicalSkill["level"]>("Intermediate");

  useEffect(() => {
    const p = profileQuery.data;
    if (!p) return;
    setDisplayName(p.displayName);
    setEducation(p.education);
    setInstitution(p.institution === "Hidden by student" ? "" : p.institution);
    setCourseBranch(p.courseBranch);
    setAcademicYear(p.academicYear);
    setCity(p.city);
    setBio(p.bio);
    setTechnicalSkills(p.technicalSkills);
    setNonTechnicalSkills(p.nonTechnicalSkills);
    setExperienceLevel(p.experienceLevel);
    setPreferredTeamSize(p.preferredTeamSize);
    setCategoriesText(p.preferredCategories.join(", "));
    setAvailableHoursPerWeek(p.availableHoursPerWeek || 10);
    setPreferredWorkingDays(p.preferredWorkingDays);
    setCollaborationMode(p.collaborationMode);
    setCommunicationLanguage(p.communicationLanguage);
    setLeadershipPreference(p.leadershipPreference);
    setRolesText(p.preferredRoles.join(", "));
    setCareerGoalTitle(p.careerGoalTitle);
    setLearningObjectivesText(p.learningObjectives.join(", "));
    setGithubUrl(p.githubUrl);
    setLinkedinUrl(p.linkedinUrl);
    setSeekingTeam(p.seekingTeam);
    setVisibility(p.visibilitySettings);
  }, [profileQuery.data]);

  const handleSave = () => {
    updateMutation.mutate({
      studentId: activeStudentId,
      displayName: displayName.trim() || "Student",
      education: education.trim(),
      institution: institution.trim(),
      courseBranch: courseBranch.trim(),
      academicYear: academicYear.trim(),
      city: city.trim(),
      bio: bio.trim(),
      technicalSkills,
      nonTechnicalSkills,
      experienceLevel,
      preferredTeamSize,
      preferredCategories: categoriesText
        .split(",")
        .map(s => s.trim())
        .filter(Boolean),
      availableHoursPerWeek: Number(availableHoursPerWeek) || 8,
      preferredWorkingDays,
      collaborationMode,
      communicationLanguage: communicationLanguage.trim() || "English",
      leadershipPreference,
      preferredRoles: rolesText
        .split(",")
        .map(s => s.trim())
        .filter(Boolean),
      careerGoalTitle: careerGoalTitle.trim(),
      learningObjectives: learningObjectivesText
        .split(",")
        .map(s => s.trim())
        .filter(Boolean),
      githubUrl: githubUrl.trim(),
      linkedinUrl: linkedinUrl.trim(),
      seekingTeam,
      visibilitySettings: visibility,
    });
  };

  const addTechSkill = () => {
    if (!newSkillName.trim()) return;
    setTechnicalSkills(prev => [
      ...prev,
      {
        name: newSkillName.trim(),
        category: newSkillCategory,
        level: newSkillLevel,
        selfReported: true,
      },
    ]);
    setNewSkillName("");
  };

  const addNonTechSkill = () => {
    if (!newNonTechName.trim()) return;
    setNonTechnicalSkills(prev => [
      ...prev,
      { name: newNonTechName.trim(), level: newNonTechLevel },
    ]);
    setNewNonTechName("");
  };

  const toggleDay = (day: string) => {
    setPreferredWorkingDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  return (
    <div className="max-w-7xl mx-auto">
      <TeamlyHeaderBar
        title="Collaboration Profile & Privacy"
        subtitle="Extends your CareerizOS identity with self-reported collaboration skills, weekly availability, preferred roles, and strict privacy controls."
        actions={
          <Button
            size="sm"
            className="h-8 gap-1.5 bg-[var(--teamly)] text-[var(--teamly-foreground)]"
            disabled={updateMutation.isPending}
            onClick={handleSave}
          >
            {updateMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Save Profile
          </Button>
        }
      />

      {profileQuery.isLoading ? (
        <div className="flex min-h-[35vh] items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--teamly)]" />
          Loading profile...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left & Center Form */}
          <div className="lg:col-span-2 space-y-5">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Basic Information & Career Alignment</CardTitle>
                <CardDescription className="text-xs">
                  Private email and phone numbers are never shown to other students or AI prompts.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <Label className="text-xs">Display Name</Label>
                  <Input value={displayName} onChange={e => setDisplayName(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Education Level</Label>
                  <Input value={education} onChange={e => setEducation(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Institution / College</Label>
                  <Input value={institution} onChange={e => setInstitution(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Course / Branch</Label>
                  <Input value={courseBranch} onChange={e => setCourseBranch(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Academic Year</Label>
                  <Input value={academicYear} onChange={e => setAcademicYear(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">City (optional, privacy-controlled)</Label>
                  <Input value={city} onChange={e => setCity(e.target.value)} />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs">Target Career Goal (linked with CareerizOS)</Label>
                  <Input value={careerGoalTitle} onChange={e => setCareerGoalTitle(e.target.value)} />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs">Short Collaboration Bio</Label>
                  <Textarea rows={3} value={bio} onChange={e => setBio(e.target.value)} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">Technical & Non-Technical Skills</CardTitle>
                    <CardDescription className="text-xs">
                      All skill proficiency levels are explicitly labeled as self-reported (never auto-verified).
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="text-[10px]">
                    Self-Reported
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {technicalSkills.map((sk, idx) => (
                    <div
                      key={`${sk.name}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2.5 py-1 text-xs"
                    >
                      <span className="font-medium">{sk.name}</span>
                      <Badge variant="secondary" className="text-[10px]">
                        {sk.level}
                      </Badge>
                      <button
                        type="button"
                        aria-label={`Remove ${sk.name}`}
                        onClick={() =>
                          setTechnicalSkills(prev => prev.filter((_, i) => i !== idx))
                        }
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <Input
                    placeholder="Add technical skill (e.g. Docker)"
                    value={newSkillName}
                    onChange={e => setNewSkillName(e.target.value)}
                    className="sm:col-span-2 h-8 text-xs"
                  />
                  <select
                    aria-label="Technical skill category"
                    value={newSkillCategory}
                    onChange={e =>
                      setNewSkillCategory(e.target.value as TechnicalSkill["category"])
                    }
                    className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                  >
                    {SKILL_CATEGORIES.map(c => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <div className="flex gap-1.5">
                    <select
                      aria-label="Technical skill proficiency level"
                      value={newSkillLevel}
                      onChange={e =>
                        setNewSkillLevel(e.target.value as TechnicalSkill["level"])
                      }
                      className="h-8 flex-1 rounded-md border border-input bg-background px-2 text-xs"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                    <Button type="button" size="sm" variant="outline" className="h-8 px-2" aria-label="Add technical skill" onClick={addTechSkill}>
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="pt-3 border-t border-border/60 space-y-2.5">
                  <Label className="text-xs font-semibold">Non-Technical & Collaboration Skills</Label>
                  <div className="flex flex-wrap gap-2">
                    {nonTechnicalSkills.map((sk, idx) => (
                      <div
                        key={`${sk.name}-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-xs"
                      >
                        <span>{sk.name}</span>
                        <Badge variant="outline" className="text-[10px]">
                          {sk.level}
                        </Badge>
                        <button
                          type="button"
                          aria-label={`Remove ${sk.name}`}
                          onClick={() =>
                            setNonTechnicalSkills(prev => prev.filter((_, i) => i !== idx))
                          }
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g., Leadership, Research, Documentation"
                      value={newNonTechName}
                      onChange={e => setNewNonTechName(e.target.value)}
                      className="h-8 text-xs flex-1"
                    />
                    <select
                      aria-label="Non-technical skill proficiency level"
                      value={newNonTechLevel}
                      onChange={e =>
                        setNewNonTechLevel(e.target.value as NonTechnicalSkill["level"])
                      }
                      className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                    <Button type="button" size="sm" variant="outline" className="h-8 px-2.5" aria-label="Add non-technical skill" onClick={addNonTechSkill}>
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Collaboration Preferences & Portfolio Links</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <Label className="text-xs">Experience Level</Label>
                  <select
                    aria-label="Experience level"
                    value={experienceLevel}
                    onChange={e =>
                      setExperienceLevel(e.target.value as "Beginner" | "Intermediate" | "Advanced")
                    }
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Collaboration Mode</Label>
                  <select
                    aria-label="Collaboration mode"
                    value={collaborationMode}
                    onChange={e =>
                      setCollaborationMode(e.target.value as "Remote" | "Offline" | "Hybrid")
                    }
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="Remote">Remote</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Offline">Offline</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Available Hours / Week</Label>
                  <Input
                    type="number"
                    min={1}
                    max={50}
                    value={availableHoursPerWeek}
                    onChange={e => setAvailableHoursPerWeek(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Leadership Preference</Label>
                  <select
                    aria-label="Leadership preference"
                    value={leadershipPreference}
                    onChange={e =>
                      setLeadershipPreference(
                        e.target.value as "Lead" | "Co-Lead" | "Contributor" | "Flexible"
                      )
                    }
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="Lead">Lead</option>
                    <option value="Co-Lead">Co-Lead</option>
                    <option value="Contributor">Contributor</option>
                    <option value="Flexible">Flexible</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Preferred Team Size</Label>
                  <Input value={preferredTeamSize} onChange={e => setPreferredTeamSize(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Communication Language</Label>
                  <Input
                    value={communicationLanguage}
                    onChange={e => setCommunicationLanguage(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs">Preferred Working Days</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {WORKING_DAYS.map(day => {
                      const selected = preferredWorkingDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleDay(day)}
                          className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                            selected
                              ? "border-[var(--teamly)] bg-[var(--teamly)] text-[var(--teamly-foreground)]"
                              : "border-border bg-card text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs">Preferred Roles (comma-separated)</Label>
                  <Input value={rolesText} onChange={e => setRolesText(e.target.value)} />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs">Preferred Project Categories (comma-separated)</Label>
                  <Input value={categoriesText} onChange={e => setCategoriesText(e.target.value)} />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs">Learning Objectives (comma-separated)</Label>
                  <Input
                    value={learningObjectivesText}
                    onChange={e => setLearningObjectivesText(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">GitHub Profile URL</Label>
                  <Input value={githubUrl} onChange={e => setGithubUrl(e.target.value)} placeholder="https://github.com/..." />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">LinkedIn Profile URL</Label>
                  <Input value={linkedinUrl} onChange={e => setLinkedinUrl(e.target.value)} placeholder="https://linkedin.com/in/..." />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Privacy Controls + Live Public Preview */}
          <div className="space-y-5">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Lock className="h-4 w-4 text-[var(--teamly)]" />
                  Privacy & Discovery Controls
                </CardTitle>
                <CardDescription className="text-xs">
                  Enforced server-side before profiles are returned in discovery or AI matching.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3.5">
                {[
                  {
                    label: "Seeking a Team",
                    desc: "Highlight your profile as actively open to invites",
                    checked: seekingTeam,
                    onChange: setSeekingTeam,
                  },
                  {
                    label: "Discoverable in People Directory",
                    desc: "Allow peers to find you in Discover People",
                    checked: visibility.discoverable,
                    onChange: (v: boolean) => setVisibility(prev => ({ ...prev, discoverable: v })),
                  },
                  {
                    label: "Show Institution / College",
                    desc: "Display college name on public card",
                    checked: visibility.showInstitution,
                    onChange: (v: boolean) => setVisibility(prev => ({ ...prev, showInstitution: v })),
                  },
                  {
                    label: "Show City",
                    desc: "Display city for offline/hybrid matches",
                    checked: visibility.showCity,
                    onChange: (v: boolean) => setVisibility(prev => ({ ...prev, showCity: v })),
                  },
                  {
                    label: "Show Weekly Availability",
                    desc: "Display hours/week & preferred working days",
                    checked: visibility.showAvailability,
                    onChange: (v: boolean) => setVisibility(prev => ({ ...prev, showAvailability: v })),
                  },
                  {
                    label: "Show Portfolio Links",
                    desc: "Share GitHub & LinkedIn URLs on your card",
                    checked: visibility.showPortfolioLinks,
                    onChange: (v: boolean) =>
                      setVisibility(prev => ({ ...prev, showPortfolioLinks: v })),
                  },
                ].map(item => (
                  <div key={item.label} className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-medium">{item.label}</div>
                      <div className="text-[11px] text-muted-foreground">{item.desc}</div>
                    </div>
                    <Switch checked={item.checked} onCheckedChange={item.onChange} />
                  </div>
                ))}

                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2.5 text-[11px] text-muted-foreground flex items-start gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    Personal email & phone numbers are stripped at the API layer and never sent to other students or AI services.
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-1.5">
                  <Eye className="h-4 w-4 text-[var(--teamly)]" />
                  Public Discovery Card Preview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                <div>
                  <div className="font-semibold text-sm">{displayName || "Student"}</div>
                  <div className="text-muted-foreground">
                    {education}
                    {visibility.showInstitution && institution ? ` · ${institution}` : ""}
                    {visibility.showCity && city ? ` · ${city}` : ""}
                  </div>
                </div>
                <p className="text-muted-foreground leading-relaxed">{bio}</p>
                <div className="flex flex-wrap gap-1">
                  {technicalSkills.slice(0, 5).map((s, i) => (
                    <Badge key={i} variant="secondary" className="text-[10px]">
                      {s.name} ({s.level})
                    </Badge>
                  ))}
                </div>
                {visibility.showAvailability && (
                  <div className="text-[11px] text-muted-foreground">
                    Availability: {availableHoursPerWeek} hrs/wk · {collaborationMode}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
