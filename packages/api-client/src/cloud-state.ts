/**
 * Client-side state for cloud mode: the Cloud session token, the Core token cache, the
 * Core⇄Cloud workspace id registry and the "workspace suspended" signal. No network access here.
 */

const CLOUD_TOKEN_STORAGE_KEY = "kmq.cloud.token.v1";

// --- Cloud session token (Bearer JWT issued by the Cloud login/register endpoints) -----------------

let memoryCloudToken: string | null = null;

export function getCloudToken(): string | null {
  if (typeof window === "undefined") return memoryCloudToken;
  // Read the origin storage again so iframe checks see login/logout in other tabs.
  try {
    memoryCloudToken = window.localStorage.getItem(CLOUD_TOKEN_STORAGE_KEY);
  } catch {
    // Storage unavailable: fall back to the in-memory token only.
  }
  return memoryCloudToken;
}

export function setCloudToken(token: string | null): void {
  memoryCloudToken = token;
  if (typeof window === "undefined") return;
  try {
    if (token) window.localStorage.setItem(CLOUD_TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(CLOUD_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

// --- Core ⇄ Cloud workspace id registry ----------------------------------------------------------
// Dashboard workspaces use the Core workspace id as `id` (all operational URLs embed it); the Cloud
// workspace id is needed for billing and for the Core session exchange.

const cloudIdByCoreId = new Map<string, string>();

export function registerCloudWorkspaceIds(
  pairs: ReadonlyArray<{ coreWorkspaceId: string; cloudWorkspaceId: string }>
): void {
  cloudIdByCoreId.clear();
  for (const p of pairs) cloudIdByCoreId.set(p.coreWorkspaceId, p.cloudWorkspaceId);
}

export function getCloudWorkspaceId(coreWorkspaceId: string): string | null {
  return cloudIdByCoreId.get(coreWorkspaceId) ?? null;
}

// --- Core access token cache (in memory only) ------------------------------------------------------

interface CachedCoreToken {
  token: string;
  role?: "OWNER" | "ADMIN" | "MEMBER";
  /** Epoch ms after which the token must be re-exchanged. */
  refreshAt: number;
}

const coreTokens = new Map<string, CachedCoreToken>();
const inFlightExchanges = new Map<string, Promise<string>>();
const EXPIRY_SKEW_MS = 30_000;
const FALLBACK_TTL_MS = 5 * 60_000;

function decodeJwtExpMs(token: string): number | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const exp = (JSON.parse(json) as { exp?: unknown }).exp;
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

export function getCachedCoreToken(coreWorkspaceId: string): string | null {
  const entry = coreTokens.get(coreWorkspaceId);
  if (!entry) return null;
  if (Date.now() >= entry.refreshAt) {
    coreTokens.delete(coreWorkspaceId);
    return null;
  }
  return entry.token;
}

export function getCachedCoreRole(
  coreWorkspaceId: string
): "OWNER" | "ADMIN" | "MEMBER" | null {
  const entry = coreTokens.get(coreWorkspaceId);
  if (!entry) return null;
  if (Date.now() >= entry.refreshAt) {
    coreTokens.delete(coreWorkspaceId);
    return null;
  }
  return entry.role ?? null;
}

export function cacheCoreToken(
  coreWorkspaceId: string,
  token: string,
  role?: "OWNER" | "ADMIN" | "MEMBER"
): void {
  const exp = decodeJwtExpMs(token);
  coreTokens.set(coreWorkspaceId, {
    token,
    ...(role !== undefined ? { role } : {}),
    refreshAt: exp ? exp - EXPIRY_SKEW_MS : Date.now() + FALLBACK_TTL_MS,
  });
}

export function invalidateCoreToken(coreWorkspaceId?: string): void {
  if (coreWorkspaceId) coreTokens.delete(coreWorkspaceId);
  else coreTokens.clear();
}

/** Single-flights concurrent exchanges for the same workspace. */
export function singleFlightExchange(
  coreWorkspaceId: string,
  exchange: () => Promise<string>
): Promise<string> {
  const existing = inFlightExchanges.get(coreWorkspaceId);
  if (existing) return existing;
  const promise = exchange().finally(() => {
    inFlightExchanges.delete(coreWorkspaceId);
  });
  inFlightExchanges.set(coreWorkspaceId, promise);
  return promise;
}

export function clearCloudSessionState(): void {
  setCloudToken(null);
  coreTokens.clear();
  inFlightExchanges.clear();
  cloudIdByCoreId.clear();
  suspended.clear();
  notifySuspended();
}

// --- Workspace suspension signal (HTTP 402 WORKSPACE_SUSPENDED from Core) ------------------------

const suspended = new Set<string>();
const suspendedListeners = new Set<() => void>();
let suspendedSnapshot: readonly string[] = [];

function notifySuspended(): void {
  suspendedSnapshot = Array.from(suspended);
  suspendedListeners.forEach((l) => l());
}

export function markWorkspaceSuspended(workspaceId: string): void {
  if (suspended.has(workspaceId)) return;
  suspended.add(workspaceId);
  notifySuspended();
}

export function clearWorkspaceSuspended(workspaceId: string): void {
  if (suspended.delete(workspaceId)) notifySuspended();
}

/** `useSyncExternalStore` API. */
export function subscribeSuspendedWorkspaces(listener: () => void): () => void {
  suspendedListeners.add(listener);
  return () => suspendedListeners.delete(listener);
}

export function getSuspendedWorkspacesSnapshot(): readonly string[] {
  return suspendedSnapshot;
}
