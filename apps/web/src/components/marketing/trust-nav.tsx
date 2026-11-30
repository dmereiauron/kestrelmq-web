import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@kestrelmq/ui/lib/utils";

export type TrustRouteKey = "about" | "security" | "privacy" | "terms";

interface TrustPageMeta {
  key: TrustRouteKey;
  label: string;
  href: string;
  description: string;
}

export const TRUST_PAGES: readonly TrustPageMeta[] = [
  {
    key: "about",
    label: "About",
    href: "/about",
    description:
      "Open Core philosophy, MIT license, event routing, and native MCP architecture.",
  },
  {
    key: "security",
    label: "Security",
    href: "/security",
    description:
      "AES-256-GCM vault, HMAC-SHA256 signatures, SSRF IP pinning, and tenant isolation.",
  },
  {
    key: "privacy",
    label: "Privacy Policy",
    href: "/privacy",
    description:
      "Data handling, zero-PII logging, and retention windows across Cloud and Self-Hosted.",
  },
  {
    key: "terms",
    label: "Terms of Service",
    href: "/terms",
    description:
      "Acceptable use, delivery semantics, workspace quotas, and MIT open-source terms.",
  },
] as const;

export function TrustNavStrip({ current }: { current: TrustRouteKey }) {
  return (
    <nav
      aria-label="Trust and legal pages"
      className="flex flex-col items-stretch gap-1 rounded-[8px] border border-border bg-bg-card p-1 sm:flex-row sm:items-center"
    >
      {TRUST_PAGES.map((item) => {
        const isActive = item.key === current;
        return (
          <Link
            key={item.key}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex h-9 flex-1 items-center justify-start rounded-[6px] px-3.5 font-sans text-[13px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring sm:justify-center",
              isActive
                ? "border border-border bg-bg-elevated font-semibold text-accent-primary"
                : "border border-transparent text-text-secondary hover:bg-bg-hover hover:text-text-primary"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function RelatedTrustPages({ current }: { current: TrustRouteKey }) {
  const siblings = TRUST_PAGES.filter((page) => page.key !== current);

  return (
    <section
      aria-label="Related trust and legal pages"
      className="flex flex-col gap-3 pt-2"
    >
      <span className="font-mono text-[11px] tracking-[0.08em] text-text-muted uppercase">
        RELATED TRUST &amp; LEGAL PAGES
      </span>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {siblings.map((page) => (
          <Link
            key={page.key}
            href={page.href}
            className="group flex flex-col justify-between gap-2 rounded-[10px] border border-border bg-bg-card p-4 transition-colors hover:border-ring hover:bg-bg-hover outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-sans text-[13.5px] font-semibold text-text-primary">
                {page.label}
              </span>
              <ArrowUpRight className="size-3.5 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-primary" />
            </div>
            <span className="font-sans text-[12.5px] leading-[1.55] text-text-muted">
              {page.description}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
