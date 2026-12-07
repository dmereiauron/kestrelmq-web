import { NextResponse, type NextRequest } from "next/server";
import { PUBLIC_SITE_URL, markdownCanonicalPath } from "@/lib/site-url";

/** True when the client prefers Markdown/plain text over HTML. */
function prefersMarkdown(accept: string): boolean {
  const q = (type: string) => {
    for (const part of accept.split(",")) {
      const [t, ...params] = part.trim().split(";");
      if (t.trim().toLowerCase() !== type) continue;
      const qp = params.find((p) => p.trim().startsWith("q="));
      return qp ? Number(qp.trim().slice(2)) : 1;
    }
    return -1;
  };
  const md = Math.max(q("text/markdown"), q("text/plain"));
  return md > 0 && md >= q("text/html");
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const m = /^\/(docs|blog)(\/.*)?$/.exec(pathname);
  if (!m) return NextResponse.next();
  const [, kind, rest = ""] = m;

  if (/\.mdx?$/.test(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = `/llms.mdx/${kind}${rest}`;
    const res = NextResponse.rewrite(url);
    res.headers.set("Link", `<${PUBLIC_SITE_URL}${markdownCanonicalPath(pathname)}>; rel="canonical"`);
    res.headers.set("Vary", "Accept");
    return res;
  }

  if (prefersMarkdown(request.headers.get("accept") ?? "")) {
    const url = request.nextUrl.clone();
    url.pathname = `/llms.mdx/${kind}${rest}`;
    const res = NextResponse.rewrite(url);
    res.headers.set("Vary", "Accept");
    res.headers.set("Link", `<${PUBLIC_SITE_URL}${markdownCanonicalPath(pathname)}>; rel="canonical"`);
    return res;
  }

  const res = NextResponse.next();
  res.headers.append("Vary", "Accept");
  return res;
}

export const config = {
  matcher: ["/docs/:path*", "/blog/:path*"],
};
