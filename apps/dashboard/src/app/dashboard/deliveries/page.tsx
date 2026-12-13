"use client";

import { CopyValue } from "@/components/dashboard/copy-value";
import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { deliveryIdFromParams, deliveryUrl } from "@/lib/delivery-url";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  Ban,
  ChevronLeft,
  ChevronRight,
  Check,
  CircleCheck,
  FilterX,
  Loader2,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Timer,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { DeliveryInspector } from "@/components/dashboard/delivery-inspector";
import { SdkQuickstartSnippet } from "@/components/dashboard/sdk-quickstart-snippet";
import { KESTREL_EVENT_SENT_DOM_EVENT } from "@/components/dashboard/send-test-event-dialog";
import { ChannelBadge } from "@kestrelmq/ui/components/kestrel/channel-badge";
import { EmptyStateCard } from "@kestrelmq/ui/components/kestrel/empty-state-card";
import { ProblemDetailsBanner } from "@kestrelmq/ui/components/kestrel/problem-details-banner";
import { StatusBadge } from "@kestrelmq/ui/components/kestrel/status-badge";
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
  type AnalyticsWindow,
  type DeliveryListItem,
  type DeliveryStatus,
  type IntegrationItem,
} from "@kestrelmq/api-client";
import { EchoSandboxQuickAction } from "@/components/dashboard/echo-sandbox-panel";
import { useAuth } from "@/lib/auth-context";
import {
  useAnalyticsSummary,
  useCancelDelivery,
  useDeliveriesList,
  useReplayDelivery,
  useReplayFailed,
} from "@/lib/queries/deliveries";
import { kestrelKeys, type DeliveryListFilters } from "@/lib/queries/keys";
import { useKestrelScope } from "@/lib/queries/use-kestrel-scope";
import {
  useIntegrationsQuery,
  useRulesQuery,
} from "@/lib/queries/workspace-data";

const DELIVERY_STATUS_FILTERS: readonly ("ALL" | DeliveryStatus)[] = [
  "ALL",
  "RETRYING",
  "DELIVERED",
  "FAILED",
  "PENDING",
  "PROCESSING",
  "SCHEDULED",
  "PAUSED",
  "CANCELED",
];

const PAGE_LIMIT = 6;
const EMPTY_DELIVERIES: DeliveryListItem[] = [];
const EMPTY_INTEGRATIONS: IntegrationItem[] = [];

function formatDeliveryLatency(item: DeliveryListItem): string {
  if (item.deliveredAt) {
    const diff =
      new Date(item.deliveredAt).getTime() -
      new Date(item.createdAt).getTime();
    if (Number.isFinite(diff) && diff >= 0 && diff < 120_000) {
      return `${Math.max(1, Math.round(diff)).toLocaleString()} ms`;
    }
  }
  if (item.attemptCount > 0 && item.updatedAt !== item.createdAt) {
    const diff =
      new Date(item.updatedAt).getTime() - new Date(item.createdAt).getTime();
    if (Number.isFinite(diff) && diff > 0 && diff < 60_000) {
      return `${Math.round(diff).toLocaleString()} ms`;
    }
  }
  return "—";
}

interface OnboardingStep {
  title: string;
  description: string;
  done: boolean;
  cta: React.ReactNode;
}

function OnboardingChecklist({
  hasIntegrations,
  hasRules,
}: {
  hasIntegrations: boolean;
  hasRules: boolean;
}) {
  const steps: OnboardingStep[] = [
    {
      title: "Add Integration or Echo Sandbox",
      description:
        "Connect a Webhook, Mailgun, or Telegram destination, or spin up the built-in Echo Sandbox.",
      done: hasIntegrations,
      cta: (
        <div className="flex flex-wrap items-center gap-2">
          {!hasIntegrations && <EchoSandboxQuickAction />}
          <Link
          href="/dashboard/rules?tab=integrations"
          className="inline-flex h-8 items-center rounded-[7px] border border-[#242429] bg-[#18181B] px-3 font-sans text-xs font-semibold text-text-primary transition-colors hover:bg-[#1F1F23]"
        >
          {hasIntegrations ? "Manage integrations" : "Add integration"}
          </Link>
        </div>
      ),
    },
    {
      title: "Create a Routing Rule",
      description:
        "Map an event pattern like order.* to the integration you connected.",
      done: hasRules,
      cta: (
        <Link
          href="/dashboard/rules"
          className="inline-flex h-8 items-center rounded-[7px] border border-[#242429] bg-[#18181B] px-3 font-sans text-xs font-semibold text-text-primary transition-colors hover:bg-[#1F1F23]"
        >
          {hasRules ? "Manage rules" : "Create rule"}
        </Link>
      ),
    },
    {
      title: "Send a Test Event",
      description:
        "Fire a sample event and watch the delivery appear here with every attempt.",
      done: false,
      cta: (
        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(new CustomEvent("kmq:open-send-test-event"))
          }
          className="inline-flex h-8 items-center gap-1.5 rounded-[7px] bg-accent-primary px-3 font-sans text-xs font-semibold text-[#09090B] transition-colors hover:bg-accent-primary-hover"
        >
          <Send className="size-3.5" />
          <span>Send test event</span>
        </button>
      ),
    },
  ];
  const completed = steps.filter((s) => s.done).length;

  return (
    <div className="flex flex-col gap-4 p-5 sm:p-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-sans text-[15px] font-semibold text-text-primary">
            Get your first delivery flowing
          </h3>
          <span className="font-mono text-[11px] text-text-muted">
            {completed}/{steps.length} complete
          </span>
        </div>
        <p className="font-sans text-[12.5px] text-text-muted">
          Three steps from an empty workspace to a signed, audited delivery.
        </p>
      </div>
      <ol className="flex flex-col gap-2.5">
        {steps.map((step, index) => (
          <li
            key={step.title}
            className="flex flex-wrap items-center gap-3 rounded-[10px] border border-[#242429] bg-[#18181B] p-3.5"
          >
            <span
              aria-hidden="true"
              className={cn(
                "inline-flex size-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11px]",
                step.done
                  ? "border-state-success-border bg-state-success-bg text-state-success"
                  : "border-[#242429] bg-[#101012] text-text-muted"
              )}
            >
              {step.done ? <Check className="size-3.5" /> : index + 1}
            </span>
            <div className="flex min-w-[200px] flex-1 flex-col gap-0.5">
              <span className="font-sans text-[13px] font-semibold text-text-primary">
                {step.title}
                {step.done && <span className="sr-only"> (completed)</span>}
              </span>
              <span className="font-sans text-xs text-text-muted">
                {step.description}
              </span>
            </div>
            {step.cta}
          </li>
        ))}
      </ol>
      <SdkQuickstartSnippet
        description={
          <>
            Then send events from your service with an API key from{" "}
            <Link
              href="/dashboard/inbound#api-keys"
              className="text-text-secondary underline-offset-2 hover:underline"
            >
              API Keys
            </Link>
            .
          </>
        }
        className="bg-[#18181B]/40"
      />
    </div>
  );
}

export default function DeliveriesPage() {
  const { activeWorkspace, isDemoMode, enableDemoMode } = useAuth();

  const [windowRange, setWindowRange] = React.useState<AnalyticsWindow>("24h");
  const [statusFilter, setStatusFilter] = React.useState<
    "ALL" | DeliveryStatus
  >("ALL");
  const [eventNameFilter, setEventNameFilter] = React.useState("");
  const [integrationIdFilter, setIntegrationIdFilter] = React.useState("");

  // Keyset pagination cursor history: index 0 = first page (undefined cursor)
  const [cursorHistory, setCursorHistory] = React.useState<
    (string | undefined)[]
  >([undefined]);
  const currentCursor = cursorHistory[cursorHistory.length - 1];

  const router = useRouter();
  const searchParams = useSearchParams();
  const { workspaceId } = useKestrelScope();
  const scope = `${workspaceId}:${isDemoMode}`;
  const [inspectorScope, setInspectorScope] = React.useState(scope);
  const [blockedId, setBlockedId] = React.useState<string | null>(null);
  const urlId = deliveryIdFromParams(new URLSearchParams(searchParams.toString()));
  if (inspectorScope !== scope) {
    setInspectorScope(scope);
    setBlockedId(urlId);
  }
  if (blockedId && urlId !== blockedId) setBlockedId(null);
  const inspectedDeliveryId = inspectorScope === scope && urlId !== blockedId ? urlId : null;
  const inspectorOpen = inspectedDeliveryId !== null;
  React.useEffect(() => {
    if (blockedId && urlId === blockedId) {
      router.replace(deliveryUrl(new URLSearchParams(searchParams.toString()), null), { scroll: false });
    }
  }, [blockedId, urlId, router, searchParams]);

  const filters: DeliveryListFilters = {
    limit: PAGE_LIMIT,
    cursor: currentCursor,
    ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
    ...(eventNameFilter.trim() ? { eventName: eventNameFilter.trim() } : {}),
    ...(integrationIdFilter ? { integrationId: integrationIdFilter } : {}),
  };

  const queryClient = useQueryClient();
  const integrationsQuery = useIntegrationsQuery();
  const rulesQuery = useRulesQuery();
  const summaryQuery = useAnalyticsSummary(windowRange);
  const deliveriesQuery = useDeliveriesList(filters);
  const replayFailed = useReplayFailed();
  const replayDelivery = useReplayDelivery();
  const cancelDelivery = useCancelDelivery();

  const integrations = integrationsQuery.data ?? EMPTY_INTEGRATIONS;
  const hasRules = (rulesQuery.data?.length ?? 0) > 0;
  const summary = summaryQuery.data ?? null;
  const deliveries = deliveriesQuery.data?.data ?? EMPTY_DELIVERIES;
  const nextCursor = deliveriesQuery.data?.nextCursor ?? null;
  const hasMore = deliveriesQuery.data?.hasMore ?? false;

  // Show the loading state on first load and on filter/page transitions, but
  // not on background polling refetches.
  const isLoadingData =
    deliveriesQuery.isLoading ||
    summaryQuery.isLoading ||
    deliveriesQuery.isPlaceholderData;

  const error = deliveriesQuery.problemError ?? summaryQuery.problemError;

  React.useEffect(() => {
    if (error?.isNetworkError && !isDemoMode) {
      enableDemoMode("unreachable");
    }
  }, [error, isDemoMode, enableDemoMode]);

  // Refresh automatically when a test event is sent via SendTestEventDialog
  React.useEffect(() => {
    let followUpTimer: number | null = null;
    const refresh = () =>
      queryClient.invalidateQueries({
        queryKey: kestrelKeys.deliveries.all(workspaceId, isDemoMode),
      });
    const onSent = () => {
      setCursorHistory([undefined]);
      void refresh();
      // Re-fetch once BullMQ worker finishes async outbound delivery
      followUpTimer = window.setTimeout(() => void refresh(), 900);
    };
    window.addEventListener(KESTREL_EVENT_SENT_DOM_EVENT, onSent);
    return () => {
      window.removeEventListener(KESTREL_EVENT_SENT_DOM_EVENT, onSent);
      if (followUpTimer !== null) {
        window.clearTimeout(followUpTimer);
      }
    };
  }, [queryClient, workspaceId, isDemoMode]);

  function handleStatusChange(next: "ALL" | DeliveryStatus) {
    setStatusFilter(next);
    setCursorHistory([undefined]);
  }

  function handleEventSearchChange(val: string) {
    setEventNameFilter(val);
    setCursorHistory([undefined]);
  }

  function handleIntegrationChange(val: string) {
    setIntegrationIdFilter(val);
    setCursorHistory([undefined]);
  }

  function clearAllFilters() {
    setStatusFilter("ALL");
    setEventNameFilter("");
    setIntegrationIdFilter("");
    setCursorHistory([undefined]);
  }

  function handleNextPage() {
    if (!hasMore || !nextCursor) return;
    setCursorHistory((prev) => [...prev, nextCursor]);
  }

  function handlePreviousPage() {
    if (cursorHistory.length <= 1) return;
    setCursorHistory((prev) => prev.slice(0, -1));
  }

  function handleInspect(id: string) {
    setBlockedId(null);
    router.push(deliveryUrl(new URLSearchParams(searchParams.toString()), id), { scroll: false });
  }

  function handleReplay(id: string) {
    replayDelivery.mutate(id, {
      onSuccess: (res) =>
        toast.success("Delivery re-queued", {
          description: `${id.slice(0, 12)}… reset to PENDING (${res.attemptCount}/${res.maxAttempts}).`,
        }),
    });
  }

  function handleCancel(id: string) {
    cancelDelivery.mutate(id, {
      onSuccess: () =>
        toast.success("Delivery canceled", {
          description: `${id.slice(0, 12)}… removed from BullMQ queue.`,
        }),
    });
  }

  const actionId =
    (replayDelivery.isPending && replayDelivery.variables) ||
    (cancelDelivery.isPending && cancelDelivery.variables) ||
    null;

  const hasActiveFilters =
    statusFilter !== "ALL" ||
    Boolean(eventNameFilter.trim()) ||
    Boolean(integrationIdFilter);

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {/* Page Context Bar + Analytics Window Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-sans text-[16px] font-semibold text-text-primary">
            Overview & Deliveries
          </h2>
          <p className="font-sans text-[12.5px] text-text-muted">
            Telemetry and zero-OFFSET keyset delivery audit powered by{" "}
            <code className="font-mono text-[11px] text-text-secondary">
              @kestrelmq/sdk
            </code>
          </p>
        </div>

        <div
          role="group"
          aria-label="Analytics time window"
          className="inline-flex items-center gap-0.5 rounded-[9px] border border-[#242429] bg-[#101012] p-[3px]"
        >
          {(["24h", "7d", "30d"] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWindowRange(w)}
              className={cn(
                "rounded-[7px] px-3 py-1.5 font-mono text-[11.5px] transition-colors",
                windowRange === w
                  ? "bg-[#18181B] font-medium text-accent-primary"
                  : "text-text-muted hover:text-text-primary"
              )}
            >
              {w}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <ProblemDetailsBanner
          problem={error.problem}
          description={error.problem.detail}
          headers={error.headers}
          showProblemJson={!error.isNetworkError}
        />
      )}

      {/* 4 KPI Cards (Total Events, Success Rate, P95 Latency, Failed / DLQ) */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
        <div className="flex flex-col gap-2.5 rounded-[12px] border border-[#242429] bg-[#101012] p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-sans text-[11.5px] font-medium text-text-secondary sm:text-xs">
              Total Events
            </span>
            <Activity className="size-[15px] shrink-0 text-text-muted" />
          </div>
          <span className="font-mono text-[22px] leading-none text-text-primary sm:text-[28px]">
            {summary ? summary.totalEvents.toLocaleString() : "—"}
          </span>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#242429] bg-[#18181B] px-2 py-0.5 font-mono text-[9.5px] text-text-secondary">
              <span className="size-1.5 rounded-full bg-dot-ok" />
              +12.4%
            </span>
            <span className="truncate font-sans text-[10.5px] text-text-muted">
              last {windowRange}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 rounded-[12px] border border-[#242429] bg-[#101012] p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-sans text-[11.5px] font-medium text-text-secondary sm:text-xs">
              Delivery Success Rate
            </span>
            <CircleCheck className="size-[15px] shrink-0 text-text-muted" />
          </div>
          <span className="font-mono text-[22px] leading-none text-text-primary sm:text-[28px]">
            {summary ? `${summary.successRate.toFixed(2)}%` : "—"}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-sans text-[10.5px] text-text-muted">
              delivered / total
            </span>
            {summary?.cached && (
              <span className="ml-auto rounded-[6px] border border-[#242429] bg-[#18181B] px-2 py-0.5 font-mono text-[9.5px] text-text-secondary">
                Cached 60s
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2.5 rounded-[12px] border border-[#242429] bg-[#101012] p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-sans text-[11.5px] font-medium text-text-secondary sm:text-xs">
              P95 Latency
            </span>
            <Timer className="size-[15px] shrink-0 text-text-muted" />
          </div>
          <span className="font-mono text-[22px] leading-none text-text-primary sm:text-[28px]">
            {summary ? `${summary.p95DurationMs.toFixed(1)}ms` : "—"}
          </span>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#242429] bg-[#18181B] px-2 py-0.5 font-mono text-[9.5px] text-text-secondary">
              <span className="size-1.5 rounded-full bg-dot-ok" />
              -4.1ms
            </span>
            <span className="truncate font-mono text-[10px] text-text-muted">
              PERCENTILE_CONT(0.95)
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 rounded-[12px] border border-[#242429] bg-[#101012] p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-sans text-[11.5px] font-medium text-text-secondary sm:text-xs">
              Failed / DLQ
            </span>
            <TriangleAlert className="size-[15px] shrink-0 text-text-muted" />
          </div>
          <span className="font-mono text-[22px] leading-none text-text-primary sm:text-[28px]">
            {summary
              ? summary.deliveriesByStatus.FAILED.toLocaleString()
              : "—"}
          </span>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#242429] bg-[#18181B] px-2 py-0.5 font-mono text-[9.5px] text-text-secondary">
              <span className="size-1.5 rounded-full bg-dot-err" />
              DLQ
            </span>
            <span className="truncate font-mono text-[10px] text-text-muted">
              deliveries-dlq
            </span>
          </div>
        </div>
      </div>

      {/* Deliveries Panel */}
      <div className="flex flex-col overflow-hidden rounded-[12px] border border-[#242429] bg-[#101012]">
        {/* Filter Bar */}
        <div className="flex flex-col gap-3 border-b border-[#242429] p-3.5 sm:px-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 font-sans text-[13px] font-semibold text-text-primary">
              <SlidersHorizontal className="size-3.5 text-text-muted" />
              <span>Deliveries</span>
            </span>

            {!isDemoMode && activeWorkspace &&
              (activeWorkspace.role === "OWNER" || activeWorkspace.role === "ADMIN") && (
                <button
                  type="button"
                  className="rounded-md border border-accent-primary/40 px-3 py-1.5 text-xs font-medium text-accent-primary hover:bg-accent-primary/10 disabled:opacity-50"
                  disabled={replayFailed.isPending}
                  onClick={() => {
                    if (!window.confirm(
                      "Replay all failed deliveries in this workspace? This includes all pages and ignores the current filters."
                    )) return;
                    replayFailed.mutate(activeWorkspace.id, {
                      onSuccess: ({ accepted }) => toast.success(
                        accepted ? `Scheduled ${accepted} for replay` : "No failed deliveries to replay"
                      ),
                    });
                  }}
                >
                  {replayFailed.isPending ? "Scheduling…" : "Replay All Failed"}
                </button>
              )}

            {/* Event Name Filter */}
            <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-[7px] border border-[#242429] bg-[#18181B] px-2.5 py-1.5 focus-within:border-accent-primary">
              <Search className="size-3.5 shrink-0 text-text-muted" />
              <input
                type="text"
                aria-label="Filter by eventName"
                placeholder="Filter by eventName (e.g. order.paid)…"
                value={eventNameFilter}
                onChange={(e) => handleEventSearchChange(e.target.value)}
                className="min-w-0 w-full bg-transparent font-mono text-xs text-text-primary placeholder:font-sans placeholder:text-text-muted focus:outline-none"
              />
            </div>

            {/* Integration Filter */}
            <select
              aria-label="Filter by integration"
              value={integrationIdFilter}
              onChange={(e) => handleIntegrationChange(e.target.value)}
              className="h-[32px] max-w-full rounded-[7px] border border-[#242429] bg-[#18181B] px-2.5 font-sans text-xs text-text-secondary focus:border-accent-primary focus:outline-none sm:w-[210px]"
            >
              <option value="">All integrations</option>
              {integrations.map((intg) => (
                <option key={intg.id} value={intg.id}>
                  {intg.name} ({intg.channel})
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex h-[32px] items-center gap-1.5 rounded-[7px] border border-[#242429] bg-[#18181B] px-2.5 font-sans text-xs text-text-secondary transition-colors hover:text-text-primary"
              >
                <FilterX className="size-3.5 text-accent-primary" />
                <span>Reset</span>
              </button>
            )}
          </div>

          {/* Status Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {DELIVERY_STATUS_FILTERS.map((st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => handleStatusChange(st)}
                  className={cn(
                    "shrink-0 rounded-[6px] border px-2.5 py-1 font-mono text-[10.5px] transition-colors",
                    active
                      ? "border-accent-primary bg-state-warn-bg text-accent-primary"
                      : "border-[#242429] bg-[#18181B] text-text-muted hover:text-text-primary"
                  )}
                >
                  {st}
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading / Empty / Table & Mobile Cards */}
        {isLoadingData ? (
          <div className="flex items-center justify-center gap-2 py-16 font-mono text-xs text-text-muted">
            <Loader2 className="size-4 animate-spin text-accent-primary" />
            <span>Querying deliveries…</span>
          </div>
        ) : deliveries.length === 0 && !hasActiveFilters ? (
          <OnboardingChecklist
            hasIntegrations={integrations.length > 0}
            hasRules={hasRules}
          />
        ) : deliveries.length === 0 ? (
          <div className="p-6">
            <EmptyStateCard
              title="No deliveries match active filters"
              description="Clear the status, eventName, or integration filter or dispatch a new test event."
              onAction={() =>
                window.dispatchEvent(new CustomEvent("kmq:open-send-test-event"))
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop Table (>=768px) */}
            <div className="hidden md:block">
              <Table>
                <TableHeader className="bg-[#18181B]">
                  <TableRow className="border-[#242429] hover:bg-transparent">
                    <TableHead className="px-4 font-mono text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                      Status
                    </TableHead>
                    <TableHead className="px-4 font-mono text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                      Event
                    </TableHead>
                    <TableHead className="px-4 font-mono text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                      Channel / Target
                    </TableHead>
                    <TableHead className="px-4 font-mono text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                      Att.
                    </TableHead>
                    <TableHead className="px-4 font-mono text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                      Latency
                    </TableHead>
                    <TableHead className="px-4 text-right font-mono text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {deliveries.map((item) => {
                    const isSelected =
                      inspectorOpen && inspectedDeliveryId === item.id;
                    const canCancel =
                      item.status === "PENDING" ||
                      item.status === "SCHEDULED" ||
                      item.status === "RETRYING" ||
                      item.status === "PAUSED";
                    const channel =
                      item.integration?.channel === "EMAIL" ||
                      item.integration?.channel === "TELEGRAM" ||
                      item.integration?.channel === "WEBHOOK"
                        ? item.integration.channel
                        : "WEBHOOK";

                    return (
                      <TableRow
                        key={item.id}
                        onClick={() => handleInspect(item.id)}
                        className={cn(
                          "cursor-pointer border-[#242429] transition-colors hover:bg-[#18181B]/60",
                          isSelected &&
                            "bg-[#18181B] ring-1 ring-inset ring-accent-primary/50"
                        )}
                      >
                        <TableCell className="px-4 py-3">
                          <StatusBadge
                            status={item.status}
                            attempt={
                              item.status === "RETRYING"
                                ? item.attemptCount
                                : undefined
                            }
                            maxAttempts={item.maxAttempts}
                            size="sm"
                          />
                        </TableCell>

                        <TableCell className="px-4 py-3">
                          <div className="flex flex-col gap-0.5">
                            <span className="max-w-52 truncate font-mono text-xs text-text-primary">
                              {item.event.eventName}
                            </span>
                            <div className="flex items-center gap-1 font-mono text-[10px] text-text-muted">
                              {item.id.slice(0, 14)}…
                              <CopyValue value={item.id} label="Copy delivery ID" />
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="px-4 py-3">
                          <ChannelBadge
                            channel={channel}
                            label={item.integration?.name}
                            showMeta={false}
                            size="sm"
                          />
                        </TableCell>

                        <TableCell className="px-4 py-3 font-mono text-[11px] text-text-secondary">
                          {item.attemptCount}/{item.maxAttempts}
                        </TableCell>

                        <TableCell className="px-4 py-3 font-mono text-[11px] text-text-secondary">
                          {formatDeliveryLatency(item)}
                        </TableCell>

                        <TableCell
                          className="px-4 py-3 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleInspect(item.id)}
                              title="Inspect delivery"
                              className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[#242429] bg-[#18181B] px-2 font-sans text-[11px] font-medium text-text-secondary transition-colors hover:border-[#3F3F46] hover:text-text-primary"
                            >
                              <Search className="size-3 text-accent-primary" />
                              <span>Inspect</span>
                            </button>

                            <button
                              type="button"
                              disabled={actionId === item.id}
                              onClick={() => void handleReplay(item.id)}
                              title="Replay delivery"
                              className="inline-flex size-7 items-center justify-center rounded-[6px] border border-[#242429] bg-[#18181B] text-accent-primary transition-colors hover:border-accent-primary/50 disabled:opacity-50"
                            >
                              <RotateCcw className="size-3.5" />
                            </button>

                            <button
                              type="button"
                              disabled={actionId === item.id || !canCancel}
                              onClick={() => void handleCancel(item.id)}
                              title={
                                canCancel
                                  ? "Cancel delivery"
                                  : `Cannot cancel ${item.status} delivery`
                              }
                              className="inline-flex size-7 items-center justify-center rounded-[6px] border border-[#242429] bg-[#18181B] text-dot-err transition-colors hover:border-state-error-border disabled:pointer-events-none disabled:opacity-35"
                            >
                              <Ban className="size-3.5" />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Delivery Cards (<768px) matching Dashboard — Mobile in .pen */}
            <div className="flex flex-col gap-2.5 p-3.5 md:hidden">
              {deliveries.map((item) => {
                const canCancel =
                  item.status === "PENDING" ||
                  item.status === "SCHEDULED" ||
                  item.status === "RETRYING" ||
                  item.status === "PAUSED";
                const channel =
                  item.integration?.channel === "EMAIL" ||
                  item.integration?.channel === "TELEGRAM" ||
                  item.integration?.channel === "WEBHOOK"
                    ? item.integration.channel
                    : "WEBHOOK";

                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-2.5 rounded-[12px] border border-[#242429] bg-[#18181B]/55 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-[12.5px] text-text-primary">
                        {item.event.eventName}
                      </span>
                      <StatusBadge
                        status={item.status}
                        attempt={
                          item.status === "RETRYING"
                            ? item.attemptCount
                            : undefined
                        }
                        maxAttempts={item.maxAttempts}
                        size="sm"
                      />
                    </div>

                    <div className="flex items-center gap-1 font-mono text-[10px] text-text-muted">
                      <span className="wrap-anywhere">{item.id}</span>
                      <CopyValue value={item.id} label="Copy delivery ID" />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <div className="flex min-w-0 flex-wrap items-center gap-2 wrap-anywhere">
                        <ChannelBadge
                          channel={channel}
                          label={item.integration?.name}
                          showMeta={false}
                          size="sm"
                        />
                        <span className="font-mono text-[11px] text-text-muted">
                          {item.attemptCount}/{item.maxAttempts} ·{" "}
                          {formatDeliveryLatency(item)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleInspect(item.id)}
                          className="inline-flex h-7 items-center gap-1 rounded-[7px] border border-[#242429] bg-[#101012] px-2.5 font-sans text-[11.5px] font-medium text-text-primary"
                        >
                          <Search className="size-3 text-accent-primary" />
                          <span>Inspect</span>
                        </button>
                        <button
                          type="button"
                          disabled={actionId === item.id}
                          onClick={() => void handleReplay(item.id)}
                          aria-label="Replay delivery"
                          className="inline-flex size-7 items-center justify-center rounded-[7px] border border-[#242429] bg-[#101012] text-accent-primary"
                        >
                          <RotateCcw className="size-3.5" />
                        </button>
                        {canCancel && (
                          <button
                            type="button"
                            disabled={actionId === item.id}
                            onClick={() => void handleCancel(item.id)}
                            aria-label="Cancel delivery"
                            className="inline-flex size-7 items-center justify-center rounded-[7px] border border-[#242429] bg-[#101012] text-dot-err"
                          >
                            <Ban className="size-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Keyset Cursor Pagination Bar matching Dashboard — Desktop */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#242429] bg-[#18181B] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-sans text-[11px] text-text-muted">
              Keyset cursor · {PAGE_LIMIT} per page · page{" "}
              {cursorHistory.length}
            </span>
            {currentCursor && (
              <span className="rounded-[6px] border border-[#242429] bg-[#101012] px-2 py-0.5 font-mono text-[10px] text-text-secondary">
                cursor={currentCursor.slice(0, 14)}…
              </span>
            )}
            <span className="hidden items-center gap-1.5 rounded-[6px] border border-[#242429] bg-[#101012] px-2 py-0.5 font-mono text-[10px] text-text-secondary sm:inline-flex">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  hasMore ? "bg-dot-ok" : "bg-dot-idle"
                )}
              />
              hasMore: {String(hasMore)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={cursorHistory.length <= 1 || isLoadingData}
              onClick={handlePreviousPage}
              className="inline-flex h-8 items-center gap-1.5 rounded-[7px] border border-[#242429] bg-[#101012] px-3 font-sans text-xs font-medium text-text-primary transition-colors hover:border-[#3F3F46] disabled:pointer-events-none disabled:text-text-muted disabled:opacity-45"
            >
              <ChevronLeft className="size-3.5" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              disabled={!hasMore || !nextCursor || isLoadingData}
              onClick={handleNextPage}
              className="inline-flex h-8 items-center gap-1.5 rounded-[7px] border border-[#242429] bg-[#101012] px-3 font-sans text-xs font-medium text-text-primary transition-colors hover:border-[#3F3F46] disabled:pointer-events-none disabled:text-text-muted disabled:opacity-45"
            >
              <span>Next</span>
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Slide-out Right Panel (Desktop) / Bottom Sheet (Mobile) */}
      <DeliveryInspector
        deliveryId={inspectedDeliveryId}
        open={inspectorOpen}
        key={`${scope}:${inspectedDeliveryId}`}
        onOpenChange={(open) => {
          if (!open) router.push(deliveryUrl(new URLSearchParams(searchParams.toString()), null), { scroll: false });
        }}
      />
    </div>
  );
}
