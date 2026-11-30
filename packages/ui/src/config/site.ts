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
