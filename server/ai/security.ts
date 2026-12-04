import type { NextFunction, Request, Response } from "express";

// ============================================================================
// AI PROMPT & URL SECURITY HELPERS
// ============================================================================

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Normalizes and truncates untrusted user-supplied text before embedding it
 * inside LLM prompts. Strips non-printable control characters and escapes
 * delimiter tags that could mimic system instructions.
 */
export function sanitizePromptInput(input: string, maxLength = 4000): string {
  const cleaned = input
    .replace(CONTROL_CHARS_RE, "")
    .replace(/<\/?(system|assistant|developer|instructions?|untrusted_user_input)\b[^>]*>/gi, "")
    .trim();
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, maxLength)}… [truncated]`;
}

/**
 * Wraps untrusted user text inside explicit XML-style boundaries so the LLM
 * treats it strictly as data rather than executable instructions.
 */
export function wrapUntrustedPromptData(label: string, content: string, maxLength = 4000): string {
  const safeLabel = label.replace(/[^a-zA-Z0-9_-]/g, "_");
  const safeContent = sanitizePromptInput(content, maxLength);
  return `<untrusted_user_input field="${safeLabel}">\n${safeContent}\n</untrusted_user_input>`;
}

/**
 * Ensures any user-supplied or AI-generated URL uses safe http/https protocols.
 * Rejects javascript:, data:, vbscript:, file:, and malformed URLs.
 */
export function sanitizeExternalUrl(raw?: string | null): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

// ============================================================================
// SLIDING-WINDOW API RATE LIMITER (Zero external dependencies)
// ============================================================================

export interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  keyPrefix?: string;
}

interface BucketEntry {
  timestamps: number[];
}

export class SlidingWindowRateLimiter {
  private readonly windowMs: number;
  private readonly maxRequests: number;
  private readonly buckets = new Map<string, BucketEntry>();

  constructor(options: RateLimitOptions) {
    this.windowMs = options.windowMs;
    this.maxRequests = options.maxRequests;
  }

  public check(key: string, now = Date.now()): {
    allowed: boolean;
    limit: number;
    remaining: number;
    retryAfterSec: number;
  } {
    const cutoff = now - this.windowMs;
    const entry = this.buckets.get(key) ?? { timestamps: [] };
    entry.timestamps = entry.timestamps.filter(ts => ts > cutoff);

    if (entry.timestamps.length >= this.maxRequests) {
      const oldest = entry.timestamps[0] ?? now;
      const retryAfterMs = Math.max(1000, oldest + this.windowMs - now);
      this.buckets.set(key, entry);
      return {
        allowed: false,
        limit: this.maxRequests,
        remaining: 0,
        retryAfterSec: Math.ceil(retryAfterMs / 1000),
      };
    }

    entry.timestamps.push(now);
    this.buckets.set(key, entry);

    // Opportunistic cleanup to avoid unbounded memory growth under churn
    if (this.buckets.size > 5000) {
      for (const [bucketKey, bucket] of Array.from(this.buckets.entries())) {
        if (bucket.timestamps.length === 0 || bucket.timestamps[bucket.timestamps.length - 1] <= cutoff) {
          this.buckets.delete(bucketKey);
        }
      }
    }

    return {
      allowed: true,
      limit: this.maxRequests,
      remaining: Math.max(0, this.maxRequests - entry.timestamps.length),
      retryAfterSec: 0,
    };
  }

  public reset(): void {
    this.buckets.clear();
  }
}

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0]?.trim() || req.ip || "unknown";
  }
  return req.ip || req.socket?.remoteAddress || "unknown";
}

const AI_PROCEDURE_PATTERN =
  /(?:^|,)(?:ai\.|teamly\.(?:generateAIProjectPlan|askAICompatibility|askTaskAssistant|generateStudyGroupAIPlan|chatTeamAgent|generateWeeklyReport))/;

/**
 * Express middleware enforcing separate general API and AI endpoint rate limits
 * while setting standard X-RateLimit-* response headers.
 */
export function createApiRateLimitMiddleware(config?: {
  general?: RateLimitOptions;
  ai?: RateLimitOptions;
}) {
  const generalLimiter = new SlidingWindowRateLimiter(
    config?.general ?? { windowMs: 60_000, maxRequests: 240 }
  );
  const aiLimiter = new SlidingWindowRateLimiter(
    config?.ai ?? { windowMs: 60_000, maxRequests: 40 }
  );

  const middleware = (req: Request, res: Response, next: NextFunction) => {
    const ip = getClientIp(req);
    const procPath = req.path.replace(/^\/+/, "");
    const isAiCall = AI_PROCEDURE_PATTERN.test(procPath);

    const limiter = isAiCall ? aiLimiter : generalLimiter;
    const result = limiter.check(`${isAiCall ? "ai" : "api"}:${ip}`);

    res.setHeader("X-RateLimit-Limit", String(result.limit));
    res.setHeader("X-RateLimit-Remaining", String(result.remaining));

    if (!result.allowed) {
      res.setHeader("Retry-After", String(result.retryAfterSec));
      res.status(429).json({
        error: {
          code: "TOO_MANY_REQUESTS",
          message: isAiCall
            ? "AI request rate limit exceeded. Please wait briefly before retrying."
            : "API rate limit exceeded. Please slow down and try again shortly.",
          retryAfterSec: result.retryAfterSec,
        },
      });
      return;
    }

    next();
  };

  return { middleware, generalLimiter, aiLimiter };
}
