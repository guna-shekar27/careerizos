import React, { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { MatchExplanation } from "@shared/teamly";
import { ChevronDown, ChevronUp, Info } from "lucide-react";

const MATCH_TYPE_LABELS: Record<MatchExplanation["matchType"], string> = {
  complementary_fit: "Complementary Role Fit",
  direct_skill_match: "Direct Skill Match",
  learning_stretch: "Learning Growth Match",
  availability_aligned: "Schedule Aligned",
};

export function MatchScoreCard({
  match,
  compact = false,
}: {
  match: MatchExplanation;
  compact?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  const scoreTone =
    match.compatibilityScore >= 80
      ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
      : match.compatibilityScore >= 65
        ? "bg-[var(--teamly-muted)] text-[var(--teamly)] border-[var(--teamly)]/30"
        : "bg-muted text-muted-foreground border-border";

  return (
    <div className="rounded-lg border border-border/80 bg-muted/30 p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`font-telemetry inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-bold ${scoreTone}`}
          >
            {match.compatibilityScore}% Match
          </span>
          <Badge variant="secondary" className="text-[11px] font-medium">
            {MATCH_TYPE_LABELS[match.matchType]}
          </Badge>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-6 px-1.5 text-[11px] text-muted-foreground"
          onClick={() => setExpanded(prev => !prev)}
        >
          {expanded ? (
            <>
              Hide math <ChevronUp className="ml-1 h-3 w-3" />
            </>
          ) : (
            <>
              Why? <ChevronDown className="ml-1 h-3 w-3" />
            </>
          )}
        </Button>
      </div>

      <p className="text-xs text-foreground/90 leading-relaxed">{match.reason}</p>

      {!compact && match.complementarySkills.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground mr-1">
            Adds:
          </span>
          {match.complementarySkills.slice(0, 4).map(skill => (
            <Badge
              key={skill}
              variant="outline"
              className="text-[10px] border-[var(--teamly)]/35 text-[var(--teamly)]"
            >
              +{skill}
            </Badge>
          ))}
        </div>
      )}

      {expanded && (
        <div className="pt-2 border-t border-border/70 space-y-2 text-[11px]">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {[
              { label: "Required Skills (30%)", val: match.breakdown.requiredSkillPct },
              { label: "Complementary Role (20%)", val: match.breakdown.complementaryRolePct },
              { label: "Interests (15%)", val: match.breakdown.interestAlignmentPct },
              { label: "Availability (15%)", val: match.breakdown.availabilityPct },
              { label: "Experience (10%)", val: match.breakdown.experiencePct },
              { label: "Learning Goals (10%)", val: match.breakdown.learningGoalPct },
            ].map(item => (
              <div key={item.label} className="rounded bg-card px-2 py-1.5 border border-border/60">
                <div className="text-[10px] text-muted-foreground truncate">{item.label}</div>
                <div className="font-telemetry font-semibold text-foreground">{item.val}%</div>
              </div>
            ))}
          </div>

          {match.limitations.length > 0 && (
            <div className="text-muted-foreground space-y-0.5">
              <div className="font-medium text-foreground/80">Limitations & Notes:</div>
              {match.limitations.map((lim, i) => (
                <div key={i}>• {lim}</div>
              ))}
            </div>
          )}

          <div className="flex items-start gap-1.5 text-[10px] text-muted-foreground bg-card/80 rounded p-2 border border-border/50">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[var(--teamly)]" />
            <span>{match.heuristicNotice}</span>
          </div>
        </div>
      )}
    </div>
  );
}
