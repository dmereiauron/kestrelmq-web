export const PUBLIC_SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  process.env.NEXT_PUBLIC_WEB_URL?.trim() ||
  "https://kestrelmq.io"
).replace(/\/+$/, "");

export const NPM_SDK_URL = "https://www.npmjs.com/package/@kestrelmq/sdk";
