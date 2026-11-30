"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSearchContext } from "fumadocs-ui/contexts/search";
import {
  ChevronDown,
  ChevronRight,
  Menu,
  Search,
  X,
} from "lucide-react";

import { KestrelLogo } from "@kestrelmq/ui/components/logo";
import { Button } from "@kestrelmq/ui/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@kestrelmq/ui/components/ui/sheet";
import { siteConfig } from "@kestrelmq/ui/config/site";
import { cn } from "@kestrelmq/ui/lib/utils";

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

export interface DocsNavItem {
  title: string;
  url: string;
}

export interface DocsNavGroup {
  id: string;
  title: string;
  defaultOpen?: boolean;
  isMcp?: boolean;
  items: DocsNavItem[];
}

const TOP_NAV_LINKS = [
  {
    label: "Docs",
    href: "/docs",
    match: (pathname: string) =>
      pathname === "/docs" ||
      pathname.startsWith("/docs/getting-started") ||
      pathname.startsWith("/docs/concepts"),
    accent: "amber" as const,
  },
  {
    label: "SDK",
    href: "/docs/sdk/typescript-sdk",
    match: (pathname: string) => pathname.startsWith("/docs/sdk"),
    accent: "amber" as const,
  },
  {
    label: "MCP Server",
    href: "/docs/mcp/mcp-server",
    match: (pathname: string) => pathname.startsWith("/docs/mcp"),
    accent: "cyan" as const,
  },
  {
    label: "Changelog",
    href: "/#architecture",
    match: () => false,
    accent: "amber" as const,
  },
];

const MOBILE_SECTIONS = [
  {
    label: "Getting Started",
    href: "/docs",
    match: (pathname: string) =>
      pathname === "/docs" || pathname.startsWith("/docs/getting-started"),
    accent: "amber" as const,
  },
  {
    label: "Core Concepts",
    href: "/docs/concepts/integrations",
    match: (pathname: string) => pathname.startsWith("/docs/concepts"),
    accent: "amber" as const,
  },
  {
    label: "SDK",
    href: "/docs/sdk/typescript-sdk",
    match: (pathname: string) => pathname.startsWith("/docs/sdk"),
    accent: "amber" as const,
  },
  {
    label: "MCP",
    href: "/docs/mcp/mcp-server",
    match: (pathname: string) => pathname.startsWith("/docs/mcp"),
    accent: "cyan" as const,
  },
];

export function DocsSearchTrigger({
  className,
  onAfterTrigger,
}: {
  className?: string;
  onAfterTrigger?: () => void;
}) {
  const { setOpenSearch } = useSearchContext();

  return (
    <button
      type="button"
      onClick={() => {
        onAfterTrigger?.();
        setOpenSearch(true);
      }}
      className={cn(
        "group flex items-center gap-2.5 rounded-[8px] border border-border bg-bg-card px-[11px] py-[8px] text-left transition-colors hover:border-ring hover:bg-bg-hover outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      <Search className="size-3.5 shrink-0 text-text-muted transition-colors group-hover:text-text-secondary" />
      <span className="flex-1 truncate font-sans text-[12.5px] text-text-muted transition-colors group-hover:text-text-secondary">
        Search documentation…
      </span>
      <kbd className="font-mono text-[10.5px] text-text-muted">⌘K</kbd>
    </button>
  );
}

export function DocsNavTree({
  groups,
  pathname,
  onNavigate,
}: {
  groups: DocsNavGroup[];
  pathname: string;
  onNavigate?: () => void;
}) {
  const [toggledMap, setToggledMap] = React.useState<
    Record<string, boolean | undefined>
  >({});

  return (
    <nav aria-label="Documentation navigation" className="flex flex-col gap-[18px]">
      {groups.map((group) => {
        const containsActive = group.items.some((item) => item.url === pathname);
        const isOpen =
          toggledMap[group.id] ?? (containsActive || Boolean(group.defaultOpen));

        return (
          <div key={group.id} className="flex flex-col gap-[3px]">
            <button
              type="button"
              onClick={() =>
                setToggledMap((prev) => ({
                  ...prev,
                  [group.id]: !isOpen,
                }))
              }
              aria-expanded={isOpen}
              className="flex w-full items-center gap-2 rounded-[7px] px-2 py-[7px] text-left transition-colors hover:bg-bg-hover/70 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {isOpen ? (
                <ChevronDown className="size-3.5 shrink-0 text-text-muted" />
              ) : (
                <ChevronRight className="size-3.5 shrink-0 text-text-muted" />
              )}
              <span className="flex-1 font-sans text-[13px] font-semibold text-text-primary">
                {group.title}
              </span>
              {group.isMcp && (
                <span className="inline-flex items-center gap-1 rounded-[4px] border border-accent-agent-border bg-accent-agent-bg px-1.5 py-0.5 font-mono text-[9.5px] text-accent-agent">
                  MCP
                </span>
              )}
            </button>

            {isOpen && (
              <div className="flex flex-col gap-[1px] py-0.5 pl-[13px]">
                {group.items.map((item) => {
                  const isActive = pathname === item.url;
                  const isMcpItem =
                    Boolean(group.isMcp) || item.url.startsWith("/docs/mcp");

                  return (
                    <Link
                      key={item.url}
                      href={item.url}
                      onClick={onNavigate}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2 rounded-[7px] border px-[10px] py-[7px] font-sans text-[12.5px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isActive
                          ? "border-border bg-bg-elevated font-semibold text-text-primary"
                          : "border-transparent font-normal text-text-secondary hover:bg-bg-hover hover:text-text-primary"
                      )}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-[13px] w-[2px] shrink-0 rounded-[1px]",
                            isMcpItem ? "bg-accent-agent" : "bg-accent-primary"
                          )}
                        />
                      )}
                      <span className="flex-1 truncate">{item.title}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

export function DocsHeader({ groups }: { groups: DocsNavGroup[] }) {
  const pathname = usePathname() ?? "/docs";
  const { setOpenSearch } = useSearchContext();
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-bg-base/90 backdrop-blur-md">
      <div className="mx-auto flex h-[56px] w-full max-w-[1440px] items-center gap-3 px-5 md:gap-6 md:px-8">
        {/* Mobile Brand + / Docs Crumb */}
        <div className="flex flex-1 items-center md:hidden">
          <KestrelLogo size="sm" href="/" crumb="Docs" />
        </div>

        {/* Desktop Brand + Top Links */}
        <div className="hidden items-center gap-6 md:flex">
          <KestrelLogo size="sm" href="/" />
          <span
            aria-hidden="true"
            className="font-sans text-[14px] text-text-muted"
          >
            /
          </span>
          <nav
            aria-label="Documentation sections"
            className="flex items-center gap-6"
          >
            {TOP_NAV_LINKS.map((link) => {
              const active = link.match(pathname);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "shrink-0 whitespace-nowrap font-sans text-[13.5px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-[4px] px-0.5",
                    active
                      ? link.accent === "cyan"
                        ? "text-[14px] font-semibold text-accent-agent"
                        : "text-[14px] font-semibold text-accent-primary"
                      : "font-normal text-text-secondary hover:text-text-primary"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden flex-1 md:block" />

        {/* Desktop Search + GitHub */}
        <div className="hidden items-center gap-4 md:flex">
          <DocsSearchTrigger className="w-[260px]" />
          <a
            href={siteConfig.coreRepoUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="KestrelMQ on GitHub"
            className="inline-flex size-8 items-center justify-center rounded-[7px] text-text-secondary transition-colors hover:bg-bg-hover hover:text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <GitHubIcon className="size-[17px]" />
          </a>
        </div>

        {/* Mobile Search + Drawer Toggle */}
        <div className="flex items-center gap-3 md:hidden">
          <button
            type="button"
            onClick={() => setOpenSearch(true)}
            aria-label="Search documentation"
            className="inline-flex size-8 items-center justify-center rounded-[7px] text-text-secondary transition-colors hover:bg-bg-hover hover:text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Search className="size-4" />
          </button>

          <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Open documentation navigation"
                  className="size-[34px] rounded-[8px] border-border bg-bg-elevated text-text-primary hover:bg-bg-hover"
                />
              }
            >
              <Menu className="size-4" />
            </SheetTrigger>

            <SheetContent
              side="left"
              showCloseButton={false}
              className="w-full max-w-[320px] gap-0 border-r border-border bg-bg-card p-0 text-text-primary sm:max-w-[320px]"
            >
              <SheetHeader className="sr-only">
                <SheetTitle>Documentation Navigation</SheetTitle>
                <SheetDescription>
                  Browse KestrelMQ documentation pages and search topics.
                </SheetDescription>
              </SheetHeader>

              <div className="flex items-center justify-between border-b border-border bg-bg-base px-5 py-3.5">
                <KestrelLogo
                  size="sm"
                  crumb="Docs"
                  href="/docs"
                  onClick={() => setDrawerOpen(false)}
                />
                <SheetClose
                  render={
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label="Close documentation menu"
                      className="size-[34px] rounded-[8px] border-border bg-bg-elevated text-accent-primary hover:bg-bg-hover hover:text-accent-primary"
                    />
                  }
                >
                  <X className="size-4" />
                </SheetClose>
              </div>

              <div className="border-b border-border px-4 py-3">
                <DocsSearchTrigger
                  className="w-full"
                  onAfterTrigger={() => setDrawerOpen(false)}
                />
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-4">
                <DocsNavTree
                  groups={groups}
                  pathname={pathname}
                  onNavigate={() => setDrawerOpen(false)}
                />
              </div>

              <div className="flex items-center justify-between border-t border-border bg-bg-base/70 px-5 py-3.5">
                <Link
                  href="/"
                  onClick={() => setDrawerOpen(false)}
                  className="font-sans text-xs text-text-secondary hover:text-text-primary"
                >
                  ← Back to KestrelMQ
                </Link>
                <a
                  href={siteConfig.coreRepoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] text-text-muted hover:text-text-primary"
                >
                  <GitHubIcon className="size-3.5" />
                  <span>GitHub</span>
                </a>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

export function DocsSidebar({ groups }: { groups: DocsNavGroup[] }) {
  const pathname = usePathname() ?? "/docs";

  return (
    <aside
      aria-label="Documentation sidebar"
      className="hidden w-[272px] shrink-0 border-r border-border lg:block"
    >
      <div className="sticky top-[56px] flex h-[calc(100dvh-56px)] flex-col justify-between gap-6 overflow-y-auto pt-6 pr-5 pb-6 pl-6">
        <div className="flex flex-col gap-4">
          <DocsSearchTrigger className="w-full md:hidden" />
          <DocsNavTree groups={groups} pathname={pathname} />
        </div>

        <div className="flex flex-col gap-2.5 border-t border-border pt-4">
          <DocsSearchTrigger className="w-full" />
          <div className="flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-text-muted">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-dot-ok"
              />
              v0.1.0 · MIT
            </span>
            <span className="font-mono text-[10.5px] text-text-muted">
              Self-Hosted
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function DocsMobileSectionStrip() {
  const pathname = usePathname() ?? "/docs";

  return (
    <div className="flex items-center gap-2 overflow-x-auto border-b border-border bg-bg-base px-5 py-2.5 lg:hidden">
      {MOBILE_SECTIONS.map((section) => {
        const isActive = section.match(pathname);
        return (
          <Link
            key={section.href}
            href={section.href}
            aria-current={isActive ? "true" : undefined}
            className={cn(
              "shrink-0 rounded-[6px] border px-2.5 py-[5px] font-sans text-[11.5px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isActive
                ? section.accent === "cyan"
                  ? "border-accent-agent-border bg-bg-elevated font-semibold text-accent-agent"
                  : "border-border bg-bg-elevated font-semibold text-accent-primary"
                : "border-transparent bg-transparent font-normal text-text-secondary hover:bg-bg-hover hover:text-text-primary"
            )}
          >
            {section.label}
          </Link>
        );
      })}
    </div>
  );
}
