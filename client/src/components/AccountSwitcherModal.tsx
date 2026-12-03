import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EDUCATION_STAGE_LABELS, type EducationStage } from "@shared/careeros";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { Lock, UserPlus } from "lucide-react";

const AVATAR_SWATCHES = [
  "#2554D9",
  "#0E9F6E",
  "#7C3AED",
  "#0284C7",
  "#D97706",
  "#DC2626",
  "#0F766E",
];

export function CreateAccountDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { createAccount } = useCareerOS();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [handle, setHandle] = useState("");
  const [stage, setStage] = useState<EducationStage>("undergrad_2nd_year");
  const [institution, setInstitution] = useState("");
  const [goalTitle, setGoalTitle] = useState("");
  const [interestsRaw, setInterestsRaw] = useState("");
  const [pin, setPin] = useState("");
  const [avatarColor, setAvatarColor] = useState(AVATAR_SWATCHES[0]);
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter a student name.");
      return;
    }
    if (!email.trim()) {
      setError("Please enter an email or handle.");
      return;
    }
    const resolvedHandle =
      handle.trim() ||
      `@${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_")}`;

    createAccount({
      name: name.trim(),
      email: email.trim(),
      handle: resolvedHandle,
      stage,
      institution: institution.trim() || undefined,
      goalTitle: goalTitle.trim() || undefined,
      pin: pin.trim() || undefined,
      avatarColor,
      interests: interestsRaw
        .split(",")
        .map(s => s.trim())
        .filter(Boolean),
    });

    setName("");
    setEmail("");
    setHandle("");
    setInstitution("");
    setGoalTitle("");
    setInterestsRaw("");
    setPin("");
    setError("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" />
            Create New Student Account
          </DialogTitle>
          <DialogDescription>
            Creates an independent CareerOS workspace stored locally in your browser with its own roadmap, skills, projects, and AI companion memory.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="new-acc-name">Full Name *</Label>
              <Input
                id="new-acc-name"
                placeholder="e.g., Meera Nair"
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-acc-handle">Handle</Label>
              <Input
                id="new-acc-handle"
                placeholder="@meera_dev"
                value={handle}
                onChange={e => setHandle(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="new-acc-email">Email *</Label>
              <Input
                id="new-acc-email"
                type="email"
                placeholder="meera@college.edu"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Education Stage *</Label>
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="new-acc-inst">School / University</Label>
              <Input
                id="new-acc-inst"
                placeholder="e.g., VIT Vellore / DPS"
                value={institution}
                onChange={e => setInstitution(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-acc-goal">Target Career Goal</Label>
              <Input
                id="new-acc-goal"
                placeholder="e.g., Data Scientist / SWE"
                value={goalTitle}
                onChange={e => setGoalTitle(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="new-acc-int">Interests (comma-separated)</Label>
              <Input
                id="new-acc-int"
                placeholder="AI, Web Dev, FinTech"
                value={interestsRaw}
                onChange={e => setInterestsRaw(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-acc-pin" className="flex items-center gap-1">
                <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                Optional Switch PIN
              </Label>
              <Input
                id="new-acc-pin"
                type="password"
                maxLength={8}
                placeholder="Leave empty for 1-click switch"
                value={pin}
                onChange={e => setPin(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Avatar Color</Label>
            <div className="flex items-center gap-2">
              {AVATAR_SWATCHES.map(hex => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setAvatarColor(hex)}
                  className={`h-7 w-7 rounded-lg transition-transform ${
                    avatarColor === hex ? "ring-2 ring-offset-2 ring-primary scale-105" : "opacity-80 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Select color ${hex}`}
                />
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-destructive font-medium">{error}</p>}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Create &amp; Open Workspace</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function PinUnlockDialog({
  accountName,
  expectedPin,
  open,
  onOpenChange,
  onUnlocked,
}: {
  accountName: string;
  expectedPin: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUnlocked: () => void;
}) {
  const [entered, setEntered] = useState("");
  const [err, setErr] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (entered.trim() === expectedPin.trim()) {
      setEntered("");
      setErr("");
      onUnlocked();
      onOpenChange(false);
    } else {
      setErr("Incorrect PIN. Try again or reset in Account Manager.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-primary" />
            Unlock {accountName}
          </DialogTitle>
          <DialogDescription>
            This custom account has an optional PIN enabled.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <Input
            type="password"
            placeholder="Enter PIN"
            value={entered}
            onChange={e => setEntered(e.target.value)}
            autoFocus
          />
          {err && <p className="text-xs text-destructive">{err}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Unlock Workspace</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
