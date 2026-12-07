export const siteConfig = {
  name: "KestrelMQ",
  coreRepoUrl: "https://github.com/dmereiauron/kestrelmq",
  webRepoUrl: "https://github.com/dmereiauron/kestrelmq-web",
} as const;

export const WEB_URL = (
  process.env.NEXT_PUBLIC_WEB_URL?.trim() || "http://localhost:3001"
).replace(/\/+$/, "");

export const DASHBOARD_URL = (
  process.env.NEXT_PUBLIC_DASHBOARD_URL?.trim() || "http://localhost:3002"
).replace(/\/+$/, "");

export type CloudStatus = "beta" | "live";

/** Managed Cloud rollout state: "beta" unless explicitly "live". Inlined at build time. */
export const cloudStatus: CloudStatus =
  process.env.NEXT_PUBLIC_CLOUD_STATUS?.trim() === "live" ? "live" : "beta";

export const SELFHOST_SCRIPT = "./scripts/selfhost-up.sh";

export const SELFHOST_COMMAND = `git clone ${siteConfig.coreRepoUrl}.git && cd kestrelmq && ${SELFHOST_SCRIPT}`;

export const SELFHOST_DOCS_PATH = "/docs/getting-started/docker-quickstart";

/** Public acquisition links stay honest while managed provisioning is in beta. */
export const CLOUD_CTA = {
  label: cloudStatus === "beta" ? "Explore Cloud" : "Start free",
  href: cloudStatus === "beta" ? "/#pricing" : `${DASHBOARD_URL}/register`,
} as const;

export const CLOUD_ACCESS = {
  label: cloudStatus === "beta" ? "Request Cloud access" : "Start free",
  href: cloudStatus === "beta"
    ? "mailto:support@kestrelmq.dev?subject=KestrelMQ%20Cloud%20beta%20access"
    : `${DASHBOARD_URL}/register`,
} as const;
