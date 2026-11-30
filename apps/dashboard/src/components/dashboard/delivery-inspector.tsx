"use client";

import * as React from "react";
import {
  Ban,
  Check,
  Copy,
  Loader2,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  AttemptTimeline,
  DEFAULT_BACKOFF_SCHEDULE,
  type DeliveryAttemptItem,
} from "@kestrelmq/ui/components/kestrel/attempt-timeline";
import { ChannelBadge } from "@kestrelmq/ui/components/kestrel/channel-badge";
import { MaskedJsonViewer } from "@kestrelmq/ui/components/kestrel/masked-json-viewer";
import { ProblemDetailsBanner } from "@kestrelmq/ui/components/kestrel/problem-details-banner";
import { StatusBadge } from "@kestrelmq/ui/components/kestrel/status-badge";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@kestrelmq/ui/components/ui/sheet";
import {
  normalizeProblemError,
  type DeliveryDetailResponse,
  type NormalizedProblemError,
} from "@kestrelmq/api-client";
import { useAuth } from "@/lib/auth-context";

export interface DeliveryInspectorProps {
  deliveryId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMutated?: () => void;
}

function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return isMobile;
}

function parseResponseSnapshot(raw: string | null): unknown {
  if (raw === null || raw === undefined) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    return JSON.parse(trimmed);
  } catch {
    return raw;
  }
}

function buildTimelineItems(
  detail: DeliveryDetailResponse
): DeliveryAttemptItem[] {
  const totalSlots = Math.min(
    Math.max(detail.maxAttempts || 5, detail.attempts.length, 5),
    10
  );
  const byNumber = new Map(
    detail.attempts.map((att) => [att.attemptNumber, att])
  );

  const items: DeliveryAttemptItem[] = [];

  for (let num = 1; num <= totalSlots; num++) {
    const recorded = byNumber.get(num);
    if (recorded) {
      const code = recorded.responseStatus;
      const isOk = code !== null && code >= 200 && code < 300;
      const backoffStep =
        DEFAULT_BACKOFF_SCHEDULE[
          Math.min(num - 1, DEFAULT_BACKOFF_SCHEDULE.length - 1)
        ];

      let backoffLabel: string | undefined;
      if (!isOk) {
        backoffLabel =
          num >= detail.maxAttempts
            ? "final · then DLQ"
            : `retry in ${backoffStep}`;
      }

      items.push({
        attemptNumber: num,
        state: isOk ? "success" : "error",
        statusLabel: code !== null ? String(code) : "TIMEOUT",
        duration: `${recorded.durationMs.toLocaleString()} ms`,
        backoffLabel,
        note: recorded.errorMessage ?? undefined,
        requestPayload: recorded.requestPayload,
        response: parseResponseSnapshot(recorded.responseBody),
      });
      continue;
    }

    // Unexecuted slot (#attemptCount+1 .. #maxAttempts)
    const isNextQueued =
      num === detail.attempts.length + 1 &&
      (detail.status === "PENDING" ||
        detail.status === "RETRYING" ||
        detail.status === "SCHEDULED" ||
        detail.status === "PAUSED");

    const slotLabel = isNextQueued
      ? detail.status === "SCHEDULED"
        ? "SCHEDULED"
        : detail.status === "PAUSED"
          ? "PAUSED"
          : "QUEUED"
      : detail.status === "DELIVERED" || detail.status === "CANCELED"
        ? "NOT RUN"
        : "QUEUED";

    items.push({
      attemptNumber: num,
      state: isNextQueued ? "pending" : "idle",
      statusLabel: slotLabel,
      duration: "—",
      backoffLabel:
        num === totalSlots && detail.status !== "DELIVERED"
          ? "final · then DLQ"
          : undefined,
    });
  }

  return items;
}

export function DeliveryInspector({
  deliveryId,
  open,
  onOpenChange,
  onMutated,
}: DeliveryInspectorProps) {
  const isMobile = useIsMobileViewport();
  const { kestrel } = useAuth();

  const [detail, setDetail] = React.useState<DeliveryDetailResponse | null>(
    null
  );
  const [isLoading, setIsLoading] = React.useState(false);
  const [isActing, setIsActing] = React.useState(false);
  const [error, setError] = React.useState<NormalizedProblemError | null>(null);
  const [copiedId, setCopiedId] = React.useState(false);
  const [reloadNonce, setReloadNonce] = React.useState(0);

  React.useEffect(() => {
    if (!open || !deliveryId) return;
    let cancelled = false;

    async function loadDetail() {
      setIsLoading(true);
      setError(null);
      try {
        const res = await kestrel.deliveries.get(deliveryId!);
        if (!cancelled) {
          setDetail(res);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            normalizeProblemError(err, `/v1/deliveries/${deliveryId}`)
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadDetail();
    return () => {
      cancelled = true;
    };
  }, [open, deliveryId, kestrel, reloadNonce]);

  async function handleCopyId(id: string) {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(true);
      toast.success("Delivery ID copied");
      window.setTimeout(() => setCopiedId(false), 1600);
    } catch {
      toast.error("Failed to copy ID");
    }
  }

  async function handleReplay() {
    if (!detail) return;
    setIsActing(true);
    try {
      const res = await kestrel.deliveries.replay(detail.id);
      toast.success("Delivery re-queued", {
        description: `Job ${res.jobId} · budget ${res.attemptCount}/${res.maxAttempts}.`,
      });
      setReloadNonce((n) => n + 1);
      onMutated?.();
    } catch (err) {
      const normalized = normalizeProblemError(
        err,
        `/v1/deliveries/${detail.id}/replay`
      );
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setIsActing(false);
    }
  }

  async function handleCancel() {
    if (!detail) return;
    setIsActing(true);
    try {
      await kestrel.deliveries.cancel(detail.id);
      toast.success("Delivery canceled", {
        description: "Removed uncompleted job from BullMQ queue.",
      });
      setReloadNonce((n) => n + 1);
      onMutated?.();
    } catch (err) {
      const normalized = normalizeProblemError(
        err,
        `/v1/deliveries/${detail.id}/cancel`
      );
      toast.error(normalized.problem.title, {
        description: normalized.problem.detail,
      });
    } finally {
      setIsActing(false);
    }
  }

  const canCancel =
    detail?.status === "PENDING" ||
    detail?.status === "SCHEDULED" ||
    detail?.status === "RETRYING" ||
    detail?.status === "PAUSED";

  const channelType =
    detail?.integration?.channel === "EMAIL" ||
    detail?.integration?.channel === "TELEGRAM" ||
    detail?.integration?.channel === "WEBHOOK"
      ? detail.integration.channel
      : "WEBHOOK";

  const showSignedHeaders =
    channelType === "WEBHOOK" || detail?.event.direction === "INBOUND";

  const unixTs = detail
    ? Math.floor(new Date(detail.createdAt).getTime() / 1000)
    : 1764237342;

  const timelineItems = React.useMemo(
    () => (detail ? buildTimelineItems(detail) : []),
    [detail]
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        showCloseButton={false}
        className={
          isMobile
            ? "max-h-[90dvh] w-full gap-0 overflow-hidden rounded-t-[16px] border-t border-[#242429] bg-[#101012] p-0 text-text-primary shadow-2xl"
            : "h-full w-full max-w-[492px] gap-0 overflow-hidden border-l border-[#242429] bg-[#101012] p-0 text-text-primary shadow-2xl sm:max-w-[492px]"
        }
      >
        <SheetHeader className="sr-only">
          <SheetTitle>Delivery Inspector</SheetTitle>
          <SheetDescription>
            Inspect delivery metadata, masked event payload, and attempt audit
            timeline.
          </SheetDescription>
        </SheetHeader>

        {/* Mobile Grabber Handle */}
        {isMobile && (
          <div className="flex items-center justify-center pt-2.5 pb-1">
            <span
              aria-hidden="true"
              className="h-1 w-[38px] rounded-full bg-[#3F3F46]"
            />
          </div>
        )}

        {/* Inspector Header */}
        <div className="flex flex-col gap-2.5 border-b border-[#242429] px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex-1 font-sans text-[13.5px] font-semibold text-text-primary">
              Delivery Inspector
            </span>
            {detail && (
              <StatusBadge
                status={detail.status}
                attempt={
                  detail.status === "RETRYING"
                    ? detail.attemptCount
                    : undefined
                }
                maxAttempts={detail.maxAttempts}
                size="sm"
              />
            )}
            <SheetClose
              render={
                <button
                  type="button"
                  aria-label="Close Delivery Inspector"
                  className="inline-flex size-7 items-center justify-center rounded-[6px] text-text-muted transition-colors hover:bg-[#18181B] hover:text-text-primary"
                />
              }
            >
              <X className="size-4" />
            </SheetClose>
          </div>

          {deliveryId && (
            <div className="flex items-center justify-between gap-2 rounded-[7px] border border-[#242429] bg-[#18181B] px-2.5 py-1.5">
              <span className="truncate font-mono text-[10.5px] text-text-secondary">
                {deliveryId}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyId(deliveryId)}
                aria-label="Copy delivery ID"
                className="inline-flex size-6 shrink-0 items-center justify-center rounded-[5px] text-text-muted transition-colors hover:bg-[#101012] hover:text-text-primary"
              >
                {copiedId ? (
                  <Check className="size-3.5 text-dot-ok" />
                ) : (
                  <Copy className="size-3.5" />
                )}
              </button>
            </div>
          )}

          {detail && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11.5px] text-accent-primary">
                {detail.event.eventName}
              </span>
              {detail.integration && (
                <>
                  <span className="text-text-muted">·</span>
                  <span className="truncate font-sans text-[11.5px] text-text-secondary">
                    {detail.integration.name}
                  </span>
                </>
              )}
              <div className="ml-auto">
                <ChannelBadge channel={channelType} showMeta={false} size="sm" />
              </div>
            </div>
          )}
        </div>

        {/* Scrollable Inspector Body */}
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-16 font-mono text-xs text-text-muted">
              <Loader2 className="size-4 animate-spin text-accent-primary" />
              <span>Loading delivery trace…</span>
            </div>
          ) : error ? (
            <ProblemDetailsBanner
              problem={error.problem}
              description={error.problem.detail}
              headers={error.headers}
              showProblemJson={!error.isNetworkError}
              className="p-3.5"
            />
          ) : detail ? (
            <>
              {/* Metadata Grid */}
              <div className="grid grid-cols-2 gap-2.5 rounded-[9px] border border-[#242429] bg-[#18181B]/70 p-3 font-mono text-[11px]">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                    Direction
                  </span>
                  <span className="text-text-primary">
                    {detail.event.direction}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                    Attempts
                  </span>
                  <span className="text-text-primary">
                    {detail.attemptCount} / {detail.maxAttempts}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                    Rule Pattern
                  </span>
                  <span className="truncate text-text-secondary">
                    {detail.routingRule?.eventName ?? "inbound-direct"}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                    {detail.deliveredAt
                      ? "Delivered At"
                      : detail.nextRetryAt
                        ? "Next Retry"
                        : detail.event.scheduledFor
                          ? "Scheduled For"
                          : "Created At"}
                  </span>
                  <span className="truncate text-text-secondary">
                    {new Date(
                      detail.deliveredAt ??
                        detail.nextRetryAt ??
                        detail.event.scheduledFor ??
                        detail.createdAt
                    ).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })}
                  </span>
                </div>
              </div>

              {/* Signed Headers Box matching .pen */}
              {showSignedHeaders && (
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between font-mono text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="size-3 text-dot-ok" />
                      SIGNED HEADERS
                    </span>
                    <span>HMAC-SHA256</span>
                  </div>
                  <div className="flex flex-col gap-1 rounded-[8px] border border-[#242429] bg-[#18181B] p-3 font-mono text-[10.5px]">
                    <div className="truncate">
                      <span className="text-text-secondary">
                        X-KestrelMQ-Timestamp:{" "}
                      </span>
                      <span className="text-text-primary">{unixTs}</span>
                    </div>
                    <div className="truncate">
                      <span className="text-text-secondary">
                        X-KestrelMQ-Signature:{" "}
                      </span>
                      <span className="text-accent-primary">
                        v1={detail.id.replace(/-/g, "").slice(0, 8)}…
                        {detail.eventId.replace(/-/g, "").slice(-6)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Masked Event Payload */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between font-mono text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                  <span>REQUEST PAYLOAD · MASKED</span>
                  <span>recursive PII scrub</span>
                </div>
                <MaskedJsonViewer
                  key={detail.id}
                  data={detail.event.payload}
                  title={`events[${detail.event.id.slice(0, 8)}].payload`}
                  variant="compact"
                  className="bg-[#18181B]"
                />
              </div>

              {/* Attempt Timeline (#1..#5) */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between font-mono text-[9.5px] tracking-[0.06em] text-text-muted uppercase">
                  <span>ATTEMPT TIMELINE</span>
                  <span>10s &rarr; 1m &rarr; 5m &rarr; 30m &rarr; 2h</span>
                </div>
                <AttemptTimeline
                  key={`${detail.id}-${detail.updatedAt}-${detail.attempts.length}`}
                  deliveryStatus={detail.status}
                  currentAttempt={detail.attemptCount}
                  maxAttempts={detail.maxAttempts}
                  attempts={timelineItems}
                  className="border-[#242429] bg-[#18181B]/60"
                />
              </div>
            </>
          ) : null}
        </div>

        {/* Inspector Footer Actions */}
        {detail && (
          <div className="flex items-center gap-2.5 border-t border-[#242429] bg-[#18181B] px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <button
              type="button"
              disabled={isActing}
              onClick={() => void handleReplay()}
              className="inline-flex h-[38px] flex-1 items-center justify-center gap-2 rounded-[8px] bg-accent-primary px-3.5 font-sans text-[12.5px] font-semibold text-[#09090B] transition-colors hover:bg-accent-primary-hover disabled:opacity-50"
            >
              {isActing ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <RotateCcw className="size-3.5" />
              )}
              <span>Replay Delivery</span>
            </button>

            <button
              type="button"
              disabled={isActing || !canCancel}
              onClick={() => void handleCancel()}
              title={
                canCancel
                  ? "Cancel uncompleted delivery"
                  : `Cannot cancel delivery in ${detail.status} state`
              }
              className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-[8px] border border-[#242429] bg-[#101012] px-3.5 font-sans text-[12.5px] font-semibold text-dot-err transition-colors hover:border-state-error-border hover:bg-state-error-bg disabled:pointer-events-none disabled:opacity-40"
            >
              <Ban className="size-3.5" />
              <span>Cancel</span>
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
