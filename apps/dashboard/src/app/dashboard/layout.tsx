"use client";

import * as React from "react";
import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Building2, Loader2, Menu, Plus, Zap } from "lucide-react";
import { toast } from "sonner";
import { ProblemDetailsBanner } from "@kestrelmq/ui/components/kestrel/problem-details-banner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@kestrelmq/ui/components/ui/sheet";
import { cn } from "@kestrelmq/ui/lib/utils";
import {
  normalizeProblemError,
  slugifyWorkspaceName,
  type NormalizedProblemError,
} from "@kestrelmq/api-client";
import {
  findActiveNavItem,
  DashboardSidebar,
  DashboardSidebarContent,
  UserProfileMenu,
  WorkspaceSwitcher,
} from "@/components/dashboard/sidebar";
import { MobileTabBar } from "@/components/dashboard/mobile-tab-bar";
import { EmailVerifyBanner } from "@/components/dashboard/email-verify-banner";
import { QuotaBanner } from "@/components/dashboard/quota-banner";
import { WorkspaceSuspendedBanner } from "@/components/dashboard/workspace-suspended-banner";
import { isCloudMode } from "@/config/deployment";
import { RouteEnter } from "@/components/dashboard/route-enter";
import { RouteProgress } from "@/components/dashboard/route-progress";
import { GlobalSearchDialog } from "@/components/dashboard/global-search-dialog";
import { SendTestEventDialog } from "@/components/dashboard/send-test-event-dialog";
import { useAuth } from "@/lib/auth-context";

function FirstWorkspaceOnboardingCard() {
  const { user, createNewWorkspace } = useAuth();
  const [name, setName] = React.useState(() => {
    const first = user?.fullName?.trim().split(/\s+/)[0];
    return first ? `${first} Production` : "Acme Production";
  });
  const [slug, setSlug] = React.useState(() => {
    const first = user?.fullName?.trim().split(/\s+/)[0];
    return slugifyWorkspaceName(first ? `${first} Production` : "Acme Production");
  });
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [isCreating, setIsCreating] = React.useState(false);
  const [error, setError] = React.useState<NormalizedProblemError | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      toast.error("Workspace name must be at least 2 characters.");
      return;
    }

    setIsCreating(true);
    try {
      const explicitSlug =
        slugTouched && slug.trim().length >= 2 ? slug.trim() : undefined;
      const created = await createNewWorkspace({
        name: trimmedName,
        ...(explicitSlug ? { slug: explicitSlug } : {}),
      });
      toast.success(`Workspace "${created.name}" created`, {
        description: `Tenant ${created.slug} is ready on Live API.`,
      });
    } catch (err) {
      const normalized = normalizeProblemError(err, "/v1/workspaces");
      setError(normalized);
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-col gap-5 py-8 sm:py-14">
      <div className="flex flex-col gap-4 rounded-[14px] border border-[#242429] bg-[#101012] p-6 shadow-2xl">
        <div className="flex items-start gap-3.5">
          <div className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-accent-primary/35 bg-state-warn-bg text-accent-primary">
            <Building2 className="size-5" />
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="font-sans text-[17px] font-semibold text-text-primary">
              Create your first workspace
            </h2>
            <p className="font-sans text-[13px] leading-[1.55] text-text-secondary">
              Your operator account is connected to the Live API, and currently
              has <span className="font-semibold text-text-primary">0 workspaces</span>.
              Provision an isolated tenant workspace to start routing events,
              managing schemas, and inspecting deliveries.
            </p>
          </div>
        </div>

        {error && (
          <ProblemDetailsBanner
            problem={error.problem}
            headers={error.headers}
          />
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-1">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="onboard-ws-name"
              className="font-sans text-[12px] font-medium text-text-secondary"
            >
              Workspace name
            </label>
            <input
              id="onboard-ws-name"
              type="text"
              required
              value={name}
              onChange={(e) => {
                const next = e.target.value;
                setName(next);
                if (!slugTouched) {
                  setSlug(slugifyWorkspaceName(next));
                }
              }}
              placeholder="Acme Commerce"
              className="h-[40px] w-full rounded-[8px] border border-[#242429] bg-[#18181B] px-3.5 font-sans text-[13px] text-text-primary placeholder:text-text-muted focus:border-accent-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="onboard-ws-slug"
              className="font-sans text-[12px] font-medium text-text-secondary"
            >
              Workspace slug{" "}
              <span className="font-mono text-[10.5px] text-text-muted">
                (optional — auto-deduplicated if omitted)
              </span>
            </label>
            <input
              id="onboard-ws-slug"
              type="text"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugifyWorkspaceName(e.target.value));
              }}
              placeholder="acme-commerce"
              className="h-[40px] w-full rounded-[8px] border border-[#242429] bg-[#18181B] px-3.5 font-mono text-[12px] text-text-primary placeholder:text-text-muted focus:border-accent-primary focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isCreating}
            className="mt-1 inline-flex h-[42px] w-full items-center justify-center gap-2 rounded-[9px] bg-accent-primary px-4 font-sans text-[13.5px] font-semibold text-[#09090B] transition-colors hover:bg-accent-primary-hover disabled:opacity-60"
          >
            {isCreating ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Creating workspace…</span>
              </>
            ) : (
              <>
                <Plus className="size-4 stroke-[2.5]" />
                <span>Create Workspace</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

function DashboardTopBar({
  onOpenSendTestEvent,
}: {
  onOpenSendTestEvent: () => void;
}) {
  const pathname = usePathname();
  const { activeWorkspace, workspaces, isDemoMode, setDemoMode } = useAuth();
  const noWorkspace = workspaces.length === 0;
  const noWorkspaceTitle = noWorkspace ? "Create a workspace first" : undefined;
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const currentSection = React.useMemo(() => {
    return findActiveNavItem(pathname)?.label ?? "Deliveries";
  }, [pathname]);

  return (
    <>
      {/* Mobile Header (<768px) matching Dashboard — Mobile Top Bar in .pen */}
      <header className="sticky top-0 z-30 flex items-center gap-2.5 border-b border-[#242429] bg-[#09090B]/95 px-4 py-3 backdrop-blur-md md:hidden">
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger
            render={
              <button
                type="button"
                aria-label="Open Control Plane menu"
                className="inline-flex size-[34px] shrink-0 items-center justify-center rounded-[8px] border border-[#242429] bg-[#101012] text-text-primary transition-colors hover:bg-[#18181B]"
              />
            }
          >
            <Menu className="size-4" />
          </SheetTrigger>
          <SheetContent
            side="left"
            showCloseButton={false}
            className="w-[268px] border-r border-[#242429] bg-[#101012] p-0 text-text-primary"
          >
            <SheetHeader className="sr-only">
              <SheetTitle>KestrelMQ Control Plane</SheetTitle>
              <SheetDescription>
                Switch workspaces, navigate sections, or toggle Demo Mode.
              </SheetDescription>
            </SheetHeader>
            <DashboardSidebarContent
              onOpenSendTestEvent={onOpenSendTestEvent}
              onNavigate={() => setMobileMenuOpen(false)}
            />
          </SheetContent>
        </Sheet>

        <div className="min-w-0 flex-1">
          <WorkspaceSwitcher compact />
        </div>

        <span title={noWorkspaceTitle} className="inline-flex shrink-0">
          <button
            type="button"
            onClick={onOpenSendTestEvent}
            disabled={noWorkspace}
            aria-label="Send Test Event"
            className="inline-flex size-[34px] shrink-0 items-center justify-center rounded-[8px] bg-accent-primary text-[#09090B] transition-colors hover:bg-accent-primary-hover disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-accent-primary"
          >
            <Plus className="size-[17px] stroke-[2.5]" />
          </button>
        </span>

        <button type="button" onClick={() => window.dispatchEvent(new Event("kmq:open-search"))} className="rounded-lg border border-[#242429] px-3 py-1.5 text-sm">Search</button>
        <UserProfileMenu />
      </header>

      {/* Desktop Top Bar (>=768px) matching Dashboard — Desktop Top Bar in .pen */}
      <header className="hidden items-center justify-between gap-4 border-b border-[#242429] bg-[#09090B]/90 px-6 py-3.5 backdrop-blur-md md:flex">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-sans text-[13px] text-text-muted">
            {activeWorkspace?.name ?? "Workspace"}
          </span>
          <span className="font-sans text-[13px] text-text-muted">/</span>
          <h1 className="truncate font-sans text-[15px] font-semibold text-text-primary">
            {currentSection}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button type="button" onClick={() => window.dispatchEvent(new Event("kmq:open-search"))} className="rounded-lg border border-[#242429] px-3 py-1.5 text-sm">Search <kbd className="ml-2 text-text-muted">⌘/Ctrl K</kbd></button>
          {/* Quick Mode Pill */}
          {(!isCloudMode || isDemoMode) && (
            <button
              type="button"
              onClick={() => void setDemoMode(!isDemoMode)}
              title="Click to switch between Live API and Demo Mode"
              className={cn(
                "inline-flex items-center gap-2 rounded-[8px] border px-2.5 py-1.5 font-mono text-[11px] transition-colors",
                isDemoMode
                  ? "border-accent-primary/35 bg-state-warn-bg text-accent-primary hover:border-accent-primary/60"
                  : "border-state-success-border bg-state-success-bg text-state-success hover:border-state-success"
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 rounded-full",
                  isDemoMode ? "bg-accent-primary" : "bg-dot-ok"
                )}
              />
              <span>{isDemoMode ? "Demo Mode" : "Live API"}</span>
            </button>
          )}

          <span title={noWorkspaceTitle} className="inline-flex">
            <button
              type="button"
              onClick={onOpenSendTestEvent}
              disabled={noWorkspace}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-[8px] bg-accent-primary px-[15px] font-sans text-[13px] font-semibold text-[#09090B] transition-colors hover:bg-accent-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-accent-primary"
            >
              <Zap className="size-[15px] fill-[#09090B]" />
              <span>Send Test Event</span>
            </button>
          </span>

          <UserProfileMenu />
        </div>
      </header>
    </>
  );
}

function DashboardShellInner({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isLoading, isAuthenticated, isDemoMode, activeWorkspace } = useAuth();
  const [sendEventOpen, setSendEventOpen] = React.useState(false);

  const isEnteringDemo =
    pathname?.replace(/\/+$/, "") === "/dashboard/deliveries" &&
    searchParams.get("demo") === "1";

  const handleOpenSendTestEvent = React.useCallback(() => {
    if (!isDemoMode && !activeWorkspace) {
      toast.info("Create a workspace first", {
        description: "Provision a workspace before sending test events.",
      });
      return;
    }
    setSendEventOpen(true);
  }, [isDemoMode, activeWorkspace]);

  // Listen for child components requesting to open SendTestEventDialog
  React.useEffect(() => {
    window.addEventListener("kmq:open-send-test-event", handleOpenSendTestEvent);
    return () =>
      window.removeEventListener(
        "kmq:open-send-test-event",
        handleOpenSendTestEvent
      );
  }, [handleOpenSendTestEvent]);

  React.useEffect(() => {
    if (!isLoading && !isAuthenticated && !isEnteringDemo) {
      router.replace("/login");
    }
  }, [isLoading, isAuthenticated, isEnteringDemo, router]);

  const showBlockingState = isLoading || !isAuthenticated;
  const needsWorkspaceOnboarding =
    !isLoading && isAuthenticated && !isDemoMode && !activeWorkspace;

  return (
    <div className="flex min-h-dvh w-full bg-[#09090B] text-text-primary">
      <Suspense fallback={null}>
        <RouteProgress />
      </Suspense>
      <Suspense
        fallback={
          <aside className="hidden w-[240px] shrink-0 border-r border-[#242429] bg-[#101012] md:block" />
        }
      >
        <DashboardSidebar onOpenSendTestEvent={handleOpenSendTestEvent} />
      </Suspense>

      <div className="flex min-w-0 flex-1 flex-col">
        <Suspense
          fallback={
            <header className="h-[58px] border-b border-[#242429] bg-[#09090B]" />
          }
        >
          <DashboardTopBar onOpenSendTestEvent={handleOpenSendTestEvent} />
        </Suspense>

        <main className="relative flex-1 px-4 pt-4 pb-24 sm:px-6 md:pt-5 md:pb-8">
          {showBlockingState && (
            <div className="flex min-h-[60dvh] w-full items-center justify-center text-text-secondary">
              <div className="flex items-center gap-2.5 font-mono text-xs">
                <Loader2 className="size-4 animate-spin text-accent-primary" />
                <span>Connecting to KestrelMQ Control Plane…</span>
              </div>
            </div>
          )}

          {needsWorkspaceOnboarding && <FirstWorkspaceOnboardingCard />}

          <div
            className={cn(
              (showBlockingState || needsWorkspaceOnboarding) && "hidden"
            )}
          >
            {!showBlockingState && !needsWorkspaceOnboarding && (
              <>
                <EmailVerifyBanner className="mb-4" />
                {isCloudMode && <WorkspaceSuspendedBanner className="mb-5" />}
                <QuotaBanner className="mb-5" />
              </>
            )}
            <RouteEnter>{children}</RouteEnter>
          </div>
        </main>
      </div>

      <Suspense fallback={null}>
        <MobileTabBar onOpenSendTestEvent={handleOpenSendTestEvent} />
      </Suspense>

      <GlobalSearchDialog />
      <SendTestEventDialog
        open={sendEventOpen}
        onOpenChange={setSendEventOpen}
      />
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh w-full bg-[#09090B] text-text-primary" />
      }
    >
      <DashboardShellInner>{children}</DashboardShellInner>
    </Suspense>
  );
}
