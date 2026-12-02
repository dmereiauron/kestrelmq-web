export const PUBLIC_SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  process.env.NEXT_PUBLIC_WEB_URL?.trim() ||
  "https://kestrelmq.dev"
).replace(/\/+$/, "");

export const NPM_SDK_URL = "https://www.npmjs.com/package/@kestrelmq/sdk";
export const PYPI_SDK_URL = "https://pypi.org/project/kestrelmq/";
export const TS_SDK_SOURCE_URL =
  "https://github.com/dmereiauron/kestrelmq/tree/main/sdk";
export const PYTHON_SDK_SOURCE_URL =
  "https://github.com/dmereiauron/kestrelmq/tree/main/packages/python-sdk";
export const SELF_HOSTING_GUIDE_URL =
  "https://github.com/dmereiauron/kestrelmq/blob/main/docs/SELF_HOSTING.md";

/** Canonical public origin without a trailing slash. */
export function getSiteUrl(): string {
  return PUBLIC_SITE_URL;
}
