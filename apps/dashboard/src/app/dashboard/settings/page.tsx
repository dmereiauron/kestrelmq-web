"use client";

import * as React from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Loader2,
  Save,
  Server,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AlertsCard } from "@/components/dashboard/alerts-card";
import { getInitials } from "@/components/dashboard/sidebar";
import { ProblemDetailsBanner } from "@kestrelmq/ui/components/kestrel/problem-details-banner";
import { StatusBadge } from "@kestrelmq/ui/components/kestrel/status-badge";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@kestrelmq/ui/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@kestrelmq/ui/components/ui/table";
import { cn } from "@kestrelmq/ui/lib/utils";
import {
  KESTREL_API_URL,
  PLAN_SPECIFICATIONS,
  resolveWorkspacePlan,
  slugifyWorkspaceName,
  type WorkspaceMemberItem,
  type WorkspacePlan,
  type WorkspaceRole,
} from "@kestrelmq/api-client";
import { isCloudMode } from "@/config/deployment";
import { useAuth } from "@/lib/auth-context";
import { useCloudBillingQuery } from "@/lib/queries/billing";
import {
  useChangeMemberRole,
  useInviteMember,
  useMembersQuery,
  useWorkspaceDetailsQuery,
  useRemoveMember,
  useUpdateWorkspaceSettings,
} from "@/lib/queries/workspace-data";

const EMPTY_MEMBERS: WorkspaceMemberItem[] = [];

const ALL_PLANS: readonly WorkspacePlan[] = ["FREE", "PRO"];
const ALL_ROLES: readonly WorkspaceRole[] = ["OWNER", "ADMIN", "VIEWER"];

export default function WorkspaceSettingsPage() {
  const {
    activeWorkspace,
    user,
    isDemoMode,
    setDemoMode,
  } = useAuth();

  const [syncedWsKey, setSyncedWsKey] = React.useState<string>(
    () =>
      `${activeWorkspace?.id ?? ""}:${activeWorkspace?.name ?? ""}:${activeWorkspace?.slug ?? ""}:${activeWorkspace?.plan ?? ""}`
  );
  const [wsName, setWsName] = React.useState(
    () => activeWorkspace?.name ?? ""
  );
  const [wsSlug, setWsSlug] = React.useState(
    () => activeWorkspace?.slug ?? ""
  );
  const [wsPlan, setWsPlan] = React.useState<WorkspacePlan>(
    () => resolveWorkspacePlan(activeWorkspace?.plan)
  );
  const [copiedId, setCopiedId] = React.useState(false);

  const currentWsKey = `${activeWorkspace?.id ?? ""}:${activeWorkspace?.name ?? ""}:${activeWorkspace?.slug ?? ""}:${activeWorkspace?.plan ?? ""}`;
  if (activeWorkspace && syncedWsKey !== currentWsKey) {
    setSyncedWsKey(currentWsKey);
    setWsName(activeWorkspace.name);
    setWsSlug(activeWorkspace.slug);
    setWsPlan(resolveWorkspacePlan(activeWorkspace.plan));
  }

  const detailsQuery = useWorkspaceDetailsQuery();
  const canSelfManagePlan =
    detailsQuery.data?.canSelfManagePlan ??
    activeWorkspace?.canSelfManagePlan ??
    true;
  const showPlanSelector = !isCloudMode && canSelfManagePlan;
  const billing = useCloudBillingQuery().data;
  const deliveriesPercent =
    billing && billing.includedMonthlyDeliveries > 0
      ? Math.min(
          100,
          (billing.currentMonthDeliveries / billing.includedMonthlyDeliveries) *
            100
        )
      : 0;
  const membersQuery = useMembersQuery();
  const members = membersQuery.data ?? EMPTY_MEMBERS;
  const isLoadingMembers = membersQuery.isLoading;
  const updateSettings = useUpdateWorkspaceSettings();
  const inviteMember = useInviteMember();
  const changeRole = useChangeMemberRole();
  const removeMember = useRemoveMember();

  const isSavingWs = updateSettings.isPending;
  const apiError =
    updateSettings.problemError ??
    changeRole.problemError ??
    removeMember.problemError ??
    membersQuery.problemError;
  const busyMemberId =
    (changeRole.isPending && changeRole.variables?.member.id) ||
    (removeMember.isPending && removeMember.variables?.id) ||
    null;

  // Invite Member Dialog state
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviteRole, setInviteRole] = React.useState<WorkspaceRole>("ADMIN");
  const isInviting = inviteMember.isPending;
  const inviteError = inviteMember.problemError;

  async function handleCopyWorkspaceId() {
    if (!activeWorkspace) return;
    try {
      await navigator.clipboard.writeText(activeWorkspace.id);
      setCopiedId(true);
      toast.success("Workspace ID copied");
      window.setTimeout(() => setCopiedId(false), 1600);
    } catch {
      toast.error("Failed to copy Workspace ID");
    }
  }

  function resetActionErrors() {
    updateSettings.reset();
    changeRole.reset();
    removeMember.reset();
  }

  function handleSaveWorkspace(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeWorkspace) return;
    resetActionErrors();

    const trimmedName = wsName.trim();
    const cleanedSlug = slugifyWorkspaceName(wsSlug || trimmedName);
    if (trimmedName.length < 2) {
      toast.error("Workspace name must be at least 2 characters");
      return;
    }

    updateSettings.mutate(
      {
        name: trimmedName,
        slug: cleanedSlug,
        ...(canSelfManagePlan ? { plan: wsPlan } : {}),
      },
      {
        onSuccess: () => {
          toast.success("Workspace settings saved", {
            description: `${trimmedName} · ${wsPlan} (${PLAN_SPECIFICATIONS[wsPlan].rateLimitPerMin.toLocaleString()} req/min)`,
          });
        },
      }
    );
  }

  function handleInviteSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    inviteMember.reset();

    const email = inviteEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Enter a valid operator email address");
      return;
    }

    inviteMember.mutate(
      { email, role: inviteRole },
      {
        onSuccess: (added) => {
          toast.success(`Added ${added.email} as ${added.role}`);
          setInviteOpen(false);
          setInviteEmail("");
        },
      }
    );
  }

  function handleRoleChange(member: WorkspaceMemberItem, nextRole: WorkspaceRole) {
    if (member.role === nextRole) return;
    resetActionErrors();
    changeRole.mutate(
      { member, role: nextRole },
      {
        onSuccess: () =>
          toast.success(`Updated ${member.fullName} to ${nextRole}`),
      }
    );
  }

  function handleRemoveMember(member: WorkspaceMemberItem) {
    resetActionErrors();
    removeMember.mutate(member, {
      onSuccess: () =>
        toast.success(`Removed ${member.email} from workspace`),
    });
  }

  const activeSpec = PLAN_SPECIFICATIONS[wsPlan];
  const simulatedWindowUsage =
    wsPlan === "PRO" ? 184 : 19;
  const usagePercent = Math.min(
    100,
    Math.round((simulatedWindowUsage / activeSpec.rateLimitPerMin) * 100)
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-sans text-[16px] font-semibold text-text-primary">
            Settings & Team
          </h2>
          <p className="font-sans text-[12.5px] text-text-muted">
            Workspace identifiers, sliding-window rate limits, audit retention,
            and RBAC members.
          </p>
        </div>

        <StatusBadge
          status={wsPlan}
          label={`${wsPlan} · ${activeSpec.rateLimitPerMin.toLocaleString()} req/min`}
        />
      </div>

      {apiError && (
        <ProblemDetailsBanner
          problem={apiError.problem}
          description={apiError.problem.detail}
          headers={apiError.headers}
          showProblemJson={!apiError.isNetworkError}
        />
      )}

      {/* Two-Column Responsive Layout matching Workspace Settings — Desktop & Mobile */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* LEFT COLUMN: Workspace Form + RBAC Team Members */}
        <div className="flex flex-col gap-5">
          {/* Workspace General Card */}
          <form
            onSubmit={handleSaveWorkspace}
            className="flex flex-col overflow-hidden rounded-[12px] border border-[#242429] bg-[#101012]"
          >
            <div className="flex flex-col gap-0.5 border-b border-[#242429] px-5 py-4">
              <h3 className="font-sans text-[14px] font-semibold text-text-primary">
                Workspace
              </h3>
              <p className="font-sans text-xs text-text-muted">
                General information, tenant identifiers, and active quota tier
              </p>
            </div>

            <div className="flex flex-col gap-4 p-5">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="ws-settings-name"
                    className="font-sans text-[11.5px] font-medium text-text-secondary"
                  >
                    Workspace name
                  </label>
                  <input
                    id="ws-settings-name"
                    type="text"
                    required
                    value={wsName}
                    onChange={(e) => setWsName(e.target.value)}
                    className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-sans text-[13px] text-text-primary focus:border-accent-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="ws-settings-slug"
                    className="font-sans text-[11.5px] font-medium text-text-secondary"
                  >
                    Slug
                  </label>
                  <input
                    id="ws-settings-slug"
                    type="text"
                    required
                    value={wsSlug}
                    onChange={(e) =>
                      setWsSlug(slugifyWorkspaceName(e.target.value))
                    }
                    className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                  />
                  <span className="font-mono text-[10px] text-text-muted">
                    Used in workspace URLs and CLI metadata
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <span className="font-sans text-[11.5px] font-medium text-text-secondary">
                    Workspace ID (`X-Workspace-Id`)
                  </span>
                  <div className="flex h-[40px] items-center justify-between gap-2 rounded-[8px] border border-[#242429] bg-[#18181B] px-3">
                    <span className="truncate font-mono text-xs text-text-secondary">
                      {activeWorkspace?.id ?? "—"}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyWorkspaceId()}
                      aria-label="Copy Workspace ID"
                      className="inline-flex size-6 shrink-0 items-center justify-center rounded text-text-muted hover:text-text-primary"
                    >
                      {copiedId ? (
                        <Check className="size-3.5 text-dot-ok" />
                      ) : (
                        <Copy className="size-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="font-sans text-[11.5px] font-medium text-text-secondary">
                    Created
                  </span>
                  <div className="flex h-[40px] items-center rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-secondary">
                    {activeWorkspace?.createdAt
                      ? new Date(activeWorkspace.createdAt)
                          .toISOString()
                          .slice(0, 10)
                      : "2026-11-28"}{" "}
                    · role: {activeWorkspace?.role ?? "OWNER"}
                  </div>
                </div>
              </div>

              {/* Plan Tier Selector (FREE / PRO) */}
              {showPlanSelector && (
                <div className="flex flex-col gap-2">
                  <span className="font-sans text-[11.5px] font-medium text-text-secondary">
                    Workspace Plan (Rate Limit & Audit Log Retention)
                  </span>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {ALL_PLANS.map((planOption) => {
                      const spec = PLAN_SPECIFICATIONS[planOption];
                      const selected = wsPlan === planOption;
                      return (
                        <button
                          key={planOption}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setWsPlan(planOption)}
                          className={cn(
                            "flex flex-col items-start gap-1.5 rounded-[10px] border p-3 text-left transition-colors",
                            selected
                              ? "border-accent-primary bg-state-warn-bg"
                              : "border-[#242429] bg-[#18181B] hover:border-[#3F3F46]"
                          )}
                        >
                          <div className="flex w-full items-center justify-between">
                            <StatusBadge status={planOption} size="sm" />
                            {selected && (
                              <Check className="size-3.5 text-accent-primary" />
                            )}
                          </div>
                          <span className="font-mono text-xs font-semibold text-text-primary">
                            {spec.rateLimitPerMin.toLocaleString()} req/min
                          </span>
                          <span className="font-mono text-[10.5px] text-text-muted">
                            {spec.retentionDays}-day log retention
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#242429] bg-[#18181B] px-5 py-3.5">
              <span className="font-sans text-xs text-text-muted">
                Changes apply immediately to new deliveries
              </span>
              <button
                type="submit"
                disabled={isSavingWs}
                className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-accent-primary px-4 font-sans text-[12.5px] font-semibold text-[#09090B] transition-colors hover:bg-accent-primary-hover disabled:opacity-50"
              >
                {isSavingWs ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Save className="size-3.5" />
                )}
                <span>Save Changes</span>
              </button>
            </div>
          </form>

          <AlertsCard canManage={activeWorkspace?.role !== "VIEWER"} />

          {/* Team Members RBAC Card */}
          <div className="flex flex-col overflow-hidden rounded-[12px] border border-[#242429] bg-[#101012]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#242429] px-5 py-4">
              <div className="flex flex-col gap-0.5">
                <h3 className="font-sans text-[14px] font-semibold text-text-primary">
                  Team Members ({members.length})
                </h3>
                <p className="font-sans text-xs text-text-muted">
                  Role-based access control (`OWNER` &gt; `ADMIN` &gt; `VIEWER`)
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  inviteMember.reset();
                  setInviteEmail("");
                  setInviteRole("ADMIN");
                  setInviteOpen(true);
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-[7px] bg-accent-primary px-3 font-sans text-xs font-semibold text-[#09090B] transition-colors hover:bg-accent-primary-hover"
              >
                <UserPlus className="size-3.5" />
                <span>Invite Member</span>
              </button>
            </div>

            {isLoadingMembers ? (
              <div className="flex items-center justify-center gap-2 py-12 font-mono text-xs text-text-muted">
                <Loader2 className="size-4 animate-spin text-accent-primary" />
                <span>Loading workspace members…</span>
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden sm:block">
                  <Table>
                    <TableHeader className="bg-[#18181B]">
                      <TableRow className="border-[#242429] hover:bg-transparent">
                        <TableHead className="px-5 font-mono text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                          Member
                        </TableHead>
                        <TableHead className="px-4 font-mono text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                          Role
                        </TableHead>
                        <TableHead className="px-4 font-mono text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                          Activity
                        </TableHead>
                        <TableHead className="px-5 text-right font-mono text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {members.map((member) => {
                        const isSelf =
                          user?.email &&
                          member.email.toLowerCase() ===
                            user.email.toLowerCase();

                        return (
                          <TableRow
                            key={member.id}
                            className="border-[#242429] hover:bg-[#18181B]/45"
                          >
                            <TableCell className="px-5 py-3">
                              <div className="flex items-center gap-2.5">
                                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-[#242429] bg-[#18181B] font-sans text-[11px] font-semibold text-text-secondary">
                                  {getInitials(member.fullName, member.email)}
                                </span>
                                <div className="flex min-w-0 flex-col">
                                  <span className="truncate font-sans text-[13px] font-medium text-text-primary">
                                    {member.fullName}
                                    {isSelf && (
                                      <span className="ml-1.5 font-mono text-[10px] text-text-muted">
                                        (you)
                                      </span>
                                    )}
                                  </span>
                                  <span className="truncate font-mono text-[10.5px] text-text-muted">
                                    {member.email}
                                  </span>
                                </div>
                              </div>
                            </TableCell>

                            <TableCell className="px-4 py-3">
                              <StatusBadge status={member.role} size="sm" />
                            </TableCell>

                            <TableCell className="px-4 py-3 font-mono text-[11px] text-text-muted">
                              {member.lastActiveLabel ??
                                new Date(member.createdAt)
                                  .toISOString()
                                  .slice(0, 10)}
                            </TableCell>

                            <TableCell className="px-5 py-3 text-right">
                              <div className="inline-flex items-center justify-end gap-2">
                                <select
                                  aria-label={`Change role for ${member.email}`}
                                  value={member.role}
                                  disabled={busyMemberId === member.id}
                                  onChange={(e) =>
                                    void handleRoleChange(
                                      member,
                                      e.target.value as WorkspaceRole
                                    )
                                  }
                                  className="h-7 rounded-[6px] border border-[#242429] bg-[#18181B] px-2 font-mono text-[11px] text-text-secondary focus:border-accent-primary focus:outline-none disabled:opacity-50"
                                >
                                  {ALL_ROLES.map((r) => (
                                    <option key={r} value={r}>
                                      {r}
                                    </option>
                                  ))}
                                </select>

                                <button
                                  type="button"
                                  disabled={
                                    busyMemberId === member.id ||
                                    Boolean(isSelf && member.role === "OWNER")
                                  }
                                  onClick={() =>
                                    void handleRemoveMember(member)
                                  }
                                  aria-label={`Remove ${member.email}`}
                                  title={
                                    isSelf && member.role === "OWNER"
                                      ? "Primary OWNER cannot remove themselves"
                                      : "Remove member"
                                  }
                                  className="inline-flex size-7 items-center justify-center rounded-[6px] border border-[#242429] bg-[#18181B] text-text-muted transition-colors hover:border-state-error-border hover:text-dot-err disabled:pointer-events-none disabled:opacity-35"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile Member Rows (<640px) */}
                <div className="divide-y divide-[#242429] sm:hidden">
                  {members.map((member) => (
                    <div key={member.id} className="flex flex-col gap-2.5 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-[#242429] bg-[#18181B] font-sans text-[10.5px] font-semibold text-text-secondary">
                            {getInitials(member.fullName, member.email)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-sans text-[13px] font-medium text-text-primary">
                              {member.fullName}
                            </p>
                            <p className="truncate font-mono text-[10.5px] text-text-muted">
                              {member.email}
                            </p>
                          </div>
                        </div>
                        <StatusBadge status={member.role} size="sm" />
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <select
                          aria-label={`Role for ${member.email}`}
                          value={member.role}
                          disabled={busyMemberId === member.id}
                          onChange={(e) =>
                            void handleRoleChange(
                              member,
                              e.target.value as WorkspaceRole
                            )
                          }
                          className="h-7 rounded-[6px] border border-[#242429] bg-[#18181B] px-2 font-mono text-[11px] text-text-secondary"
                        >
                          {ALL_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={busyMemberId === member.id}
                          onClick={() => void handleRemoveMember(member)}
                          className="inline-flex h-7 items-center rounded-[6px] border border-[#242429] bg-[#18181B] px-2 font-sans text-xs text-dot-err"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="border-t border-[#242429] bg-[#18181B]/60 px-5 py-3 font-sans text-[11.5px] text-text-muted">
              `OWNER` and `ADMIN` members can mint keys, configure integrations,
              and replay deliveries; `VIEWER` has read-only telemetry & schema
              inference access.
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Plan & Quota + Self-Hosted Override (self-hosted only) */}
        <div className="flex flex-col gap-5">
          {/* Plan & Quota Card */}
          <div className="flex flex-col overflow-hidden rounded-[12px] border border-[#242429] bg-[#101012]">
            <div className="flex items-center justify-between border-b border-[#242429] px-5 py-4">
              <div className="flex flex-col gap-0.5">
                <h3 className="font-sans text-[14px] font-semibold text-text-primary">
                  Plan & Quota
                </h3>
                {!isCloudMode && (
                  <span className="font-mono text-[11px] text-text-muted">
                    {wsPlan} · Redis 60s sliding window
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-4 p-5">
              {isCloudMode ? (
                /* Monthly Delivery Meter (Billing data) */
                !isDemoMode && (
                  <div className="flex flex-col gap-2">
                    <span className="font-mono text-[11px] text-text-primary">
                      {billing
                        ? `${billing.currentMonthDeliveries.toLocaleString()} / ${billing.includedMonthlyDeliveries.toLocaleString()} deliveries this month`
                        : "— deliveries this month"}
                    </span>
                    <div
                      role="progressbar"
                      aria-label="Monthly deliveries used"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(deliveriesPercent)}
                      className="h-2 w-full overflow-hidden rounded-full bg-[#18181B]"
                    >
                      <div
                        style={{ width: `${deliveriesPercent}%` }}
                        className="h-full rounded-full bg-accent-primary transition-all"
                      />
                    </div>
                    <Link
                      href="/dashboard/settings/billing"
                      className="self-start font-sans text-[11.5px] font-medium text-accent-primary hover:underline"
                    >
                      Manage in Billing →
                    </Link>
                  </div>
                )
              ) : (
                /* Sliding Window Meter */
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="text-text-secondary">
                        API quota · {activeSpec.rateLimitPerMin.toLocaleString()} /
                        60s
                      </span>
                      <span className="text-text-primary">
                        {simulatedWindowUsage} /{" "}
                        {activeSpec.rateLimitPerMin.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#18181B]">
                      <div
                        style={{ width: `${Math.max(8, usagePercent)}%` }}
                        className="h-full rounded-full bg-accent-primary transition-all"
                      />
                    </div>
                    <span className="font-sans text-[11px] text-text-muted">
                      Rejected requests are not added to the window · `Retry-After`
                      returned on `429`.
                    </span>
                  </div>
              )}

              {/* Plan Tier Matrix */}
              <div className="divide-y divide-[#242429] rounded-[9px] border border-[#242429] bg-[#18181B] font-mono text-xs">
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="font-sans text-text-secondary">
                    {isCloudMode ? "Rate limit" : "Rate limit (`FREE` / `PRO`)"}
                  </span>
                  <span className="text-text-primary">
                    {isCloudMode
                      ? `${activeSpec.rateLimitPerMin.toLocaleString()} req/min`
                      : "60 / 3,000 req/min"}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="font-sans text-text-secondary">
                    Attempt log retention
                  </span>
                  <span className="text-accent-primary">
                    {activeSpec.retentionDays} days
                    {!isCloudMode && " (7 / 30 / 90d)"}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="font-sans text-text-secondary">
                    Retry budget
                  </span>
                  <span className="text-text-primary">
                    5 attempts + deliveries-dlq
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="font-sans text-text-secondary">
                    Workspace members
                  </span>
                  <span className="text-text-primary">
                    {members.length} active
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Self-Hosted Override + Connection Mode Card */}
          {!isCloudMode && (
            <div className="flex flex-col gap-3.5 rounded-[12px] border border-[#242429] bg-[#101012] p-5">
              <div className="flex items-center gap-2">
                <Server className="size-4 text-accent-agent" />
                <h3 className="font-sans text-[13.5px] font-semibold text-text-primary">
                  Self-hosted environment
                </h3>
              </div>
              <p className="font-sans text-xs leading-[1.6] text-text-secondary">
                Raise sliding-window quotas globally in `.env` or promote
                `workspaces.plan` directly in PostgreSQL (cached in Redis for
                `300s`).
              </p>
              <div className="flex flex-col gap-1 rounded-[8px] border border-[#242429] bg-[#18181B] p-3 font-mono text-[11px] text-text-secondary">
                <span>RATE_LIMIT_WINDOW_MS=60000</span>
                <span>RATE_LIMIT_FREE_MAX=60</span>
                <span>RATE_LIMIT_PRO_MAX=3000</span>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[#242429] pt-3">
                <div className="flex min-w-0 flex-col">
                  <span className="font-sans text-xs font-medium text-text-primary">
                    {isDemoMode ? "Demo Mode Active" : "Connected to Live API"}
                  </span>
                  <span className="truncate font-mono text-[10.5px] text-text-muted">
                    {KESTREL_API_URL}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void setDemoMode(!isDemoMode)}
                  className="inline-flex h-8 shrink-0 items-center rounded-[7px] border border-[#242429] bg-[#18181B] px-3 font-sans text-xs font-semibold text-text-primary hover:border-accent-primary/50"
                >
                  {isDemoMode ? "Try Live API" : "Demo Mode"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* =================================================================== */}
      {/* DIALOG: INVITE WORKSPACE MEMBER (POST /v1/workspaces/:id/members)   */}
      {/* =================================================================== */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent
          showCloseButton={false}
          className="w-full max-w-[calc(100%-1.5rem)] gap-0 overflow-hidden rounded-[14px] border border-[#242429] bg-[#101012] p-0 text-text-primary shadow-2xl ring-0 sm:max-w-[440px]"
        >
          <div className="flex items-center justify-between border-b border-[#242429] px-[18px] py-4">
            <div className="flex items-center gap-2">
              <UserPlus className="size-4 text-accent-primary" />
              <DialogTitle className="font-sans text-[14.5px] font-semibold text-text-primary">
                Invite Workspace Member
              </DialogTitle>
            </div>
            <DialogClose
              render={
                <button
                  type="button"
                  aria-label="Close"
                  className="inline-flex size-7 items-center justify-center rounded-[6px] text-text-muted hover:bg-[#18181B] hover:text-text-primary"
                />
              }
            >
              <X className="size-4" />
            </DialogClose>
          </div>
          <DialogDescription className="sr-only">
            Grant an existing operator OWNER, ADMIN, or VIEWER access to this
            workspace.
          </DialogDescription>

          <form onSubmit={handleInviteSubmit} className="flex flex-col">
            <div className="flex flex-col gap-4 p-[18px]">
              {inviteError && (
                <ProblemDetailsBanner
                  problem={inviteError.problem}
                  description={inviteError.problem.detail}
                  headers={inviteError.headers}
                  showProblemJson={!inviteError.isNetworkError}
                  className="p-3.5"
                />
              )}

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="invite-email"
                  className="font-sans text-[11.5px] font-medium text-text-secondary"
                >
                  Operator email
                </label>
                <input
                  id="invite-email"
                  type="email"
                  required
                  placeholder="sre@acme.io"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-sans text-[13px] text-text-primary focus:border-accent-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="invite-role"
                  className="font-sans text-[11.5px] font-medium text-text-secondary"
                >
                  RBAC Role
                </label>
                <select
                  id="invite-role"
                  value={inviteRole}
                  onChange={(e) =>
                    setInviteRole(e.target.value as WorkspaceRole)
                  }
                  className="h-[40px] rounded-[8px] border border-[#242429] bg-[#18181B] px-3 font-mono text-xs text-text-primary focus:border-accent-primary focus:outline-none"
                >
                  <option value="OWNER">
                    OWNER — Full workspace &amp; ownership control
                  </option>
                  <option value="ADMIN">
                    ADMIN — Manage keys, rules, schemas &amp; replay
                  </option>
                  <option value="VIEWER">
                    VIEWER — Read-only telemetry &amp; schema infer
                  </option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#242429] bg-[#18181B] px-[18px] py-3.5">
              <DialogClose
                render={
                  <button
                    type="button"
                    className="inline-flex h-9 items-center rounded-[8px] border border-[#242429] px-4 font-sans text-[12.5px] font-semibold text-text-primary hover:bg-[#101012]"
                  />
                }
              >
                Cancel
              </DialogClose>
              <button
                type="submit"
                disabled={isInviting}
                className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-accent-primary px-4 font-sans text-[12.5px] font-semibold text-[#09090B] hover:bg-accent-primary-hover disabled:opacity-50"
              >
                {isInviting && <Loader2 className="size-3.5 animate-spin" />}
                <span>Add Member</span>
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
