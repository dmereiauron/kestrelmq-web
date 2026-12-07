const PRODUCTION_ORIGIN = "https://kestrelmq.dev";

/** Only the production marketing origin may appear in search metadata. */
export function resolvePublicSiteUrl(candidate?: string): string {
  try {
    const url = new URL(candidate?.trim() || PRODUCTION_ORIGIN);
    if (
      url.protocol === "https:" && url.hostname === "kestrelmq.dev" &&
      !url.port && !url.username && !url.password &&
      url.pathname === "/" && !url.search && !url.hash
    ) return url.origin;
  } catch {
    // Invalid build configuration must never poison public search metadata.
  }
  return PRODUCTION_ORIGIN;
}

export const PUBLIC_SITE_URL = resolvePublicSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);

/** Map Markdown aliases to their equivalent HTML page. */
export function markdownCanonicalPath(pathname: string): string {
  const path = pathname.replace(/\.mdx?$/, "").replace(/\/+$/, "");
  return path === "/docs/index" ? "/docs" : path;
}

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
