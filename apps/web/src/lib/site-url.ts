export const PUBLIC_SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  process.env.NEXT_PUBLIC_WEB_URL?.trim() ||
  "https://kestrelmq.dev"
).replace(/\/+$/, "");

export const NPM_SDK_URL = "https://www.npmjs.com/package/@kestrelmq/sdk";

/** Canonical public origin without a trailing slash. */
export function getSiteUrl(): string {
  return PUBLIC_SITE_URL;
}
