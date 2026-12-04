import type { AnalyticsWindow, DeliveryStatus } from "@kestrelmq/api-client";

export type WorkspaceKeyId = string | null | undefined;

export interface DeliveryListFilters {
  q?: string;
  limit: number;
  cursor?: string;
  status?: DeliveryStatus;
  eventName?: string;
  integrationId?: string;
}

/**
 * Every key is scoped by `[mode, workspaceId]` so switching workspaces or
 * toggling Demo Mode can never surface another scope's cached data. Each
 * domain exposes `all` (prefix for narrow invalidation) plus leaf keys.
 */
function scope(workspaceId: WorkspaceKeyId, isDemo: boolean) {
  return ["kestrel", isDemo ? "demo" : "live", workspaceId ?? "none"] as const;
}

function domain(name: string) {
  return {
    all: (ws: WorkspaceKeyId, isDemo: boolean) =>
      [...scope(ws, isDemo), name] as const,
    list: (ws: WorkspaceKeyId, isDemo: boolean) =>
      [...scope(ws, isDemo), name, "list"] as const,
  };
}

export const kestrelKeys = {
  scope,
  deliveries: {
    ...domain("deliveries"),
    list: (ws: WorkspaceKeyId, isDemo: boolean, filters: DeliveryListFilters) =>
      [...scope(ws, isDemo), "deliveries", "list", filters] as const,
    detail: (ws: WorkspaceKeyId, isDemo: boolean, deliveryId: string | null) =>
      [...scope(ws, isDemo), "deliveries", "detail", deliveryId] as const,
  },
  analytics: {
    all: (ws: WorkspaceKeyId, isDemo: boolean) =>
      [...scope(ws, isDemo), "analytics"] as const,
    summary: (ws: WorkspaceKeyId, isDemo: boolean, window: AnalyticsWindow) =>
      [...scope(ws, isDemo), "analytics", "summary", window] as const,
  },
  rules: domain("rules"),
  integrations: domain("integrations"),
  templates: domain("templates"),
  schemas: domain("schemas"),
  inbound: domain("inbound"),
  keys: domain("keys"),
  sandbox: domain("sandbox"),
  members: domain("members"),
  workspace: {
    detail: (ws: WorkspaceKeyId, isDemo: boolean) =>
      [...scope(ws, isDemo), "workspace", "detail"] as const,
  },
};
