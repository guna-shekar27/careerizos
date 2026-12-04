import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import superjson from "superjson";

const BASE_URL = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";

async function trpcQuery<T>(procedure: string, input?: unknown): Promise<T> {
  const qs =
    input !== undefined
      ? `?input=${encodeURIComponent(JSON.stringify(superjson.serialize(input)))}`
      : "";
  const res = await fetch(`${BASE_URL}/api/trpc/${procedure}${qs}`);
  expect(res.ok, `tRPC query ${procedure} failed with HTTP ${res.status}`).toBe(true);
  const body = (await res.json()) as { result: { data: unknown } };
  return superjson.deserialize(body.result.data as Parameters<typeof superjson.deserialize>[0]) as T;
}

describe("Live Server HTTP Security Headers, Error Hygiene & E2E Journeys A–F", () => {
  it("Journey A: /api/health returns 200 with hardened Preview-safe security headers", async () => {
    const res = await fetch(`${BASE_URL}/api/health`);
    expect(res.status).toBe(200);
    const json = (await res.json()) as { status: string };
    expect(json.status).toBe("ok");

    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(res.headers.get("permissions-policy")).toContain("camera=()");
    expect(res.headers.get("x-powered-by")).toBeNull();
    // Must remain iframe-embeddable for live Preview
    expect(res.headers.get("x-frame-options")).toBeNull();
  });

  it("Journey B: Malformed JSON payloads return clean 400 JSON without stack traces", async () => {
    const res = await fetch(`${BASE_URL}/api/trpc/ai.diagnostics`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad-json",
    });
    expect(res.status).toBe(400);
    const text = await res.text();
    expect(text).not.toContain("at Function");
    expect(text).not.toContain("/home/ubuntu");
  });

  it("Journey C: Rate-limit headers are emitted on live /api/trpc calls", async () => {
    const res = await fetch(`${BASE_URL}/api/trpc/ai.diagnostics`);
    expect(res.status).toBe(200);
    expect(Number(res.headers.get("x-ratelimit-limit"))).toBeGreaterThan(0);
    expect(Number(res.headers.get("x-ratelimit-remaining"))).toBeGreaterThanOrEqual(0);
  });

  it("Journey D: CareerOS AI diagnostics & SPA routes return 200 HTML shell", async () => {
    const diag = await trpcQuery<{
      serverStatus: string;
      securityChecks: { zeroLoginWall: boolean; hardcodedSecrets: boolean };
    }>("ai.diagnostics");
    expect(diag.serverStatus).toBe("ok");
    expect(diag.securityChecks.zeroLoginWall).toBe(true);
    expect(diag.securityChecks.hardcodedSecrets).toBe(false);

    for (const route of ["/", "/discover", "/roadmap", "/teamly", "/teamly/workspace", "/teamly/agent"]) {
      const pageRes = await fetch(`${BASE_URL}${route}`);
      expect(pageRes.status, `Route ${route} failed`).toBe(200);
      const html = await pageRes.text();
      expect(html).toContain("<div id=\"root\">");
    }
  });

  it("Journey E: Teamly Demo Mode Discovery, Teams, Workspace, Hackathons & Learning work over live HTTP", async () => {
    const overview = await trpcQuery<{
      viewerProfile: { displayName: string; isDemo: boolean } | null;
      myTeams: Array<{ id: string; name: string }>;
      myProjects: Array<{ id: string; name: string }>;
    }>("teamly.getOverview", { studentId: "demo-aarav" });

    expect(overview.viewerProfile?.isDemo).toBe(true);
    expect(overview.myTeams.some(t => t.name === "AI Innovators")).toBe(true);

    const people = await trpcQuery<Array<Record<string, unknown>>>("teamly.discoverPeople", {
      viewerStudentId: "demo-aarav",
    });
    expect(people.length).toBeGreaterThanOrEqual(4);
    for (const entry of people) {
      const profile = entry.profile as Record<string, unknown>;
      expect("privateEmail" in profile).toBe(false);
      expect("privatePhone" in profile).toBe(false);
    }

    const hackathons = await trpcQuery<Array<{ id: string; name: string }>>(
      "teamly.listHackathonTeams",
      { viewerStudentId: "demo-aarav" }
    );
    expect(hackathons.length).toBeGreaterThanOrEqual(1);

    const studyGroups = await trpcQuery<Array<{ id: string; name: string }>>(
      "teamly.listStudyGroups",
      { viewerStudentId: "demo-aarav" }
    );
    expect(studyGroups.length).toBeGreaterThanOrEqual(1);
  }, 15000);

  it("Journey F: Teamly Contributions, Messages & AI Agent History operate cleanly over live HTTP", async () => {
    const contrib = await trpcQuery<{
      teamSummary: { memberBreakdown: Array<{ displayName: string }> };
      achievements: unknown[];
    }>("teamly.getContributionIntelligence", {
      studentId: "demo-aarav",
      teamId: "team-ai-innovators",
    });
    expect(contrib.teamSummary.memberBreakdown.length).toBeGreaterThanOrEqual(4);

    const msgData = await trpcQuery<{ channels: Array<{ id: string; name: string }> }>(
      "teamly.getTeamMessages",
      {
        teamId: "team-ai-innovators",
        viewerStudentId: "demo-aarav",
      }
    );
    expect(msgData.channels.length).toBeGreaterThanOrEqual(1);

    const agentState = await trpcQuery<{ messages: unknown[] }>("teamly.getTeamAgentState", {
      teamId: "team-ai-innovators",
      viewerStudentId: "demo-aarav",
    });
    expect(Array.isArray(agentState.messages)).toBe(true);
  }, 15000);

  it("Production build guard: emitted dist/public/assets JS chunks contain zero circular static imports", () => {
    const assetsDir = path.resolve(import.meta.dirname, "..", "dist", "public", "assets");
    if (!fs.existsSync(assetsDir)) return;

    const jsFiles = fs.readdirSync(assetsDir).filter(f => f.endsWith(".js"));
    const graph = new Map<string, string[]>();
    for (const file of jsFiles) {
      const src = fs.readFileSync(path.join(assetsDir, file), "utf8");
      const deps = Array.from(src.matchAll(/import[^;\n]*from\s*"\.\/([^"]+\.js)"/g)).map(m => m[1]);
      graph.set(file, Array.from(new Set(deps)));
    }

    const visited = new Set<string>();
    const stack = new Set<string>();
    const cycles: string[] = [];

    const dfs = (node: string, trail: string[]) => {
      visited.add(node);
      stack.add(node);
      for (const dep of graph.get(node) ?? []) {
        if (stack.has(dep)) {
          cycles.push(`${[...trail, node, dep].join(" -> ")}`);
        } else if (!visited.has(dep) && graph.has(dep)) {
          dfs(dep, [...trail, node]);
        }
      }
      stack.delete(node);
    };

    for (const file of jsFiles) {
      if (!visited.has(file)) dfs(file, []);
    }

    expect(cycles, `Circular JS chunk imports detected: ${cycles.join("; ")}`).toEqual([]);
  });
});
