import {
  AccountProfileSchema,
  WORKSPACE_SCHEMA_VERSION,
  WORKSPACE_STORAGE_KEY,
  WorkspaceStateSchema,
  type AccountProfile,
  type WorkspaceState,
} from "@shared/careeros";
import { createSeedAccounts } from "@/data/seedAccounts";

export function createDefaultWorkspace(recoveryEvent?: {
  reason: string;
  rawPreview?: string;
}): WorkspaceState {
  const accounts = createSeedAccounts();
  // Default immediately to Priya Sharma (2nd-Year Engineering Student) — zero login wall!
  const defaultActive = accounts.find(a => a.presetKey === "undergrad_2nd_year") ?? accounts[0];
  const now = new Date().toISOString();

  return {
    schemaVersion: WORKSPACE_SCHEMA_VERSION,
    activeAccountId: defaultActive.id,
    guestMode: false,
    accounts,
    aiSettings: {
      userGeminiApiKey: "",
      tone: "encouraging_mentor",
      detailLevel: "balanced",
      strictGrounding: true,
      forceFallbackMode: false,
    },
    recoveryLog: recoveryEvent
      ? [{ timestampIso: now, reason: recoveryEvent.reason, rawPreview: recoveryEvent.rawPreview }]
      : [],
    lastSavedIso: now,
  };
}

export interface HydrateResult {
  state: WorkspaceState;
  recovered: boolean;
  recoveryReason?: string;
}

export function hydrateWorkspace(): HydrateResult {
  if (typeof window === "undefined") {
    return { state: createDefaultWorkspace(), recovered: false };
  }

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
  } catch (err) {
    return {
      state: createDefaultWorkspace({
        reason: `Browser storage read unavailable: ${err instanceof Error ? err.message : "unknown"}`,
      }),
      recovered: true,
      recoveryReason: "Browser storage access blocked; running in clean session memory.",
    };
  }

  if (!raw) {
    const fresh = createDefaultWorkspace();
    persistWorkspace(fresh);
    return { state: fresh, recovered: false };
  }

  try {
    const parsed = JSON.parse(raw);
    const validated = WorkspaceStateSchema.safeParse(parsed);
    if (!validated.success) {
      const reason = `Schema validation recovery (${validated.error.issues[0]?.path.join(".") || "root"}: ${validated.error.issues[0]?.message || "invalid"})`;
      const fresh = createDefaultWorkspace({
        reason,
        rawPreview: raw.slice(0, 180),
      });
      persistWorkspace(fresh);
      return { state: fresh, recovered: true, recoveryReason: reason };
    }

    const data = validated.data;
    // Ensure activeAccountId points to a real account
    const activeExists = data.accounts.some(a => a.id === data.activeAccountId);
    if (!activeExists) {
      data.activeAccountId = data.accounts[0].id;
    }
    return { state: data, recovered: false };
  } catch (err) {
    const reason = `Corrupted JSON detected and automatically recovered (${err instanceof Error ? err.message : "parse error"})`;
    const fresh = createDefaultWorkspace({
      reason,
      rawPreview: raw.slice(0, 180),
    });
    persistWorkspace(fresh);
    return { state: fresh, recovered: true, recoveryReason: reason };
  }
}

export function persistWorkspace(state: WorkspaceState): { ok: boolean; error?: string } {
  if (typeof window === "undefined") return { ok: true };
  try {
    const stamped: WorkspaceState = {
      ...state,
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      lastSavedIso: new Date().toISOString(),
    };
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(stamped));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save to localStorage",
    };
  }
}

export function getStorageStats(): {
  key: string;
  schemaVersion: number;
  bytesUsed: number;
  kbUsed: number;
  healthy: boolean;
} {
  if (typeof window === "undefined") {
    return { key: WORKSPACE_STORAGE_KEY, schemaVersion: WORKSPACE_SCHEMA_VERSION, bytesUsed: 0, kbUsed: 0, healthy: true };
  }
  try {
    const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY) ?? "";
    const bytesUsed = new Blob([raw]).size;
    let healthy = false;
    if (raw.length > 0) {
      const parsed = WorkspaceStateSchema.safeParse(JSON.parse(raw));
      healthy = parsed.success;
    }
    return {
      key: WORKSPACE_STORAGE_KEY,
      schemaVersion: WORKSPACE_SCHEMA_VERSION,
      bytesUsed,
      kbUsed: Math.round((bytesUsed / 1024) * 10) / 10,
      healthy,
    };
  } catch {
    return { key: WORKSPACE_STORAGE_KEY, schemaVersion: WORKSPACE_SCHEMA_VERSION, bytesUsed: 0, kbUsed: 0, healthy: false };
  }
}

export function parseImportedJson(rawJson: string):
  | { kind: "workspace"; workspace: WorkspaceState }
  | { kind: "account"; account: AccountProfile }
  | { kind: "error"; error: string } {
  try {
    const parsed = JSON.parse(rawJson);
    const asWorkspace = WorkspaceStateSchema.safeParse(parsed);
    if (asWorkspace.success) {
      return { kind: "workspace", workspace: asWorkspace.data };
    }
    const asAccount = AccountProfileSchema.safeParse(parsed);
    if (asAccount.success) {
      return { kind: "account", account: asAccount.data };
    }
    // Check wrapper `{ exportedAccount: ... }`
    if (parsed && typeof parsed === "object" && "account" in parsed) {
      const inner = AccountProfileSchema.safeParse(parsed.account);
      if (inner.success) {
        return { kind: "account", account: inner.data };
      }
    }
    return {
      kind: "error",
      error: "JSON does not match a valid CareerOS Account or Workspace schema (v1).",
    };
  } catch (err) {
    return {
      kind: "error",
      error: err instanceof Error ? err.message : "Invalid JSON file.",
    };
  }
}

export function triggerJsonDownload(filename: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function triggerTextDownload(filename: string, content: string, mime = "text/markdown") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
