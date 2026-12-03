import React from "react";
import { Cpu, ShieldCheck, Sparkles } from "lucide-react";

export function CareerOSLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.75" strokeOpacity="0.45" />
          <path
            d="M12 3.5V6.2M12 17.8V20.5M3.5 12H6.2M17.8 12H20.5"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeOpacity="0.7"
          />
          <path
            d="M15.8 8.2L13.3 13.3L8.2 15.8L10.7 10.7L15.8 8.2Z"
            fill="currentColor"
          />
          <circle cx="12" cy="12" r="1.4" fill="var(--primary)" />
        </svg>
      </div>
      {!compact && (
        <div className="flex items-baseline gap-1 leading-none">
          <span className="font-bold tracking-tight text-base text-foreground" style={{ fontFamily: "var(--font-display)" }}>
            Career
          </span>
          <span className="font-telemetry text-[11px] font-bold px-1.5 py-0.5 rounded bg-primary/12 text-primary border border-primary/20">
            OS
          </span>
        </div>
      )}
    </div>
  );
}

export function ReadinessRing({
  score,
  size = 120,
  strokeWidth = 10,
  label = "Readiness",
}: {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const toneColor =
    clamped >= 78
      ? "text-emerald-600 dark:text-emerald-400"
      : clamped >= 55
        ? "text-primary"
        : "text-amber-600 dark:text-amber-400";

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={`${toneColor} transition-all duration-500 ease-out`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-telemetry text-2xl font-bold leading-none text-foreground">
          {clamped}%
        </span>
        <span className="mt-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
      </div>
    </div>
  );
}

export function ProviderBadge({ provider, latencyMs }: { provider?: string; latencyMs?: number }) {
  if (!provider) return null;
  const isFallback = provider.includes("fallback") || provider.includes("careeros-grounded");
  const isUserGemini = provider === "user_gemini" || provider === "env_gemini";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
        isFallback
          ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
          : isUserGemini
            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            : "border-primary/25 bg-primary/10 text-primary"
      }`}
    >
      {isFallback ? (
        <ShieldCheck className="h-3 w-3" />
      ) : isUserGemini ? (
        <Sparkles className="h-3 w-3" />
      ) : (
        <Cpu className="h-3 w-3" />
      )}
      <span>
        {isUserGemini
          ? "Gemini API (Live)"
          : isFallback
            ? "Grounded Fallback"
            : "Live AI (Grounded)"}
      </span>
      {typeof latencyMs === "number" && (
        <span className="font-telemetry opacity-75">{latencyMs}ms</span>
      )}
    </span>
  );
}

export function AccountAvatar({
  name,
  color,
  size = "md",
}: {
  name: string;
  color: string;
  size?: "sm" | "md" | "lg";
}) {
  const initials = name
    .split(" ")
    .map(w => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const dims =
    size === "sm"
      ? "h-7 w-7 text-[11px]"
      : size === "lg"
        ? "h-12 w-12 text-base"
        : "h-8 w-8 text-xs";

  return (
    <div
      className={`${dims} shrink-0 rounded-lg font-semibold text-white flex items-center justify-center shadow-xs select-none`}
      style={{ backgroundColor: color || "#2554D9" }}
    >
      {initials || "ST"}
    </div>
  );
}
