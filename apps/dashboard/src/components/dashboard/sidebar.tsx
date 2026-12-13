"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  Braces,
  Check,
  ChevronsUpDown,
  CreditCard,
  Download,
  GitBranch,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Plus,
  Settings,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@kestrelmq/ui/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@kestrelmq/ui/components/ui/dropdown-menu";
import { Switch } from "@kestrelmq/ui/components/ui/switch";
import { KestrelLogo } from "@kestrelmq/ui/components/logo";
import { WEB_URL } from "@kestrelmq/ui/config/site";
import { cn } from "@kestrelmq/ui/lib/utils";
import {
  KESTREL_API_URL,
  normalizeProblemError,
  PLAN_RATE_LIMIT_LABELS,
  resolveWorkspacePlan,
  slugifyWorkspaceName,
} from "@kestrelmq/api-client";
import { isCloudMode } from "@/config/deployment";
import { useAuth } from "@/lib/auth-context";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  matchPrefixes: string[];
}

export const DASHBOARD_NAV_ITEMS: DashboardNavItem[] = [
  {
    label: "Deliveries",
    href: "/dashboard/deliveries",
    icon: LayoutDashboard,
    matchPrefixes: ["/dashboard/deliveries"],
  },
  {
    label: "Routing Rules",
    href: "/dashboard/rules",
    icon: GitBranch,
    matchPrefixes: ["/dashboard/rules"],
  },
  {
    label: "Event Schemas",
    href: "/dashboard/schemas",
    icon: Braces,
    matchPrefixes: ["/dashboard/schemas"],
  },
  {
    label: "Inbound & Keys",
    href: "/dashboard/inbound",
    icon: Download,
    matchPrefixes: ["/dashboard/inbound", "/dashboard/keys"],
  },
  {
    label: "Settings",
    href: "/dashboard/settings",
    icon: Settings,
    matchPrefixes: ["/dashboard/settings"],
  },
  // Billing exists only on KestrelMQ Cloud; self-hosted builds never list or route it.
  ...(isCloudMode
    ? [
        {
          label: "Billing",
          href: "/settings/billing",
          icon: CreditCard,
          matchPrefixes: ["/settings/billing", "/dashboard/settings/billing"],
        },
      ]
    : []),
];

/** The item with the longest matching prefix wins, so nested routes light up only one entry. */
export function findActiveNavItem(
  pathname: string | null
): DashboardNavItem | undefined {
  let active: DashboardNavItem | undefined;
  let activeLength = 0;
  for (const item of DASHBOARD_NAV_ITEMS) {
    for (const prefix of item.matchPrefixes) {
      const matches =
        pathname === prefix || pathname?.startsWith(`${prefix}/`);
      if (matches && prefix.length > activeLength) {
        active = item;
        activeLength = prefix.length;
      }
    }
  }
  return active;
}

export function getInitials(fullName?: string | null, email?: string | null): string {
  const source = (fullName || email || "KM").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export interface WorkspaceSwitcherProps {
  compact?: boolean;
  className?: string;
}

export function WorkspaceSwitcher({
  compact = false,
  className,
}: WorkspaceSwitcherProps) {
  const { workspaces, activeWorkspace, selectWorkspace, createNewWorkspace } =
    useAuth();

  const [createOpen, setCreateOpen] = React.useState(false);
  const [wsName, setWsName] = React.useState("");
  const [wsSlug, setWsSlug] = React.useState("");
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [isCreating, setIsCreating] = React.useState(false);
  const [createError, setCreateError] = React.useState<string | null>(null);

  function handleOpenCreate() {
    setWsName("");
    setWsSlug("");
    setSlugTouched(false);
    setCreateError(null);
    setCreateOpen(true);
  }

  async function handleCreateSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateError(null);

    const trimmedName = wsName.trim();
    if (trimmedName.length < 2) {
      setCreateError("Workspace name must be at least 2 characters.");
      return;
    }

    setIsCreating(true);
    try {
      const explicitSlug =
        slugTouched && wsSlug.trim().length >= 2 ? wsSlug.trim() : undefined;
      const created = await createNewWorkspace({
        name: trimmedName,
        ...(explicitSlug ? { slug: explicitSlug } : {}),
      });
      toast.success(`Workspace "${created.name}" created`, {
        description: `Switched active workspace to ${created.slug}.`,
      });
      setCreateOpen(false);
    } catch (err) {
      const normalized = normalizeProblemError(err, "/v1/workspaces");
      setCreateError(normalized.problem.detail ?? normalized.problem.title);
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setIsCreating(false);
    }
  }

  const currentPlan = resolveWorkspacePlan(activeWorkspace?.plan);
  const rateLimitText = activeWorkspace
    ? `${currentPlan} · ${PLAN_RATE_LIMIT_LABELS[currentPlan]}`
    : "No workspace yet · Click to create";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              type="button"
              aria-label="Switch workspace"
              className={cn(
                "flex w-full items-center justify-between gap-2.5 rounded-[9px] border border-[#242429] bg-[#18181B] text-left transition-colors hover:border-[#3F3F46] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                compact ? "h-[34px] px-2.5 py-1.5" : "px-3 py-2.5",
                className
              )}
            />
          }
        >
          {compact ? (
            <>
              <span
                aria-hidden="true"
                className="size-1.5 shrink-0 rounded-full bg-accent-primary"
              />
              <span className="min-w-0 flex-1 truncate font-sans text-[12.5px] font-semibold text-text-primary">
                {activeWorkspace?.name ?? "Select Workspace"}
              </span>
              <ChevronsUpDown className="size-[13px] shrink-0 text-text-muted" />
            </>
          ) : (
            <>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate font-sans text-[13px] font-semibold text-text-primary">
                  {activeWorkspace?.name ?? "Create Workspace"}
                </span>
                <span className="truncate font-mono text-[9.5px] text-text-muted">
                  {rateLimitText}
                </span>
              </div>
              <ChevronsUpDown className="size-[15px] shrink-0 text-text-muted" />
            </>
          )}
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="start"
          sideOffset={6}
          className="w-[228px] rounded-[10px] border border-[#242429] bg-[#18181B] p-1.5 text-text-primary shadow-xl ring-0"
        >
          {workspaces.map((ws) => {
            const isSelected = ws.id === activeWorkspace?.id;
            return (
              <DropdownMenuItem
                key={ws.id}
                onClick={() => {
                  selectWorkspace(ws.id);
                  toast.info(`Switched to ${ws.name}`);
                }}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-2.5 rounded-[7px] px-2.5 py-2",
                  isSelected
                    ? "bg-[#101012] text-text-primary"
                    : "text-text-secondary hover:bg-[#101012]/60 hover:text-text-primary"
                )}
              >
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span
                    className={cn(
                      "truncate font-sans text-[12.5px]",
                      isSelected
                        ? "font-semibold text-text-primary"
                        : "font-normal text-text-secondary"
                    )}
                  >
                    {ws.name}
                  </span>
                  <span className="font-mono text-[9.5px] text-text-muted">
                    {ws.plan}
                  </span>
                </div>
                {isSelected && (
                  <Check className="size-3.5 shrink-0 text-accent-primary" />
                )}
              </DropdownMenuItem>
            );
          })}

          {/* Cloud workspaces are provisioned at registration; no create endpoint yet. */}
          {!isCloudMode && (
            <>
              <DropdownMenuSeparator className="my-1 bg-[#242429]" />

              <DropdownMenuItem
                onClick={handleOpenCreate}
                className="flex cursor-pointer items-center gap-2 rounded-[7px] px-2.5 py-2 font-sans text-[12.5px] font-medium text-accent-primary focus:bg-[#101012] focus:text-accent-primary"
              >
                <Plus className="size-3.5 text-accent-primary" />
                <span>Create Workspace</span>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Create Workspace Dialog (POST /v1/workspaces) */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent
          showCloseButton={false}
          className="w-full max-w-[calc(100%-2rem)] gap-0 overflow-hidden rounded-[14px] border border-[#242429] bg-[#101012] p-0 text-text-primary shadow-2xl ring-0 sm:max-w-[440px]"
        >
          <div className="flex items-center justify-between border-b border-[#242429] px-[18px] py-4">
            <DialogTitle className="font-sans text-[14.5px] font-semibold text-text-primary">
              Create Workspace
            </DialogTitle>
            <DialogClose
              render={
                <button
                  type="button"
                  aria-label="Close"
                  className="inline-flex size-7 items-center justify-center rounded-[6px] text-text-muted transition-colors hover:bg-[#18181B] hover:text-text-primary"
                />
              }
            >
              <X className="size-4" />
            </DialogClose>
          </div>

          <DialogDescription className="sr-only">
            Create an isolated tenant workspace with its own integrations,
            routing rules, schemas, and webhook signing secret.
          </DialogDescription>

          <form onSubmit={handleCreateSubmit} className="flex flex-col">
            <div className="flex flex-col gap-4 p-[18px]">
              <p className="font-sans text-[12.5px] leading-[1.55] text-text-secondary">
                Every integration, schema contract, routing rule, and API key is
                strictly isolated by{" "}
                <code className="rounded bg-[#18181B] px-1 py-0.5 font-mono text-[11px] text-text-primary">
                  workspaceId
                </code>
                .
              </p>

              {createError && (
                <div className="rounded-[8px] border border-state-error-border bg-state-error-bg px-3 py-2.5 font-sans text-[12px] text-state-error">
                  {createError}
                </div>
              )}

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="new-ws-name"
                  className="font-sans text-[11.5px] font-medium text-text-secondary"
                >
                  Workspace name
                </label>
                <input
                  id="new-ws-name"
                  type="text"
                  required
                  placeholder="Payments EU"
                  value={wsName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setWsName(val);
                    if (!slugTouched) {
                      setWsSlug(slugifyWorkspaceName(val));
                    }
                  }}
                  className="h-[40px] w-full rounded-[8px] border border-[#242429] bg-[#18181B] px-[13px] font-sans text-[13px] text-text-primary placeholder:text-text-muted focus:border-accent-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="new-ws-slug"
                  className="font-sans text-[11.5px] font-medium text-text-secondary"
                >
                  Workspace slug
                </label>
                <input
                  id="new-ws-slug"
                  type="text"
                  placeholder="payments-eu"
                  value={wsSlug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setWsSlug(slugifyWorkspaceName(e.target.value));
                  }}
                  className="h-[40px] w-full rounded-[8px] border border-[#242429] bg-[#18181B] px-[13px] font-mono text-[12px] text-text-primary placeholder:text-text-muted focus:border-accent-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#242429] bg-[#18181B] px-[18px] py-3.5">
              <DialogClose
                render={
                  <button
                    type="button"
                    className="inline-flex h-9 items-center justify-center rounded-[8px] border border-[#242429] bg-transparent px-4 font-sans text-[12.5px] font-semibold text-text-primary transition-colors hover:bg-[#101012]"
                  />
                }
              >
                Cancel
              </DialogClose>
              <button
                type="submit"
                disabled={isCreating}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-[8px] bg-accent-primary px-4 font-sans text-[12.5px] font-semibold text-[#09090B] transition-colors hover:bg-accent-primary-hover disabled:opacity-60"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Creating…</span>
                  </>
                ) : (
                  <span>Create Workspace</span>
                )}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function UserProfileMenu() {
  const router = useRouter();
  const { user, logout, isDemoMode } = useAuth();
  const initials = getInitials(user?.fullName, user?.email);

  async function handleSignOut() {
    await logout();
    toast.success("Signed out");
    router.push("/login");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label="Account menu"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-[#242429] bg-[#18181B] font-sans text-[11px] font-semibold text-text-primary transition-colors hover:border-accent-primary/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          />
        }
      >
        {initials}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-[244px] rounded-[10px] border border-[#242429] bg-[#18181B] p-1.5 text-text-primary shadow-xl ring-0"
      >
        <div className="flex items-center gap-2.5 px-2.5 py-2">
          <span className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-full border border-[#242429] bg-[#101012] font-sans text-[11px] font-semibold text-text-secondary">
            {initials}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate font-sans text-[12.5px] font-semibold text-text-primary">
              {user?.fullName ?? "Operator"}
            </span>
            <span className="truncate font-mono text-[9.5px] text-text-muted">
              {user?.email ?? (isDemoMode ? "ops@example.com" : "")}
            </span>
          </div>
        </div>

        <DropdownMenuSeparator className="my-1 bg-[#242429]" />

        <DropdownMenuItem
          render={<Link href="/dashboard/settings" />}
          className="flex cursor-pointer items-center gap-2.5 rounded-[7px] px-2.5 py-2 font-sans text-[12.5px] text-text-secondary focus:bg-[#101012] focus:text-text-primary"
        >
          <Settings className="size-3.5 text-text-muted" />
          <span>Workspace Settings</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          render={<Link href="/dashboard/inbound#api-keys" />}
          className="flex cursor-pointer items-center gap-2.5 rounded-[7px] px-2.5 py-2 font-sans text-[12.5px] text-text-secondary focus:bg-[#101012] focus:text-text-primary"
        >
          <KeyRound className="size-3.5 text-text-muted" />
          <span>API Keys</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          render={<a href={`${WEB_URL}/docs`} />}
          className="flex cursor-pointer items-center gap-2.5 rounded-[7px] px-2.5 py-2 font-sans text-[12.5px] text-text-secondary focus:bg-[#101012] focus:text-text-primary"
        >
          <BookOpen className="size-3.5 text-text-muted" />
          <span className="flex-1">Fumadocs Guide</span>
          <ArrowUpRight className="size-3.5 text-text-muted" />
        </DropdownMenuItem>

        <DropdownMenuSeparator className="my-1 bg-[#242429]" />

        <DropdownMenuItem
          onClick={() => void handleSignOut()}
          className="flex cursor-pointer items-center gap-2.5 rounded-[7px] px-2.5 py-2 font-sans text-[12.5px] text-dot-err focus:bg-state-error-bg focus:text-dot-err"
        >
          <LogOut className="size-3.5 text-dot-err" />
          <span>Sign Out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export interface DashboardSidebarProps {
  onOpenSendTestEvent: () => void;
  onNavigate?: () => void;
  className?: string;
}

export function DashboardSidebarContent({
  onOpenSendTestEvent,
  onNavigate,
}: {
  onOpenSendTestEvent: () => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { isDemoMode, setDemoMode, isAuthenticated, workspaces } = useAuth();
  const noWorkspace = workspaces.length === 0;

  async function handleToggleDemoMode(checked: boolean) {
    const switched = await setDemoMode(checked);
    if (!checked && switched && !isAuthenticated) {
      router.push("/login");
    }
  }

  return (
    <div className="flex h-full min-w-0 flex-col overflow-y-auto wrap-anywhere bg-[#101012] text-text-primary">
      {/* Brand Logo */}
      <div className="flex items-center justify-between px-[18px] pt-[18px] pb-3.5">
        <KestrelLogo
          href="/dashboard/deliveries"
          size="sm"
          onClick={onNavigate}
        />
      </div>

      {/* Workspace Switcher */}
      <div className="px-3.5">
        <WorkspaceSwitcher />
      </div>

      {/* Accent + Send Test Event CTA */}
      <div className="px-3.5 pt-3">
        <span
          title={noWorkspace ? "Create a workspace first" : undefined}
          className="block"
        >
          <button
            type="button"
            disabled={noWorkspace}
            onClick={() => {
              onNavigate?.();
              onOpenSendTestEvent();
            }}
            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-[8px] bg-accent-primary px-3.5 font-sans text-[13px] font-semibold text-[#09090B] shadow-xs transition-colors hover:bg-accent-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-accent-primary"
          >
            <Plus className="size-4 stroke-[2.5]" />
            <span>Send Test Event</span>
          </button>
        </span>
      </div>

      {/* 5 Primary Control Plane Navigation Sections */}
      <nav
        aria-label="Control Plane navigation"
        className="flex flex-col gap-0.5 px-3.5 py-4"
      >
        {DASHBOARD_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item === findActiveNavItem(pathname);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-2.5 rounded-[8px] px-2.5 py-[9px] font-sans text-[13px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isActive
                  ? "bg-[#18181B] font-semibold text-text-primary"
                  : "font-normal text-text-secondary hover:bg-[#18181B]/60 hover:text-text-primary"
              )}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="h-3.5 w-0.5 shrink-0 rounded-full bg-accent-primary"
                />
              )}
              <Icon
                aria-hidden="true"
                className={cn(
                  "size-[15px] shrink-0 transition-colors",
                  isActive
                    ? "text-accent-primary"
                    : "text-text-muted group-hover:text-text-secondary"
                )}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="flex-1" />

      {/* Sidebar Footer: Mode Indicator + Toggle (Live API / Demo Mode) & MCP Status */}
      <div className="flex flex-col gap-2.5 border-t border-[#242429] px-3.5 pt-3.5 pb-[18px]">
        <div className="flex items-center justify-between gap-2.5 rounded-[8px] border border-[#242429] bg-[#18181B] px-[11px] py-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span
              aria-hidden="true"
              className={cn(
                "size-2 shrink-0 rounded-full",
                isDemoMode ? "bg-accent-primary" : "bg-dot-ok"
              )}
            />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate font-sans text-[11.5px] font-semibold text-text-primary">
                {isDemoMode ? "Demo Mode" : "Live API"}
              </span>
              <span className="truncate font-mono text-[9.5px] text-text-muted">
                {isDemoMode
                  ? "Stateful mock SDK"
                  : KESTREL_API_URL.replace(/^https?:\/\//, "")}
              </span>
            </div>
          </div>

          {(!isCloudMode || isDemoMode) && (
            <Switch
              size="sm"
              aria-label="Toggle Demo Mode"
              checked={isDemoMode}
              onCheckedChange={(checked) => void handleToggleDemoMode(checked)}
            />
          )}
        </div>

        <div className="flex items-center gap-2 rounded-[8px] border border-[#242429] bg-[#18181B]/60 px-[11px] py-2">
          <Zap className="size-3.5 shrink-0 text-accent-agent" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-sans text-[11px] font-medium text-text-secondary">
              MCP Streamable HTTP
            </span>
            <span className="truncate font-mono text-[9.5px] text-text-muted">
              /mcp · 6 tools · 2 resources
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DashboardSidebar({
  onOpenSendTestEvent,
  className,
}: DashboardSidebarProps) {
  return (
    <aside
      aria-label="Control Plane sidebar"
      className={cn(
        "hidden w-[240px] shrink-0 border-r border-[#242429] bg-[#101012] md:sticky md:top-0 md:flex md:h-dvh md:flex-col",
        className
      )}
    >
      <DashboardSidebarContent onOpenSendTestEvent={onOpenSendTestEvent} />
    </aside>
  );
}
