"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CircleAlert, CreditCard, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ProblemDetailsBanner } from "@kestrelmq/ui/components/kestrel/problem-details-banner";
import { cn } from "@kestrelmq/ui/lib/utils";
import {
  clearWorkspaceSuspended,
  createCloudCheckout,
  createCloudPortal,
  fetchCloudBilling,
  normalizeProblemError,
  type CloudBillingInterval,
  type CloudBillingState,
  type NormalizedProblemError,
} from "@kestrelmq/api-client";
import { useAuth } from "@/lib/auth-context";
import { cloudBillingKey } from "@/lib/queries/billing";

const MAX_UPGRADE_POLLS = 10;
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

const PLAN_FEATURES = {
  FREE: {
    name: "Cloud Free",
    description: "Build and test your first integrations.",
    monthlyLabel: "$0/mo",
    lines: [
      "10,000 successful deliveries / month",
      "7-day delivery history",
      "Ingestion pauses when the monthly quota is reached",
    ],
  },
  PRO: {
    name: "Cloud Pro",
    description: "More room for production traffic and troubleshooting.",
    lines: [
      "500,000 successful deliveries / month — 50× Free",
      "30-day delivery history — up from 7 days",
      "Keep ingesting events beyond your included quota",
      "$8 per 100k additional deliveries",
    ],
  },
} as const;

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
}

export function BillingView() {
  const { activeWorkspace, isDemoMode, isLoading, reloadWorkspaces } = useAuth();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const cloudWorkspaceId = activeWorkspace?.cloudWorkspaceId ?? null;
  const checkoutSuccess = searchParams.get("checkout") === "success";

  const queryKey = React.useMemo(
    () => cloudBillingKey(cloudWorkspaceId),
    [cloudWorkspaceId]
  );

  const billingQuery = useQuery<CloudBillingState>({
    queryKey,
    queryFn: () => fetchCloudBilling(cloudWorkspaceId as string),
    enabled: Boolean(cloudWorkspaceId) && !isDemoMode,
    // After returning from Polar the subscription webhook may lag: poll briefly until Pro shows up.
    refetchInterval: (query) =>
      checkoutSuccess &&
      query.state.data?.plan !== "PRO" &&
      query.state.dataUpdateCount < MAX_UPGRADE_POLLS
        ? 3000
        : false,
  });
  const billing = billingQuery.data;

  // Keep the dashboard-wide plan/quota state and suspension banner in sync with billing.
  const syncedPlanRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!billing || !activeWorkspace) return;
    const marker = `${cloudWorkspaceId}:${billing.plan}:${billing.isSuspended}:${billing.includedMonthlyDeliveries}`;
    if (!billing.isSuspended) clearWorkspaceSuspended(activeWorkspace.id);
    if (syncedPlanRef.current === marker) return;
    const previousMarker = syncedPlanRef.current;
    syncedPlanRef.current = marker;
    if (
      previousMarker !== null ||
      activeWorkspace.plan !== billing.plan ||
      activeWorkspace.monthlyDeliveries !== billing.includedMonthlyDeliveries
    ) {
      void reloadWorkspaces();
    }
  }, [billing, activeWorkspace, cloudWorkspaceId, reloadWorkspaces]);

  const checkoutHandled = React.useRef(false);
  React.useEffect(() => {
    if (!checkoutSuccess || checkoutHandled.current || !cloudWorkspaceId) return;
    checkoutHandled.current = true;
    toast.info("Checking your subscription", {
      description: "Your plan will update after confirmation from Polar.",
    });
    void queryClient.invalidateQueries({ queryKey });
    void reloadWorkspaces();
  }, [checkoutSuccess, cloudWorkspaceId, queryClient, queryKey, reloadWorkspaces]);

  const [interval, setInterval_] = React.useState<CloudBillingInterval>("MONTHLY");
  const intervalInitialised = React.useRef(false);
  React.useEffect(() => {
    if (billing?.plan === "PRO" && !intervalInitialised.current) {
      intervalInitialised.current = true;
      setInterval_(billing.billingInterval);
    }
  }, [billing]);

  const [pendingAction, setPendingAction] = React.useState<
    "checkout" | "portal" | null
  >(null);
  const [actionError, setActionError] =
    React.useState<NormalizedProblemError | null>(null);

  // Back from Polar can restore this page from bfcache with the spinner still on.
  React.useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      if (!event.persisted) return;
      setPendingAction(null);
      void queryClient.invalidateQueries({ queryKey });
      void reloadWorkspaces();
    }
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [queryClient, queryKey, reloadWorkspaces]);

  async function redirectTo(
    action: "checkout" | "portal",
    request: () => Promise<{ url: string }>
  ) {
    if (activeWorkspace?.role !== "OWNER") return;
    setActionError(null);
    setPendingAction(action);
    try {
      const { url } = await request();
      window.location.href = url;
    } catch (err) {
      setActionError(normalizeProblemError(err, "/v1/billing"));
      setPendingAction(null);
    }
  }

  if (isLoading) {
    return (
      <div role="status" className="flex justify-center py-16">
        <Loader2 className="size-5 animate-spin text-text-muted" />
      </div>
    );
  }

  if (isDemoMode || !cloudWorkspaceId) {
    return (
      <div className="flex flex-col gap-2 rounded-[12px] border border-[#242429] bg-[#101012] p-6">
        <h2 className="font-sans text-[16px] font-semibold text-text-primary">
          Billing
        </h2>
        <p className="font-sans text-[13px] text-text-muted">
          Billing is not available in Demo Mode. Sign in to a KestrelMQ Cloud
          workspace to manage your plan.
        </p>
      </div>
    );
  }

  const isPro = billing?.plan === "PRO";
  const percent =
    billing && billing.includedMonthlyDeliveries > 0
      ? Math.min(
          100,
          Math.round(
            (billing.currentMonthDeliveries / billing.includedMonthlyDeliveries) *
              100
          )
        )
      : 0;
  const periodEnd = formatDate(billing?.currentPeriodEnd ?? null);
  const loadError = billingQuery.error
    ? normalizeProblemError(billingQuery.error, "/v1/billing")
    : null;
  const shownError = actionError ?? loadError;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-0.5">
        <h2 className="font-sans text-[16px] font-semibold text-text-primary">
          Billing
        </h2>
        <p className="font-sans text-[12.5px] text-text-muted">
          Plan, monthly delivery usage and subscription for{" "}
          {activeWorkspace?.name}.
        </p>
      </div>

      {checkoutSuccess && (
        <div
          role="status"
          data-slot="checkout-success"
          className="flex items-start gap-3 rounded-[8px] border border-state-ok-border bg-state-ok-bg p-4"
        >
          <Check className="mt-0.5 size-[18px] shrink-0 text-state-ok" />
          <div className="flex flex-col gap-1">
            <span className="font-sans text-[14px] font-semibold text-state-ok">
              {isPro ? "Cloud Pro is active" : "Confirming your subscription"}
            </span>
            <p className="font-sans text-[13px] leading-[1.55] text-text-secondary">
              {isPro
                ? "Your workspace is now on Cloud Pro."
                : "Waiting for confirmation from Polar. Your plan updates here once the subscription is active."}
            </p>
          </div>
        </div>
      )}

      {shownError && (
        <ProblemDetailsBanner
          problem={shownError.problem}
          description={shownError.problem.detail}
          headers={shownError.headers}
          showProblemJson={!shownError.isNetworkError}
        />
      )}

      {billing?.isSuspended && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[8px] border border-state-error-border bg-state-error-bg p-4"
        >
          <CircleAlert className="mt-0.5 size-[18px] shrink-0 text-state-error" />
          <p className="font-sans text-[13px] leading-[1.55] text-text-secondary">
            This workspace is suspended: new events are rejected until the
            monthly quota resets or you upgrade to Cloud Pro.
          </p>
        </div>
      )}

      {!billing && billingQuery.isPending && (
        <div role="status" className="flex justify-center py-10">
          <Loader2 className="size-5 animate-spin text-text-muted" />
        </div>
      )}

      {billing && (
        <>
          {/* Current plan & usage */}
          <section
            aria-labelledby="current-plan-heading"
            className="flex flex-col overflow-hidden rounded-[12px] border border-[#242429] bg-[#101012]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#242429] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <h3
                  id="current-plan-heading"
                  className="font-sans text-[14px] font-semibold text-text-primary"
                >
                  {isPro ? PLAN_FEATURES.PRO.name : PLAN_FEATURES.FREE.name}
                </h3>
                {isPro && (
                  <span className="rounded-[6px] border border-[#242429] bg-[#18181B] px-2 py-0.5 font-mono text-[11px] text-text-secondary">
                    {billing.billingInterval === "YEARLY" ? "Yearly" : "Monthly"}
                  </span>
                )}
              </div>
              {isPro && (
                <button
                  type="button"
                  disabled={activeWorkspace?.role !== "OWNER" || pendingAction !== null}
                  title={activeWorkspace?.role !== "OWNER" ? "Only workspace owners can manage billing" : undefined}
                  onClick={() =>
                    void redirectTo("portal", () =>
                      createCloudPortal(cloudWorkspaceId)
                    )
                  }
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-[8px] border border-[#242429] bg-[#18181B] px-3.5 font-sans text-[13px] font-semibold text-text-primary transition-colors hover:bg-bg-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60"
                >
                  {pendingAction === "portal" ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <CreditCard className="size-4" />
                  )}
                  Manage Subscription
                </button>
              )}
            </div>

            <div className="flex flex-col gap-4 p-5">
              {billing.cancelAtPeriodEnd && (
                <p
                  role="status"
                  className="rounded-[8px] border border-state-warn-border bg-state-warn-bg px-3.5 py-2.5 font-sans text-[13px] text-text-secondary"
                >
                  Your subscription is set to cancel
                  {periodEnd ? ` on ${periodEnd}` : " at the end of the billing period"}
                  . You keep Cloud Pro until then.
                </p>
              )}

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-text-secondary">
                    Deliveries this UTC month
                  </span>
                  <span className="text-text-primary">
                    {billing.currentMonthDeliveries.toLocaleString()} /{" "}
                    {billing.includedMonthlyDeliveries.toLocaleString()}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Monthly deliveries used"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percent}
                  className="h-2 w-full overflow-hidden rounded-full bg-[#18181B]"
                >
                  <div
                    style={{ width: `${percent}%` }}
                    className={cn(
                      "h-full rounded-full transition-all",
                      percent >= 100 && !isPro
                        ? "bg-state-error"
                        : percent >= 80
                          ? "bg-state-warn"
                          : "bg-accent-primary"
                    )}
                  />
                </div>
              </div>

              {isPro && (
                <dl className="divide-y divide-[#242429] rounded-[9px] border border-[#242429] bg-[#18181B] font-mono text-xs">
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <dt className="font-sans text-text-secondary">
                      Overage deliveries
                    </dt>
                    <dd className="text-text-primary">
                      {billing.overageDeliveries.toLocaleString()}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between px-3.5 py-2.5">
                    <dt className="font-sans text-text-secondary">
                      Estimated overage
                    </dt>
                    <dd className="text-text-primary">
                      {usd.format(billing.estimatedOverageUsd)}
                      <span className="ml-2 text-text-muted">
                        $0.00008 / delivery · $8 per 100k
                      </span>
                    </dd>
                  </div>
                </dl>
              )}
            </div>
          </section>

          {/* Plan comparison */}
          <section
            aria-labelledby="plans-heading"
            className="flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3
                id="plans-heading"
                className="font-sans text-[14px] font-semibold text-text-primary"
              >
                Plans
              </h3>
              <div
                role="group"
                aria-label="Billing interval"
                className="grid grid-cols-2 gap-[3px] rounded-[9px] border border-[#242429] bg-[#18181B] p-1"
              >
                {(["MONTHLY", "YEARLY"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={interval === option}
                    onClick={() => setInterval_(option)}
                    className={cn(
                      "rounded-[7px] border px-3.5 py-1.5 font-sans text-[12.5px] transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                      interval === option
                        ? "border-[#242429] bg-[#101012] font-semibold text-accent-primary"
                        : "border-transparent text-text-secondary hover:text-text-primary"
                    )}
                  >
                    {option === "MONTHLY" ? "Monthly" : "Yearly"}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <PlanCard
                name={PLAN_FEATURES.FREE.name}
                description={PLAN_FEATURES.FREE.description}
                price={PLAN_FEATURES.FREE.monthlyLabel}
                lines={PLAN_FEATURES.FREE.lines}
                current={!isPro}
              />
              <PlanCard
                name={PLAN_FEATURES.PRO.name}
                description={PLAN_FEATURES.PRO.description}
                featured
                price={interval === "YEARLY" ? "$29/mo" : "$39/mo"}
                note={
                  interval === "YEARLY"
                    ? "Billed yearly at $348/yr — save 25%"
                    : undefined
                }
                lines={PLAN_FEATURES.PRO.lines}
                current={isPro && billing.billingInterval === interval}
                action={
                  isPro ? (
                    <button
                      type="button"
                      disabled={activeWorkspace?.role !== "OWNER" || pendingAction !== null}
                  title={activeWorkspace?.role !== "OWNER" ? "Only workspace owners can manage billing" : undefined}
                      onClick={() =>
                        void redirectTo("portal", () =>
                          createCloudPortal(cloudWorkspaceId)
                        )
                      }
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[9px] border border-[#242429] bg-[#18181B] px-4 font-sans text-[13.5px] font-semibold text-text-primary transition-colors hover:bg-bg-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60"
                    >
                      {pendingAction === "portal" && (
                        <Loader2 className="size-4 animate-spin" />
                      )}
                      {billing.billingInterval === interval
                        ? "Manage Subscription"
                        : `Switch to ${interval === "YEARLY" ? "Yearly" : "Monthly"}`}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={activeWorkspace?.role !== "OWNER" || pendingAction !== null}
                  title={activeWorkspace?.role !== "OWNER" ? "Only workspace owners can manage billing" : undefined}
                      onClick={() =>
                        void redirectTo("checkout", () =>
                          createCloudCheckout(cloudWorkspaceId, interval)
                        )
                      }
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[9px] bg-accent-primary px-4 font-sans text-[13.5px] font-semibold text-[#09090B] transition-colors hover:bg-accent-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60"
                    >
                      {pendingAction === "checkout" && (
                        <Loader2 className="size-4 animate-spin" />
                      )}
                      Upgrade to Pro
                    </button>
                  )
                }
              />
            </div>
            <p className="font-sans text-[12.5px] leading-relaxed text-text-muted">
              Both plans include automatic retries, delivery logs and dead-letter
              replay. Pro adds more volume, longer history and usage-based overage.
              Plans and usage are billed per workspace.
            </p>
          </section>
        </>
      )}
    </div>
  );
}

function PlanCard({
  name,
  description,
  featured = false,
  price,
  note,
  lines,
  current,
  action,
}: {
  name: string;
  description: string;
  featured?: boolean;
  price: string;
  note?: string;
  lines: readonly string[];
  current: boolean;
  action?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-[12px] border bg-[#101012] p-5",
        featured
          ? "border-accent-primary/60 bg-gradient-to-b from-accent-primary/[0.06] to-transparent"
          : "border-[#242429]"
      )}
    >
      <div className="flex items-center justify-between">
        <h4 className="font-sans text-[14px] font-semibold text-text-primary">
          {name}
        </h4>
        {(current || featured) && (
          <span className="rounded-[6px] border border-[#242429] bg-[#18181B] px-2 py-0.5 font-mono text-[11px] text-accent-primary">
            {current ? "Current plan" : "50× more deliveries"}
          </span>
        )}
      </div>
      <p className="font-sans text-[13px] leading-relaxed text-text-secondary">
        {description}
      </p>
      <div className="flex flex-col gap-0.5">
        <span className="font-sans text-[24px] font-bold tracking-[-0.02em] text-text-primary">
          {price}
        </span>
        {note && (
          <span className="font-sans text-[12px] text-text-muted">{note}</span>
        )}
      </div>
      <ul className="flex flex-col gap-2">
        {lines.map((line) => (
          <li
            key={line}
            className="flex items-start gap-2 font-sans text-[13px] text-text-secondary"
          >
            <Check
              aria-hidden="true"
              className="mt-0.5 size-3.5 shrink-0 text-dot-ok"
            />
            {line}
          </li>
        ))}
      </ul>
      {action && <div className="mt-auto pt-1">{action}</div>}
    </div>
  );
}
