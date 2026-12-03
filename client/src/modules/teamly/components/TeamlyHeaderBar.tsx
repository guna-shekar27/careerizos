import React from "react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCareerOS } from "@/contexts/CareerOSContext";
import { DEMO_PERSONAS, useTeamly } from "@/modules/teamly/context/TeamlyContext";
import { Check, ChevronDown, FlaskConical, Sparkles, UserCheck, Users } from "lucide-react";

interface TeamlyHeaderBarProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export function TeamlyHeaderBar({ title, subtitle, actions }: TeamlyHeaderBarProps) {
  const { activeAccount } = useCareerOS();
  const {
    activeStudentId,
    isDemoMode,
    activePersonaName,
    activePersonaRole,
    setDemoPersona,
    useCareerOSAccount,
  } = useTeamly();

  return (
    <div className="mb-6 rounded-xl border border-border bg-card p-4 sm:p-5 shadow-xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--teamly-muted)] px-2 py-0.5 text-[11px] font-semibold text-[var(--teamly)]">
              <Users className="h-3.5 w-3.5" />
              TEAMLY
            </span>
            <span className="text-[11px] text-muted-foreground hidden sm:inline">
              Find your people. Build together. Grow together.
            </span>
            {isDemoMode && (
              <Badge
                variant="outline"
                className="border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[10px] gap-1"
              >
                <FlaskConical className="h-3 w-3" />
                Demo Mode · Seeded Data
              </Badge>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs border-[var(--teamly)]/30"
              >
                <UserCheck className="h-3.5 w-3.5 text-[var(--teamly)]" />
                <span className="max-w-[140px] truncate font-medium">
                  {activePersonaName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel className="text-xs">
                Active Teamly Identity
                <div className="text-[11px] font-normal text-muted-foreground mt-0.5">
                  {activePersonaRole}
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">
                Demo Mode Personas (AI Innovators)
              </DropdownMenuLabel>
              {DEMO_PERSONAS.map(p => (
                <DropdownMenuItem
                  key={p.studentId}
                  onClick={() => setDemoPersona(p.studentId)}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: p.avatarColor }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">{p.name}</div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        {p.roleLabel}
                      </div>
                    </div>
                  </div>
                  {activeStudentId === p.studentId && (
                    <Check className="h-3.5 w-3.5 text-[var(--teamly)] shrink-0" />
                  )}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">
                Linked CareerizOS Workspace Account
              </DropdownMenuLabel>
              <DropdownMenuItem
                onClick={useCareerOSAccount}
                className="flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-medium truncate">{activeAccount.name}</div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      {activeAccount.activeCareerGoal.title}
                    </div>
                  </div>
                </div>
                {!isDemoMode && (
                  <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                )}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Link href="/teamly/profile">
            <Button variant="outline" size="sm" className="h-8 text-xs">
              My Collab Profile
            </Button>
          </Link>

          {actions}
        </div>
      </div>
    </div>
  );
}
