/**
 * Deployment configuration. `NEXT_PUBLIC_*` values are inlined at build time, so each must be
 * referenced literally (no dynamic `process.env[...]` lookups).
 *
 * - `self-hosted` (default): the dashboard talks directly to a Core instance with cookie auth.
 * - `cloud`: auth, workspaces and billing go to the Cloud control plane; operational calls go to Core
 *   with a workspace-scoped JWT obtained through the Cloud `core-session` exchange.
 */
export type DeploymentMode = "cloud" | "self-hosted";

export const deploymentMode: DeploymentMode =
  process.env.NEXT_PUBLIC_DEPLOYMENT_MODE === "cloud" ? "cloud" : "self-hosted";

export const isCloudMode: boolean = deploymentMode === "cloud";

/** Explicit build-time opt-in; every value except the literal "true" keeps Cloud offline. */
export const isCloudAvailable: boolean = process.env.NEXT_PUBLIC_CLOUD_AVAILABLE === "true";

const stripTrailingSlashes = (url: string): string => url.trim().replace(/\/+$/, "");

/**
 * Core (operational webhook API). The legacy `NEXT_PUBLIC_KESTREL_API_URL` / `NEXT_PUBLIC_API_URL`
 * variables remain honoured so existing self-hosted deployments keep working unchanged.
 */
export const coreApiUrl: string = stripTrailingSlashes(
  process.env.NEXT_PUBLIC_CORE_API_URL ||
    process.env.NEXT_PUBLIC_KESTREL_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:3000"
);

/** Cloud control plane (auth, workspaces, billing). Only used when `isCloudMode`. */
export const cloudApiUrl: string = stripTrailingSlashes(
  process.env.NEXT_PUBLIC_CLOUD_API_URL || "http://localhost:3001"
);

/** Cloudflare Turnstile site key; the widget is only ever rendered in cloud mode. */
export const turnstileSiteKey: string =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
