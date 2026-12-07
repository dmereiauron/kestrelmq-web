import { isCloudAvailable } from "@kestrelmq/api-client/deployment";

export const siteConfig = {
  name: "KestrelMQ",
  coreRepoUrl: "https://github.com/dmereiauron/kestrelmq",
  webRepoUrl: "https://github.com/dmereiauron/kestrelmq-web",
} as const;

export const WEB_URL = (
  process.env.NEXT_PUBLIC_WEB_URL?.trim() || (process.env.NODE_ENV === "production" ? "https://kestrelmq.dev" : "http://localhost:3001")
).replace(/\/+$/, "");

export const DASHBOARD_URL = (
  process.env.NEXT_PUBLIC_DASHBOARD_URL?.trim() || (process.env.NODE_ENV === "production" ? "https://app.kestrelmq.dev" : "http://localhost:3002")
).replace(/\/+$/, "");

export type CloudStatus = "beta" | "live";

/** Compatibility label derived from the explicit availability flag. */
export const cloudStatus: CloudStatus =
  isCloudAvailable ? "live" : "beta";

export const SELFHOST_SCRIPT = "./scripts/selfhost-up.sh";

export const SELFHOST_COMMAND = `git clone ${siteConfig.coreRepoUrl}.git && cd kestrelmq && ${SELFHOST_SCRIPT}`;

export const SELFHOST_DOCS_PATH = "/docs/getting-started/docker-quickstart";

/** Public acquisition links stay honest while managed provisioning is in beta. */
export const CLOUD_CTA = {
  label: cloudStatus === "beta" ? "Self-host in 5 minutes" : "Start free",
  href: cloudStatus === "beta" ? SELFHOST_DOCS_PATH : `${DASHBOARD_URL}/register`,
} as const;

export const CLOUD_ACCESS = {
  label: cloudStatus === "beta" ? "Self-host in 5 minutes" : "Start free",
  href: cloudStatus === "beta"
    ? SELFHOST_DOCS_PATH
    : `${DASHBOARD_URL}/register`,
} as const;
