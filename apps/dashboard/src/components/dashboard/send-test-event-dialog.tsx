"use client";

import * as React from "react";
import { SdkQuickstartSnippet } from "@/components/dashboard/sdk-quickstart-snippet";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@kestrelmq/ui/components/ui/dialog";
import { ProblemDetailsBanner } from "@kestrelmq/ui/components/kestrel/problem-details-banner";
import { StatusBadge } from "@kestrelmq/ui/components/kestrel/status-badge";
import { cn } from "@kestrelmq/ui/lib/utils";
import {
  matchesRoutingPattern,
  type EventSchemaItem,
  type RoutingRuleItem,
  type SendEventResponse,
} from "@kestrelmq/api-client";
import { useAuth } from "@/lib/auth-context";
import { useSendTestEvent } from "@/lib/queries/deliveries";
import { useRulesQuery, useSchemasQuery } from "@/lib/queries/workspace-data";

const EMPTY_SCHEMAS: EventSchemaItem[] = [];
const EMPTY_RULES: RoutingRuleItem[] = [];

export const KESTREL_EVENT_SENT_DOM_EVENT = "kmq:event-sent";

export interface SendTestEventDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultEventName?: string;
  onEventSent?: (receipt: SendEventResponse) => void;
}

const FALLBACK_EVENT_NAME = "order.paid";

const WILDCARD_EVENT_SUFFIXES: Record<string, string> = {
  order: "created",
  payment: "succeeded",
  user: "created",
  invoice: "paid",
};

/**
 * Derives a concrete event type from a routing-rule pattern so the test event
 * matches at least that rule (`order.*` -> `order.created`, exact names as-is).
 */
export function deriveEventTypeFromPattern(pattern: string): string | null {
  const trimmed = pattern.trim();
  if (!trimmed) return null;

  let candidate: string;
  if (!trimmed.includes("*")) {
    candidate = trimmed;
  } else if (trimmed === "*") {
    candidate = "test.event";
  } else if (trimmed.endsWith(".*")) {
    const prefix = trimmed.slice(0, -2);
    const root = prefix.split(".")[0] ?? prefix;
    candidate = `${prefix}.${WILDCARD_EVENT_SUFFIXES[root] ?? "created"}`;
  } else {
    candidate = trimmed.replace(/\*/g, "created");
  }

  return candidate && !candidate.includes("*") &&
    matchesRoutingPattern(trimmed, candidate)
    ? candidate
    : null;
}

function makeSuggestedIdempotencyKey(eventName: string): string {
  const safeEvent = (eventName || "event")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .slice(0, 32);
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${safeEvent}-${suffix}`;
}

const DEFAULT_PAYLOAD = JSON.stringify(
  {
    orderId: "ord_9001",
    amount: 149.99,
    currency: "USD",
    customer: {
      email: "ava@example.com",
    },
  },
  null,
  2
);

export function SendTestEventDialog({
  open,
  onOpenChange,
  defaultEventName = FALLBACK_EVENT_NAME,
  onEventSent,
}: SendTestEventDialogProps) {
  const { isDemoMode } = useAuth();

  // Workspace schemas & routing rules, only fetched while the dialog is open
  const schemas = useSchemasQuery({ enabled: open }).data ?? EMPTY_SCHEMAS;
  const rules = useRulesQuery({ enabled: open }).data ?? EMPTY_RULES;
  const sendEvent = useSendTestEvent();

  const [selectedPreset, setSelectedPreset] =
    React.useState<string>(defaultEventName);
  const [eventName, setEventName] = React.useState<string>(defaultEventName);
  const [payloadText, setPayloadText] = React.useState<string>(DEFAULT_PAYLOAD);

  const [showRecipient, setShowRecipient] = React.useState<boolean>(false);
  const [recipientEmail, setRecipientEmail] = React.useState<string>("");
  const [telegramChatId, setTelegramChatId] = React.useState<string>("");
  const [webhookUrl, setWebhookUrl] = React.useState<string>("");

  const [idempotencyKey, setIdempotencyKey] = React.useState<string>(() =>
    makeSuggestedIdempotencyKey(defaultEventName)
  );
  const [deliverAtMode, setDeliverAtMode] = React.useState<
    "immediate" | "scheduled"
  >("immediate");
  const [deliverAtInput, setDeliverAtInput] = React.useState<string>("");
  const [simulate500, setSimulate500] = React.useState<boolean>(false);

  const isSending = sendEvent.isPending;
  const apiError = sendEvent.problemError;
  const receipt = sendEvent.data ?? null;
  const [copiedEventId, setCopiedEventId] = React.useState<boolean>(false);

  // Smart default: seed the event type from the first active routing rule
  // while the field is untouched.
  const [eventTouched, setEventTouched] = React.useState<boolean>(false);
  const [appliedSmartDefault, setAppliedSmartDefault] = React.useState<
    string | null
  >(null);
  const smartDefault = React.useMemo(() => {
    const firstActive = rules.find((r) => r.isActive);
    return firstActive ? deriveEventTypeFromPattern(firstActive.eventName) : null;
  }, [rules]);
  if (
    open &&
    !eventTouched &&
    smartDefault &&
    appliedSmartDefault !== smartDefault
  ) {
    setAppliedSmartDefault(smartDefault);
    setEventName(smartDefault);
    setSelectedPreset(smartDefault);
    setIdempotencyKey(makeSuggestedIdempotencyKey(smartDefault));
  }

  // Live JSON syntax & object validation
  const payloadValidation = React.useMemo(() => {
    const trimmed = payloadText.trim();
    if (!trimmed) {
      return {
        valid: false,
        parsed: null as Record<string, unknown> | null,
        error: "Payload JSON cannot be empty.",
      };
    }

    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (
        typeof parsed !== "object" ||
        parsed === null ||
        Array.isArray(parsed)
      ) {
        return {
          valid: false,
          parsed: null,
          error: "Payload root must be a JSON object ({ ... }).",
        };
      }
      return {
        valid: true,
        parsed: parsed as Record<string, unknown>,
        error: null,
      };
    } catch (err) {
      return {
        valid: false,
        parsed: null,
        error: err instanceof Error ? err.message : "Invalid JSON syntax.",
      };
    }
  }, [payloadText]);

  // DeliverAt ISO validation
  const deliverAtValidation = (() => {
    if (deliverAtMode === "immediate") {
      return { valid: true, iso: undefined as string | undefined, error: null };
    }
    const raw = deliverAtInput.trim();
    if (!raw) {
      return {
        valid: false,
        iso: undefined,
        error: "Specify an ISO-8601 datetime for SCHEDULED execution.",
      };
    }
    const parsedDate = new Date(raw);
    if (Number.isNaN(parsedDate.getTime())) {
      return {
        valid: false,
        iso: undefined,
        error: "Invalid ISO-8601 timestamp (e.g. 2026-12-01T09:00:00.000Z).",
      };
    }
    return {
      valid: true,
      iso: parsedDate.toISOString(),
      error: null,
    };
  })();

  const activeSchema =
    schemas.find((s) => s.eventName === eventName.trim()) ?? null;

  const matchedRulesCount = eventName.trim()
    ? rules.filter(
        (r) =>
          r.isActive && matchesRoutingPattern(r.eventName, eventName.trim())
      ).length
    : 0;

  function handleSelectSchema(schema: EventSchemaItem) {
    setEventTouched(true);
    setSelectedPreset(schema.eventName);
    setEventName(schema.eventName);
    setPayloadText(JSON.stringify(schema.samplePayload, null, 2));
    setIdempotencyKey(makeSuggestedIdempotencyKey(schema.eventName));
    sendEvent.reset();
  }

  function handleCustomPreset() {
    setEventTouched(true);
    setSelectedPreset("__custom__");
    sendEvent.reset();
  }

  function handleFormatJson() {
    if (!payloadValidation.valid || !payloadValidation.parsed) return;
    setPayloadText(JSON.stringify(payloadValidation.parsed, null, 2));
  }

  function applyScheduleOffsetMinutes(minutesFromNow: number) {
    setDeliverAtMode("scheduled");
    const target = new Date(Date.now() + minutesFromNow * 60_000);
    setDeliverAtInput(target.toISOString());
  }

  async function handleCopyEventId(id: string) {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedEventId(true);
      toast.success("Copied eventId to clipboard");
      setTimeout(() => setCopiedEventId(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  function handleResetForAnother() {
    sendEvent.reset();
    setIdempotencyKey(makeSuggestedIdempotencyKey(eventName));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendEvent.reset();

    const trimmedEvent = eventName.trim();
    if (!trimmedEvent) {
      toast.error("Event name is required", {
        description: "Choose an event schema or enter a custom event name.",
      });
      return;
    }

    if (!payloadValidation.valid || !payloadValidation.parsed) {
      toast.error("Invalid JSON payload", {
        description: payloadValidation.error ?? "Fix JSON syntax before sending.",
      });
      return;
    }

    if (!deliverAtValidation.valid) {
      toast.error("Invalid deliverAt timestamp", {
        description: deliverAtValidation.error ?? "Provide a valid ISO datetime.",
      });
      return;
    }

    const recipientObj: Record<string, unknown> = {};
    if (recipientEmail.trim()) {
      recipientObj.email = recipientEmail.trim();
    }
    if (telegramChatId.trim()) {
      recipientObj.telegramChatId = telegramChatId.trim();
    }
    if (webhookUrl.trim()) {
      recipientObj.webhookUrl = webhookUrl.trim();
    }

    const finalPayload: Record<string, unknown> = {
      ...payloadValidation.parsed,
      ...(isDemoMode && simulate500 ? { __simulate500: true } : {}),
    };

    sendEvent.mutate(
      {
        event: trimmedEvent,
        payload: finalPayload,
        ...(Object.keys(recipientObj).length > 0
          ? { recipient: recipientObj }
          : {}),
        ...(deliverAtValidation.iso
          ? { deliverAt: deliverAtValidation.iso }
          : {}),
        ...(idempotencyKey.trim()
          ? { idempotencyKey: idempotencyKey.trim() }
          : {}),
      },
      {
        onSuccess: (response) => {
          const deliveriesCreated =
            response.deliveries?.length ?? response.deliveryIds?.length ?? 0;

          toast.success("202 Accepted · Event ingested", {
            description: `${trimmedEvent} (${deliveriesCreated} ${
              deliveriesCreated === 1 ? "delivery" : "deliveries"
            } created)`,
          });

          onEventSent?.(response);
          window.dispatchEvent(
            new CustomEvent(KESTREL_EVENT_SENT_DOM_EVENT, { detail: response })
          );
        },
      }
    );
  }

  const deliveriesCreatedCount =
    receipt?.deliveries?.length ?? receipt?.deliveryIds?.length ?? 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[92dvh] w-full max-w-[calc(100%-1.5rem)] gap-0 overflow-hidden rounded-[14px] border border-[#242429] bg-[#101012] p-0 text-text-primary shadow-2xl ring-0 sm:max-w-[540px]"
      >
        {/* Header matching (d) Send Test Event Modal in .pen */}
        <div className="flex items-center gap-2.5 border-b border-[#242429] px-[18px] py-4">
          <Zap
            aria-hidden="true"
            className="size-4 shrink-0 text-accent-primary"
          />
          <DialogTitle className="flex-1 font-sans text-[14.5px] font-semibold text-text-primary">
            Send Test Event
          </DialogTitle>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 font-mono text-[10px]",
              isDemoMode
                ? "border-accent-primary/35 bg-state-warn-bg text-accent-primary"
                : "border-state-success-border bg-state-success-bg text-state-success"
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 rounded-full",
                isDemoMode ? "bg-accent-primary" : "bg-dot-ok"
              )}
            />
            {isDemoMode ? "Demo SDK" : "Live SDK"}
          </span>
          <DialogClose
            render={
              <button
                type="button"
                aria-label="Close modal"
                className="inline-flex size-7 items-center justify-center rounded-[6px] text-text-muted transition-colors hover:bg-[#18181B] hover:text-text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              />
            }
          >
            <X className="size-4" />
          </DialogClose>
        </div>

        <DialogDescription className="sr-only">
          Publish a single or scheduled test event via @kestrelmq/sdk
          kestrel.events.send.
        </DialogDescription>

        {/* 202 Accepted Receipt State */}
        {receipt ? (
          <div className="flex min-w-0 flex-col">
            <div className="flex max-h-[70dvh] min-w-0 flex-col gap-4 overflow-y-auto p-[18px]">
              <div className="flex items-start gap-3 rounded-[10px] border border-state-success-border bg-state-success-bg p-3.5">
                <CheckCircle2 className="mt-0.5 size-[18px] shrink-0 text-state-success" />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12px] font-semibold text-state-success">
                      202 Accepted
                    </span>
                    <span className="font-mono text-[11px] text-text-secondary">
                      POST /v1/events
                    </span>
                    {receipt.idempotentReplay && (
                      <span className="rounded-[5px] border border-accent-primary/40 bg-state-warn-bg px-2 py-0.5 font-mono text-[10px] text-accent-primary">
                        idempotentReplay: true
                      </span>
                    )}
                  </div>
                  <p className="font-sans text-[12.5px] text-text-secondary">
                    Dispatched{" "}
                    <code className="rounded bg-[#18181B] px-1.5 py-0.5 font-mono text-[11.5px] text-text-primary">
                      {receipt.eventName}
                    </code>{" "}
                    via <code className="font-mono text-[11.5px]">kestrel.events.send()</code>.
                  </p>
                </div>
              </div>

              {/* Key Receipt Metrics */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5 rounded-[9px] border border-[#242429] bg-[#18181B] p-3">
                  <span className="font-mono text-[10px] tracking-[0.06em] text-text-muted uppercase">
                    eventId
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="truncate font-mono text-[11.5px] text-text-primary">
                      {receipt.eventId}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyEventId(receipt.eventId)}
                      aria-label="Copy eventId"
                      className="ml-auto inline-flex size-6 shrink-0 items-center justify-center rounded-[5px] border border-[#242429] bg-[#101012] text-text-muted transition-colors hover:text-text-primary"
                    >
                      {copiedEventId ? (
                        <Check className="size-3 text-state-success" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 rounded-[9px] border border-[#242429] bg-[#18181B] p-3">
                  <span className="font-mono text-[10px] tracking-[0.06em] text-text-muted uppercase">
                    deliveriesCreated
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[18px] leading-none font-semibold text-accent-primary">
                      {deliveriesCreatedCount}
                    </span>
                    {receipt.scheduledFor ? (
                      <StatusBadge status="SCHEDULED" size="sm" />
                    ) : (
                      <StatusBadge status="PENDING" size="sm" />
                    )}
                  </div>
                </div>
              </div>

              {receipt.scheduledFor && (
                <div className="flex items-center gap-2 rounded-[8px] border border-accent-agent-border bg-accent-agent-bg px-3 py-2 font-mono text-[11px] text-accent-agent">
                  <Clock className="size-3.5 shrink-0" />
                  <span>scheduledFor: {receipt.scheduledFor}</span>
                </div>
              )}

              {/* Created Deliveries Summary */}
              {receipt.deliveries && receipt.deliveries.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="font-mono text-[10px] tracking-[0.06em] text-text-muted uppercase">
                    Enqueued Deliveries ({receipt.deliveries.length})
                  </span>
                  <div className="flex flex-col divide-y divide-[#242429] rounded-[9px] border border-[#242429] bg-[#18181B]">
                    {receipt.deliveries.map((del) => (
                      <div
                        key={del.id}
                        className="flex items-center justify-between gap-3 px-3 py-2.5"
                      >
                        <span className="truncate font-mono text-[11px] text-text-secondary">
                          {del.id}
                        </span>
                        <StatusBadge status={del.status} size="sm" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <SdkQuickstartSnippet
                title="Send this event from your code"
                event={receipt.eventName}
                payload={payloadValidation.parsed}
                idempotencyKey={receipt.idempotencyKey}
                className="bg-[#0C0C0E] p-3.5"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#242429] bg-[#18181B] px-[18px] py-3.5">
              <button
                type="button"
                onClick={handleResetForAnother}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[8px] border border-[#242429] bg-transparent px-4 font-sans text-[12.5px] font-semibold text-text-primary transition-colors hover:bg-[#101012]"
              >
                <RefreshCw className="size-3.5 text-text-muted" />
                <span>Send Another</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="inline-flex h-9 items-center justify-center rounded-[8px] bg-accent-primary px-4 font-sans text-[12.5px] font-semibold text-[#09090B] transition-colors hover:bg-accent-primary-hover"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form noValidate onSubmit={handleSubmit} className="flex flex-col">
            <div className="flex max-h-[72dvh] flex-col gap-4 overflow-y-auto p-[18px]">
              {apiError && (
                <ProblemDetailsBanner
                  problem={apiError.problem}
                  description={apiError.problem.detail}
                  headers={apiError.headers}
                  showProblemJson={!apiError.isNetworkError}
                  className="p-3.5"
                />
              )}

              {/* Event Schema Selector + Custom Event Input */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="ste-event-name"
                    className="font-sans text-[11.5px] font-medium text-text-secondary"
                  >
                    Event name
                  </label>
                  {activeSchema && (
                    <StatusBadge
                      status={activeSchema.validationMode}
                      size="sm"
                      label={`Schema · ${activeSchema.validationMode}`}
                    />
                  )}
                </div>

                {/* Schema Preset Pills */}
                {schemas.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {schemas.map((schema) => {
                      const active =
                        selectedPreset === schema.eventName &&
                        eventName.trim() === schema.eventName;
                      return (
                        <button
                          key={schema.id}
                          type="button"
                          onClick={() => handleSelectSchema(schema)}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1 font-mono text-[11px] transition-colors",
                            active
                              ? "border-accent-primary bg-state-warn-bg text-accent-primary"
                              : "border-[#242429] bg-[#18181B] text-text-secondary hover:border-[#3F3F46] hover:text-text-primary"
                          )}
                        >
                          <Sparkles className="size-3 shrink-0 opacity-80" />
                          <span>{schema.eventName}</span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={handleCustomPreset}
                      className={cn(
                        "inline-flex items-center rounded-[6px] border px-2.5 py-1 font-mono text-[11px] transition-colors",
                        selectedPreset === "__custom__"
                          ? "border-accent-primary bg-state-warn-bg text-accent-primary"
                          : "border-[#242429] bg-[#18181B] text-text-muted hover:text-text-primary"
                      )}
                    >
                      Custom
                    </button>
                  </div>
                )}

                <input
                  id="ste-event-name"
                  type="text"
                  value={eventName}
                  onChange={(e) => {
                    setEventTouched(true);
                    setEventName(e.target.value);
                    setSelectedPreset("__custom__");
                  }}
                  placeholder="order.paid"
                  className="h-[40px] w-full rounded-[8px] border border-[#242429] bg-[#18181B] px-[13px] font-mono text-[12.5px] text-text-primary placeholder:text-text-muted focus:border-accent-primary focus:outline-none"
                />
                <span className="font-mono text-[10px] text-text-muted">
                  Matched against active routing rules · wildcards allowed (e.g.{" "}
                  <span className="text-text-secondary">order.*</span>)
                </span>
              </div>

              {/* JSON Payload Editor */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="ste-payload-json"
                    className="font-sans text-[11.5px] font-medium text-text-secondary"
                  >
                    Payload (JSON)
                  </label>
                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 font-mono text-[10.5px]",
                        payloadValidation.valid
                          ? "text-state-success"
                          : "text-state-error"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-1.5 rounded-full",
                          payloadValidation.valid
                            ? "bg-dot-ok"
                            : "bg-state-error"
                        )}
                      />
                      {payloadValidation.valid ? "Valid JSON" : "Syntax error"}
                    </span>
                    <button
                      type="button"
                      disabled={!payloadValidation.valid}
                      onClick={handleFormatJson}
                      className="rounded-[5px] border border-[#242429] bg-[#18181B] px-2 py-0.5 font-mono text-[10px] text-text-secondary transition-colors hover:text-text-primary disabled:opacity-40"
                    >
                      Format
                    </button>
                  </div>
                </div>

                <textarea
                  id="ste-payload-json"
                  rows={5}
                  spellCheck={false}
                  value={payloadText}
                  onChange={(e) => setPayloadText(e.target.value)}
                  aria-invalid={!payloadValidation.valid}
                  className={cn(
                    "w-full resize-y rounded-[8px] border bg-[#18181B] p-3 font-mono text-[12px] leading-[1.55] text-text-primary placeholder:text-text-muted focus:outline-none",
                    payloadValidation.valid
                      ? "border-[#242429] focus:border-accent-primary"
                      : "border-state-error"
                  )}
                />

                {!payloadValidation.valid && payloadValidation.error && (
                  <p className="font-mono text-[11px] text-state-error">
                    {payloadValidation.error}
                  </p>
                )}
              </div>

              {/* Optional Recipient Overrides */}
              <div className="flex flex-col gap-2.5 rounded-[9px] border border-[#242429] bg-[#18181B]/60 p-3">
                <button
                  type="button"
                  onClick={() => setShowRecipient((prev) => !prev)}
                  className="flex w-full items-center justify-between gap-2 text-left"
                >
                  <span className="inline-flex items-center gap-2 font-sans text-[12px] font-medium text-text-secondary">
                    <SlidersHorizontal className="size-3.5 text-text-muted" />
                    <span>Recipient overrides (optional)</span>
                  </span>
                  <span className="font-mono text-[10.5px] text-accent-primary">
                    {showRecipient ? "Hide" : "Configure"}
                  </span>
                </button>

                {showRecipient && (
                  <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-3">
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="ste-recipient-email"
                        className="font-mono text-[10px] text-text-muted"
                      >
                        recipient.email
                      </label>
                      <input
                        id="ste-recipient-email"
                        type="email"
                        placeholder="ava@example.com"
                        value={recipientEmail}
                        onChange={(e) => setRecipientEmail(e.target.value)}
                        className="h-8 rounded-[7px] border border-[#242429] bg-[#101012] px-2.5 font-mono text-[11.5px] text-text-primary placeholder:text-text-muted focus:border-accent-primary focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="ste-recipient-tg"
                        className="font-mono text-[10px] text-text-muted"
                      >
                        recipient.telegramChatId
                      </label>
                      <input
                        id="ste-recipient-tg"
                        type="text"
                        placeholder="884512003"
                        value={telegramChatId}
                        onChange={(e) => setTelegramChatId(e.target.value)}
                        className="h-8 rounded-[7px] border border-[#242429] bg-[#101012] px-2.5 font-mono text-[11.5px] text-text-primary placeholder:text-text-muted focus:border-accent-primary focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="ste-recipient-webhook"
                        className="font-mono text-[10px] text-text-muted"
                      >
                        recipient.webhookUrl
                      </label>
                      <input
                        id="ste-recipient-webhook"
                        type="url"
                        placeholder="https://hooks.example.com/mq"
                        value={webhookUrl}
                        onChange={(e) => setWebhookUrl(e.target.value)}
                        className="h-8 rounded-[7px] border border-[#242429] bg-[#101012] px-2.5 font-mono text-[11.5px] text-text-primary placeholder:text-text-muted focus:border-accent-primary focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Idempotency-Key & Deliver at (SCHEDULED) Row */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="ste-idempotency-key"
                      className="font-sans text-[11.5px] font-medium text-text-secondary"
                    >
                      Idempotency-Key
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setIdempotencyKey(makeSuggestedIdempotencyKey(eventName))
                      }
                      className="font-mono text-[10px] text-text-muted transition-colors hover:text-accent-primary"
                    >
                      Regenerate
                    </button>
                  </div>
                  <input
                    id="ste-idempotency-key"
                    type="text"
                    placeholder="order-paid-ord_9001"
                    value={idempotencyKey}
                    onChange={(e) => setIdempotencyKey(e.target.value)}
                    className="h-[40px] w-full rounded-[8px] border border-[#242429] bg-[#18181B] px-[13px] font-mono text-[12px] text-text-primary placeholder:text-text-muted focus:border-accent-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="ste-deliver-at"
                      className="font-sans text-[11.5px] font-medium text-text-secondary"
                    >
                      Deliver at
                    </label>
                    <div className="flex items-center gap-1.5 font-mono text-[10px]">
                      <button
                        type="button"
                        onClick={() => {
                          setDeliverAtMode("immediate");
                          setDeliverAtInput("");
                        }}
                        className={cn(
                          "transition-colors",
                          deliverAtMode === "immediate"
                            ? "font-semibold text-accent-primary"
                            : "text-text-muted hover:text-text-primary"
                        )}
                      >
                        Now
                      </button>
                      <span className="text-text-muted">·</span>
                      <button
                        type="button"
                        onClick={() => applyScheduleOffsetMinutes(5)}
                        className="text-text-muted transition-colors hover:text-accent-agent"
                      >
                        +5m
                      </button>
                      <span className="text-text-muted">·</span>
                      <button
                        type="button"
                        onClick={() => applyScheduleOffsetMinutes(60)}
                        className="text-text-muted transition-colors hover:text-accent-agent"
                      >
                        +1h
                      </button>
                    </div>
                  </div>

                  {deliverAtMode === "immediate" ? (
                    <button
                      type="button"
                      onClick={() => applyScheduleOffsetMinutes(15)}
                      className="flex h-[40px] w-full items-center justify-between rounded-[8px] border border-[#242429] bg-[#18181B] px-[13px] font-sans text-[12.5px] text-text-primary transition-colors hover:border-[#3F3F46]"
                    >
                      <span>Immediately</span>
                      <span className="font-mono text-[10px] text-text-muted">
                        Schedule ISO &rarr;
                      </span>
                    </button>
                  ) : (
                    <input
                      id="ste-deliver-at"
                      type="text"
                      placeholder="2026-12-01T09:00:00.000Z"
                      value={deliverAtInput}
                      onChange={(e) => setDeliverAtInput(e.target.value)}
                      aria-invalid={!deliverAtValidation.valid}
                      className={cn(
                        "h-[40px] w-full rounded-[8px] border bg-[#18181B] px-[11px] font-mono text-[11.5px] text-text-primary placeholder:text-text-muted focus:outline-none",
                        deliverAtValidation.valid
                          ? "border-accent-agent/50 focus:border-accent-agent"
                          : "border-state-error"
                      )}
                    />
                  )}
                </div>
              </div>

              {deliverAtMode === "scheduled" && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-accent-agent-border bg-accent-agent-bg px-3 py-2">
                  <span className="font-mono text-[11px] text-accent-agent">
                    {deliverAtValidation.valid
                      ? `SCHEDULED · ${deliverAtValidation.iso}`
                      : deliverAtValidation.error}
                  </span>
                  <StatusBadge status="SCHEDULED" size="sm" />
                </div>
              )}

              {/* Demo Retry Option matching .pen */}
              {isDemoMode && (
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={simulate500}
                  onClick={() => setSimulate500((prev) => !prev)}
                  className="flex items-center gap-2.5 rounded-[10px] border border-[#242429] bg-[#18181B] p-3 text-left transition-colors hover:border-[#3F3F46]"
                >
                  <span
                    className={cn(
                      "inline-flex size-[15px] shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                      simulate500
                        ? "border-accent-primary bg-accent-primary text-[#09090B]"
                        : "border-[#242429] bg-[#101012]"
                    )}
                  >
                    {simulate500 && <Check className="size-2.5 stroke-[3]" />}
                  </span>
                  <span className="font-sans text-[12.5px] text-text-secondary">
                    Simulate a 500 response to demo the retry schedule
                  </span>
                </button>
              )}
            </div>

            {/* Footer matching (d) Send Test Event Modal in .pen */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#242429] bg-[#18181B] px-[18px] py-3.5">
              <span className="font-sans text-[11.5px] text-text-muted">
                {matchedRulesCount}{" "}
                {matchedRulesCount === 1 ? "rule matches" : "rules match"} ·{" "}
                {Math.max(matchedRulesCount, isDemoMode ? 1 : 0)}{" "}
                {Math.max(matchedRulesCount, isDemoMode ? 1 : 0) === 1
                  ? "delivery"
                  : "deliveries"}{" "}
                will be created
              </span>

              <div className="ml-auto flex items-center gap-2.5">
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
                  disabled={isSending}
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-[8px] bg-accent-primary px-4 font-sans text-[12.5px] font-semibold text-[#09090B] transition-colors hover:bg-accent-primary-hover disabled:pointer-events-none disabled:opacity-60"
                >
                  {isSending ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      <span>Sending…</span>
                    </>
                  ) : (
                    <>
                      <Zap className="size-3.5" />
                      <span>Send Event</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
