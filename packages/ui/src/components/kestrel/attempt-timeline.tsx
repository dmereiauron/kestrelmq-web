"use client";

import * as React from "react";
import { Check, ChevronDown, ChevronUp, Copy } from "lucide-react";
import { toast } from "sonner";
import { cn } from "../../lib/utils";
import { HighlightedJson } from "./masked-json-viewer";
import { StatusBadge, type DeliveryStatus } from "./status-badge";

export type AttemptState = "success" | "error" | "pending" | "idle";

export interface DeliveryAttemptItem {
  /** 1-based attempt index (#1..#5) */
  attemptNumber: number;
  /** Visual semantic state of this attempt */
  state: AttemptState;
  /** HTTP status label or state badge (e.g. "503 Service Unavailable", "PENDING", "NOT RUN") */
  statusLabel: string;
  /** Formatted duration string (e.g. "10,004 ms" or "—") */
  duration?: string;
  /** Next retry / backoff note (e.g. "next in 10s", "scheduled +30m", "final · then DLQ") */
  backoffLabel?: string;
  /** Right-side diagnostic note (e.g. "ECONNRESET · transient", "Retry-After: 44") */
  note?: string;
  /** Masked request payload snapshot */
  requestPayload?: unknown;
  /** Masked upstream response body snapshot */
  response?: unknown;
}

export const DEFAULT_BACKOFF_SCHEDULE = [
  "10s",
  "1m",
  "5m",
  "30m",
] as const;

const STATE_STYLES: Record<
  AttemptState,
  { node: string; pill: string }
> = {
  success: {
    node: "bg-state-success-bg text-state-success",
    pill: "bg-state-success-bg text-state-success",
  },
  error: {
    node: "bg-state-error-bg text-state-error",
    pill: "bg-state-error-bg text-state-error",
  },
  pending: {
    node: "bg-state-warn-bg text-state-warn",
    pill: "bg-state-warn-bg text-state-warn",
  },
  idle: {
    node: "bg-state-neutral-bg text-state-neutral",
    pill: "bg-state-neutral-bg text-state-neutral",
  },
};

export interface AttemptTimelineProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  /** Delivery UUID shown in card header */
  deliveryId?: string;
  /** Overall delivery status shown in card header */
  deliveryStatus?: DeliveryStatus;
  /** Current attempt count for RETRYING header pill */
  currentAttempt?: number;
  /** Maximum attempts budget (defaults to 5) */
  maxAttempts?: number;
  /** Ordered attempts (#1..#5) */
  attempts: DeliveryAttemptItem[];
  /** Attempt numbers expanded initially (defaults to [3] if #3 has payload, else []) */
  defaultExpandedAttempts?: number[];
  /** Backoff schedule steps shown in footer legend */
  backoffSchedule?: readonly string[];
}

function SnapshotPanel({
  attemptNumber,
  requestPayload,
  response,
}: {
  attemptNumber: number;
  requestPayload?: unknown;
  response?: unknown;
}) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = React.useCallback(async () => {
    const bundle = {
      attempt: attemptNumber,
      request_payload: requestPayload ?? null,
      response: response ?? null,
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(bundle, null, 2));
      setCopied(true);
      toast.success(`Attempt #${attemptNumber} snapshot copied`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Failed to copy attempt snapshot");
    }
  }, [attemptNumber, requestPayload, response]);

  if (requestPayload === undefined && response === undefined) {
    return (
      <div className="rounded-[6px] border border-border bg-bg-base/70 px-3.5 py-2.5 font-mono text-xs text-text-muted">
        Attempt has not executed yet — no request/response snapshot recorded.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-[6px] border border-border bg-bg-card p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] text-text-muted">
          request_payload · masked
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy Attempt #${attemptNumber} snapshot`}
          className="inline-flex size-6 items-center justify-center rounded-[5px] text-text-muted transition-colors hover:bg-bg-hover hover:text-text-primary focus-visible:ring-2 focus-visible:ring-ring outline-none"
        >
          {copied ? (
            <Check className="size-3.5 text-dot-ok" />
          ) : (
            <Copy className="size-3.5" />
          )}
        </button>
      </div>

      {requestPayload !== undefined && (
        <HighlightedJson value={requestPayload} compactLine />
      )}

      {response !== undefined && (
        <div className="flex flex-wrap items-baseline gap-1.5 border-t border-border-subtle pt-2 font-mono text-xs">
          <span className="shrink-0 text-text-muted">response:</span>
          <HighlightedJson
            value={response}
            compactLine
            className="inline text-xs"
          />
        </div>
      )}
    </div>
  );
}

export function AttemptTimeline({
  deliveryId,
  deliveryStatus = "RETRYING",
  currentAttempt,
  maxAttempts = 5,
  attempts,
  defaultExpandedAttempts,
  backoffSchedule = DEFAULT_BACKOFF_SCHEDULE,
  className,
  ...props
}: AttemptTimelineProps) {
  const [initialAttempts] = React.useState(() => new Set(attempts.map((attempt) => attempt.attemptNumber)));
  const [expanded, setExpanded] = React.useState<Set<number>>(() => {
    if (defaultExpandedAttempts) {
      return new Set(defaultExpandedAttempts);
    }
    const firstWithSnapshot = attempts.find(
      (a) => a.requestPayload !== undefined || a.response !== undefined
    );
    return firstWithSnapshot
      ? new Set([firstWithSnapshot.attemptNumber])
      : new Set();
  });

  const toggleAttempt = React.useCallback((attemptNumber: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(attemptNumber)) {
        next.delete(attemptNumber);
      } else {
        next.add(attemptNumber);
      }
      return next;
    });
  }, []);

  return (
    <div
      data-slot="attempt-timeline"
      className={cn(
        "overflow-hidden rounded-[8px] border border-border bg-bg-card",
        className
      )}
      {...props}
    >
      <span className="sr-only" role="status" aria-live="polite">Delivery {deliveryId}: {deliveryStatus}.</span>
      {deliveryId && (
        <div className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-4">
          <span className="font-sans text-sm font-semibold text-text-primary">
            Delivery
          </span>
          <span className="truncate font-mono text-xs text-text-secondary">
            {deliveryId}
          </span>
          <div className="flex-1" />
          <StatusBadge
            status={deliveryStatus}
            attempt={currentAttempt}
            maxAttempts={maxAttempts}
            showDot={false}
            size="sm"
          />
        </div>
      )}

      <div className="flex flex-col px-5 pt-2 pb-5">
        {attempts.map((attempt, index) => {
          const isLast = index === attempts.length - 1;
          const isExpanded = expanded.has(attempt.attemptNumber);
          const styles = STATE_STYLES[attempt.state];

          return (
            <div
              key={attempt.attemptNumber}
              className={cn("flex items-stretch gap-4", !initialAttempts.has(attempt.attemptNumber) && "kmq-attempt-reveal")}
            >
              {/* Vertical rail + attempt index node */}
              <div className="flex w-7 shrink-0 flex-col items-center pt-3">
                <span
                  className={cn(
                    "flex size-[22px] shrink-0 items-center justify-center rounded-[8px] border border-border font-mono text-[10px] leading-none",
                    styles.node
                  )}
                >
                  {attempt.attemptNumber}
                </span>
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="mt-1.5 w-px flex-1 bg-border"
                  />
                )}
              </div>

              {/* Attempt summary + expandable payload/response */}
              <div className="flex min-w-0 flex-1 flex-col gap-2.5 py-3">
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => toggleAttempt(attempt.attemptNumber)}
                  className="group flex w-full flex-wrap items-center gap-2.5 rounded-[6px] text-left transition-colors hover:text-text-primary focus-visible:ring-2 focus-visible:ring-ring outline-none"
                >
                  <span className="font-sans text-[13px] font-semibold text-text-primary">
                    Attempt #{attempt.attemptNumber}
                  </span>

                  <span
                    className={cn(
                      "inline-flex items-center rounded-[6px] border border-border px-[9px] py-1 font-mono text-[11px] leading-none tracking-[0.03em]",
                      styles.pill
                    )}
                  >
                    {attempt.statusLabel}
                  </span>

                  <span className="font-mono text-xs text-text-secondary">
                    {attempt.duration ?? "—"}
                  </span>

                  {attempt.backoffLabel && (
                    <>
                      <span
                        aria-hidden="true"
                        className="font-mono text-xs text-text-muted"
                      >
                        ·
                      </span>
                      <span className="font-mono text-xs text-accent-primary">
                        {attempt.backoffLabel}
                      </span>
                    </>
                  )}

                  <span className="flex-1" />

                  {attempt.note && (
                    <span className="font-sans text-[11px] text-text-muted">
                      {attempt.note}
                    </span>
                  )}

                  {isExpanded ? (
                    <ChevronUp className="size-[15px] shrink-0 text-text-muted transition-colors group-hover:text-text-primary" />
                  ) : (
                    <ChevronDown className="size-[15px] shrink-0 text-text-muted transition-colors group-hover:text-text-primary" />
                  )}
                </button>

                {isExpanded && (
                  <SnapshotPanel
                    attemptNumber={attempt.attemptNumber}
                    requestPayload={attempt.requestPayload}
                    response={attempt.response}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Backoff schedule scale */}
      <div className="flex flex-wrap items-center gap-2.5 border-t border-border bg-bg-card px-5 py-3.5">
        <span className="font-sans text-xs text-text-secondary">
          Backoff schedule
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {backoffSchedule.map((step) => (
            <span
              key={step}
              className="inline-flex items-center rounded-[6px] border border-border bg-state-warn-bg px-[9px] py-1 font-mono text-[11px] leading-none text-accent-primary"
            >
              {step}
            </span>
          ))}
        </div>
        <span className="font-mono text-[11px] text-text-muted">
          ± 10% jitter · {maxAttempts} total attempts · 2h tier for extended/replay budgets
        </span>
      </div>
    </div>
  );
}
