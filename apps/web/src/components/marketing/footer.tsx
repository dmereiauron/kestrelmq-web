import Link from "next/link";
import { Rss } from "lucide-react";
import { CLOUD_CTA, siteConfig } from "@kestrelmq/ui/config/site";
import { KestrelLogo } from "@kestrelmq/ui/components/logo";
import { NPM_SDK_URL, PYPI_SDK_URL } from "@/lib/site-url";

interface FooterLink {
  label: string;
  href: string;
  external?: boolean;
}

interface FooterColumn {
  title: string;
  links: FooterLink[];
}

const FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: "Product",
    links: [
      { label: "Architecture", href: "/#architecture" },
            { label: "Connectors", href: "/#connectors" },
      { label: "Compare", href: "/#compare" },
      { label: "Pricing", href: "/#pricing" },
      { label: "FAQ", href: "/#faq" },
    ],
  },
  {
    title: "Developers",
    links: [
      { label: "Documentation", href: "/docs" },
      { label: "Blog", href: "/blog" },
      { label: "TypeScript SDK", href: "/docs/sdk/typescript-sdk" },
      { label: "Python SDK", href: "/docs/sdk/python-sdk" },
      { label: "MCP Server", href: "/#mcp" },
      { label: "GitHub", href: siteConfig.coreRepoUrl, external: true },
      { label: "npm · @kestrelmq/sdk", href: NPM_SDK_URL, external: true },
      { label: "PyPI · kestrelmq", href: PYPI_SDK_URL, external: true },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Self-hosting guide", href: "/docs/getting-started/docker-quickstart" },
      { label: "System Alerts", href: "/docs/concepts/system-alerts" },
      { label: "Adapter contract", href: "/docs/concepts/integrations#implementing-an-adapter" },
      { label: "Engineering updates", href: "/blog" },
      {
        label: CLOUD_CTA.label,
        href: CLOUD_CTA.href,
        external: CLOUD_CTA.href.startsWith("http"),
      },
    ],
  },
  {
    title: "Trust & Legal",
    links: [
      { label: "About", href: "/about" },
      { label: "Security", href: "/security" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
];

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

export function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-bg-base">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-9 px-5 pt-12 pb-8 sm:px-8 lg:px-12 lg:pt-16 lg:pb-10">
        {/* Top Row: Brand + 4 Link Columns */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Brand Column */}
          <div className="flex flex-col items-start gap-4 lg:col-span-4">
            <KestrelLogo />
            <p className="max-w-[340px] font-sans text-[13px] leading-[1.65] text-text-secondary">
              Open-source webhook and event delivery infrastructure. Run it on
              KestrelMQ Cloud or self-host it with Docker.
            </p>
            <div className="flex items-center gap-2.5 pt-0.5">
              <span className="inline-flex items-center rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
                MIT License
              </span>
              <a
                href={siteConfig.coreRepoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub repository"
                className="inline-flex size-[30px] items-center justify-center rounded-[6px] border border-border bg-bg-elevated text-text-secondary transition-colors hover:bg-bg-hover hover:text-text-primary"
              >
                <GitHubIcon className="size-3.5" />
              </a>
              <Link
                href="/docs"
                aria-label="Changelog RSS"
                className="inline-flex size-[30px] items-center justify-center rounded-[6px] border border-border bg-bg-elevated text-text-secondary transition-colors hover:bg-bg-hover hover:text-text-primary"
              >
                <Rss className="size-3.5" />
              </Link>
            </div>
          </div>

          {/* 4 Columns: Product, Developers, Resources, Legal */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title} className="flex flex-col gap-3">
                <h3 className="font-sans text-[13px] font-semibold text-text-primary">
                  {col.title}
                </h3>
                <ul className="flex flex-col gap-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      {link.external ? (
                        <a
                          href={link.href}
                          {...(link.href.startsWith("https://") && {
                            target: "_blank",
                            rel: "noopener noreferrer",
                          })}
                          className="font-sans text-[13px] text-text-secondary transition-colors hover:text-text-primary"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <Link
                          href={link.href}
                          className="font-sans text-[13px] text-text-secondary transition-colors hover:text-text-primary"
                        >
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Divider & Status */}
        <div className="flex flex-col justify-between gap-3 border-t border-border pt-6 sm:flex-row sm:items-center">
          <p className="font-sans text-xs text-text-muted">
            © 2026 KestrelMQ · Released under the MIT License ·{" "}
            <a
              href="mailto:support@kestrelmq.dev"
              className="transition-colors hover:text-text-primary"
            >
              support@kestrelmq.dev
            </a>
          </p>
          <div className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-dot-ok"
            />
            <span className="font-sans text-xs text-text-muted">
              All systems operational
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
