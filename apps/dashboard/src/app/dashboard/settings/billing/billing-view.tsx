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
    monthlyLabel: "$0/mo",
    lines: ["10,000 deliveries/month", "Hard limit — ingestion pauses at the cap"],
  },
  PRO: {
    name: "Cloud Pro",
    lines: [
      "500,000 deliveries/month included",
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
    const marker = `${billing.plan}:${billing.isSuspended}`;
    if (syncedPlanRef.current === null) {
      syncedPlanRef.current = marker;
      if (!billing.isSuspended) clearWorkspaceSuspended(activeWorkspace.id);
      return;
    }
    if (syncedPlanRef.current !== marker) {
      syncedPlanRef.current = marker;
      if (!billing.isSuspended) clearWorkspaceSuspended(activeWorkspace.id);
      void reloadWorkspaces();
    }
  }, [billing, activeWorkspace, reloadWorkspaces]);

  const checkoutHandled = React.useRef(false);
  React.useEffect(() => {
    if (!checkoutSuccess || checkoutHandled.current || !cloudWorkspaceId) return;
    checkoutHandled.current = true;
    toast.success("Checkout complete", {
      description: "Thanks! Your subscription is being activated.",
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
              Checkout complete
            </span>
            <p className="font-sans text-[13px] leading-[1.55] text-text-secondary">
              {isPro
                ? "Your workspace is now on Cloud Pro."
                : "Your payment went through. Your plan updates here as soon as Polar confirms the subscription."}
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
                price={PLAN_FEATURES.FREE.monthlyLabel}
                lines={PLAN_FEATURES.FREE.lines}
                current={!isPro}
              />
              <PlanCard
                name={PLAN_FEATURES.PRO.name}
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
          </section>
        </>
      )}
    </div>
  );
}

function PlanCard({
  name,
  price,
  note,
  lines,
  current,
  action,
}: {
  name: string;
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
        current ? "border-accent-primary/60" : "border-[#242429]"
      )}
    >
      <div className="flex items-center justify-between">
        <h4 className="font-sans text-[14px] font-semibold text-text-primary">
          {name}
        </h4>
        {current && (
          <span className="rounded-[6px] border border-[#242429] bg-[#18181B] px-2 py-0.5 font-mono text-[11px] text-accent-primary">
            Current plan
          </span>
        )}
      </div>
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
