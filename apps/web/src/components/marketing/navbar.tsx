"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Newspaper,
  ChevronRight,
  CreditCard,
  Layers,
  LogIn,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";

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
import { DASHBOARD_URL, siteConfig } from "@kestrelmq/ui/config/site";
import { cn } from "@kestrelmq/ui/lib/utils";
import { KestrelLogo } from "@kestrelmq/ui/components/logo";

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

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Architecture",
    href: "/#architecture",
    icon: Layers,
  },
  {
    label: "MCP",
    href: "/#mcp",
    icon: Bot,
  },
  {
    label: "Pricing",
    href: "/#pricing",
    icon: CreditCard,
  },
  {
    label: "Docs",
    href: "/docs",
    icon: BookOpen,
  },
  {
    label: "Blog",
    href: "/blog",
    icon: Newspaper,
  },
];

const KESTREL_API_URL = (
  process.env.NEXT_PUBLIC_KESTREL_API_URL?.trim() || "http://localhost:3000"
).replace(/\/+$/, "");

let sessionProbe: Promise<boolean> | null = null;

/**
 * Cookie session probe (`GET /v1/auth/session`, credentials: include). Mirrors
 * `checkBrowserSession()` from @kestrelmq/api-client, inlined so the marketing
 * site does not pull in the SDK. Resolves false on any failure.
 */
function probeBrowserSession(): Promise<boolean> {
  sessionProbe ??= fetch(`${KESTREL_API_URL}/v1/auth/session`, {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "include",
  })
    .then(async (res) =>
      res.ok
        ? Boolean(((await res.json()) as { authenticated?: boolean }).authenticated)
        : false
    )
    .catch(() => false);
  return sessionProbe;
}

function useIsAuthenticated(): boolean {
  const [authenticated, setAuthenticated] = React.useState(false);
  React.useEffect(() => {
    let cancelled = false;
    void probeBrowserSession().then((ok) => {
      if (!cancelled) setAuthenticated(ok);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return authenticated;
}

const OPEN_DASHBOARD_URL = `${DASHBOARD_URL}/dashboard/deliveries`;

export function MobileNavDrawer() {
  const authenticated = useIsAuthenticated();
  const [open, setOpen] = React.useState(false);
  const pathname = usePathname();

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            aria-label="Open navigation menu"
            className="size-[34px] rounded-[8px] border-border bg-bg-elevated text-text-primary hover:bg-bg-hover md:hidden"
          />
        }
      >
        <Menu className="size-4" />
      </SheetTrigger>

      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full max-w-[390px] gap-0 border-l border-border bg-bg-card p-0 text-text-primary sm:max-w-[390px]"
      >
        <SheetHeader className="sr-only">
          <SheetTitle>KestrelMQ Navigation</SheetTitle>
          <SheetDescription>
            Navigate KestrelMQ architecture, MCP server, pricing, documentation,
            and account access.
          </SheetDescription>
        </SheetHeader>

        {/* Drawer Top Bar matching Mobile Nav Drawer frame */}
        <div className="flex items-center justify-between border-b border-border bg-bg-base px-5 py-3.5">
          <KestrelLogo size="sm" onClick={() => setOpen(false)} />
          <SheetClose
            render={
              <Button
                variant="outline"
                size="icon"
                aria-label="Close navigation menu"
                className="size-[34px] rounded-[8px] border-border bg-bg-elevated text-accent-primary hover:bg-bg-hover hover:text-accent-primary"
              />
            }
          >
            <X className="size-4" />
          </SheetClose>
        </div>

        {/* Navigation Links */}
        <nav
          aria-label="Mobile navigation"
          className="flex flex-col gap-1 px-3 py-3"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              (item.href === "/docs" || item.href === "/blog") &&
              (pathname === item.href || pathname?.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-[8px] px-3 py-3.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "border border-border bg-bg-elevated text-primary hover:text-primary"
                    : "border border-transparent text-muted-foreground hover:bg-bg-hover hover:text-foreground"
                )}
              >
                <Icon
                  className={cn(
                    "size-4 shrink-0",
                    isActive ? "text-primary" : "text-text-muted"
                  )}
                />
                <span
                  className={cn(
                    "flex-1 font-sans text-[15px]",
                    isActive ? "font-semibold" : "font-medium"
                  )}
                >
                  {item.label}
                </span>
                <ChevronRight className="size-4 shrink-0 text-text-muted" />
              </Link>
            );
          })}
        </nav>

        {/* Drawer Footer */}
        <div className="mt-auto flex flex-col gap-3 border-t border-border bg-bg-base/60 px-5 pt-5 pb-7">
          {authenticated ? (
            <Button
              nativeButton={false}
              render={
                <a href={OPEN_DASHBOARD_URL} onClick={() => setOpen(false)} />
              }
              className="h-11 w-full justify-center gap-2 rounded-[8px] bg-accent-primary font-sans text-[14.5px] font-semibold text-[#09090B] hover:bg-accent-primary-hover"
            >
              <span>Open Dashboard →</span>
            </Button>
          ) : (
            <>
          <Button
              variant="outline"
              nativeButton={false}
              render={
                <a
                  href={`${DASHBOARD_URL}/login`}
                  onClick={() => setOpen(false)}
                />
              }
              className="h-11 w-full justify-center gap-2 rounded-[8px] border-border bg-bg-elevated font-sans text-[14px] font-medium text-text-primary hover:bg-bg-hover"
            >
              <LogIn className="size-4 text-text-secondary" />
              <span>Sign In</span>
            </Button>
  
            <Button
              nativeButton={false}
              render={
                <a
                  href={`${DASHBOARD_URL}/register`}
                  onClick={() => setOpen(false)}
                />
              }
              className="h-11 w-full justify-center gap-2 rounded-[8px] bg-accent-primary font-sans text-[14.5px] font-semibold text-[#09090B] hover:bg-accent-primary-hover"
            >
              <span>Get Started</span>
              <ArrowRight className="size-4" />
            </Button>
  
            </>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-dot-ok"
              />
              v0.1.0 · MIT
            </span>
            <a
              href={siteConfig.coreRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="KestrelMQ on GitHub"
              className="inline-flex items-center gap-1.5 font-sans text-[11.5px] text-text-muted transition-colors hover:text-text-primary"
            >
              <GitHubIcon className="size-3.5" />
              <span>GitHub</span>
            </a>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function resolveNavbarCrumb(pathname: string | null): string | undefined {
  if (!pathname) return undefined;
  if (pathname.startsWith("/about")) return "About";
  if (pathname.startsWith("/security")) return "Security";
  if (pathname.startsWith("/privacy")) return "Privacy";
  if (pathname.startsWith("/terms")) return "Terms";
  if (pathname.startsWith("/legal")) return "Legal";
  return undefined;
}

export function Navbar() {
  const pathname = usePathname();
  const authenticated = useIsAuthenticated();
  const crumb = resolveNavbarCrumb(pathname);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-bg-base/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
        {/* Brand Logo */}
        <div className="flex items-center lg:min-w-[200px]">
          <KestrelLogo crumb={crumb} className="shrink-0" />
        </div>

        {/* Desktop Nav Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center justify-center gap-5 md:flex lg:gap-8"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              (item.href === "/docs" || item.href === "/blog") &&
              (pathname === item.href || pathname?.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "rounded-[4px] px-1 py-0.5 font-sans text-[13.5px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "font-semibold text-primary hover:text-primary"
                    : "font-normal text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop GitHub, Auth & Primary CTA */}
        <div className="hidden items-center justify-end gap-2.5 md:flex lg:min-w-[200px] lg:gap-3">
          <a
            href={siteConfig.coreRepoUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="KestrelMQ on GitHub"
            className="inline-flex size-9 items-center justify-center rounded-[7px] text-text-secondary transition-colors hover:bg-bg-hover hover:text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <GitHubIcon className="size-[18px]" />
          </a>
          {authenticated ? (
            <Button
              nativeButton={false}
              render={<a href={OPEN_DASHBOARD_URL} />}
              className="h-9 gap-1.5 rounded-[7px] bg-accent-primary px-4 font-sans text-[13px] font-semibold text-[#09090B] shadow-xs hover:bg-accent-primary-hover"
            >
              <span>Open Dashboard →</span>
            </Button>
          ) : (
            <>
          <Button
              variant="ghost"
              nativeButton={false}
              render={<a href={`${DASHBOARD_URL}/login`} />}
              className="h-9 rounded-[7px] px-3.5 font-sans text-[13px] font-medium text-text-secondary hover:bg-bg-hover hover:text-text-primary"
            >
              Sign In
            </Button>
            <Button
              nativeButton={false}
              render={<a href={`${DASHBOARD_URL}/register`} />}
              className="h-9 gap-1.5 rounded-[7px] bg-accent-primary px-4 font-sans text-[13px] font-semibold text-[#09090B] shadow-xs hover:bg-accent-primary-hover"
            >
              <span>Get Started</span>
            </Button>
            </>
          )}
        </div>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2.5 md:hidden">
          {authenticated ? (
            <Button
              size="sm"
              nativeButton={false}
              render={<a href={OPEN_DASHBOARD_URL} />}
              className="h-8 bg-accent-primary px-2.5 font-sans text-xs font-semibold text-[#09090B] hover:bg-accent-primary-hover"
            >
              Open Dashboard →
            </Button>
          ) : (
          <Button
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={<a href={`${DASHBOARD_URL}/login`} />}
              className="h-8 px-2.5 font-sans text-xs font-medium text-text-secondary hover:bg-bg-hover hover:text-text-primary"
            >
              Sign In
            </Button>
          )}
          <MobileNavDrawer />
        </div>
      </div>
    </header>
  );
}
