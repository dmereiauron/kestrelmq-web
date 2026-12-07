"use client";

import * as React from "react";
import { Check, ChevronDown, Copy, FlaskConical, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@kestrelmq/ui/lib/utils";
import {
  getSandboxSinkUrl,
  type IntegrationItem,
  type SandboxRequestItem,
  type SandboxSimulateMode,
} from "@kestrelmq/api-client";
import { useKestrelScope } from "@/lib/queries/use-kestrel-scope";
import {
  useCreateIntegration,
  useIntegrationsQuery,
  usePingSandbox,
  useSandboxConfigQuery,
  useSandboxRequestsQuery,
  useUpdateSandboxConfig,
} from "@/lib/queries/workspace-data";

export const ECHO_SANDBOX_NAME = "Echo Sandbox";

export const SANDBOX_RESPONSE_MODES: { value: SandboxSimulateMode; label: string }[] = [
  { value: "200", label: "200 OK" },
  { value: "500", label: "500 Error" },
  { value: "429", label: "429 Rate Limit" },
  { value: "timeout", label: "Timeout" },
];

export function isEchoSandboxIntegration(
  item: IntegrationItem,
  sinkUrl: string | null
): boolean {
  return (
    item.name === ECHO_SANDBOX_NAME ||
    Boolean(sinkUrl && item.targetHint?.startsWith(sinkUrl))
  );
}

/** One-click creation of the workspace's Echo Sandbox webhook integration. */
export function useCreateEchoSandbox() {
  const { workspaceId } = useKestrelScope();
  const create = useCreateIntegration();
  const createSandbox = React.useCallback(
    (onDone?: () => void) => {
      if (!workspaceId) return;
      create.mutate(
        {
          name: ECHO_SANDBOX_NAME,
          channel: "WEBHOOK",
          provider: "CUSTOM_WEBHOOK",
          credentials: { url: getSandboxSinkUrl(workspaceId) },
        },
        {
          onSuccess: () => {
            toast.success("Echo Sandbox ready", {
              description: "Routing rules can now deliver to it.",
            });
            onDone?.();
          },
        }
      );
    },
    [create, workspaceId]
  );
  return { createSandbox, isCreating: create.isPending };
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          toast.error("Could not copy to clipboard");
        }
      }}
      className="inline-flex size-7 shrink-0 items-center justify-center rounded-[6px] border border-[#242429] bg-[#18181B] text-text-muted transition-colors hover:text-text-primary"
    >
      {copied ? (
        <Check className="size-3.5 text-state-success" />
      ) : (
        <Copy className="size-3.5" />
      )}
    </button>
  );
}

function RequestRow({ req }: { req: SandboxRequestItem }) {
  const [open, setOpen] = React.useState(false);
  const bad = (req.responseStatus ?? 200) >= 400 || req.responseStatus === 0;
  return (
    <li className="rounded-[8px] border border-[#242429] bg-[#18181B]">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 px-3 py-2 text-left"
      >
        <span className="font-mono text-[11px] font-semibold text-text-primary">
          {req.method}
        </span>
        <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-text-muted">
          {new Date(req.receivedAt).toLocaleTimeString()}
        </span>
        <span className="font-mono text-[10px] text-text-secondary">{req.mode ?? "unknown mode"} · signature {req.signatureValid === true ? "valid" : req.signatureValid === false ? "invalid" : "not supplied"}</span>
        {req.responseStatus !== undefined && (
          <span
            className={cn(
              "font-mono text-[11px]",
              bad ? "text-state-error" : "text-state-success"
            )}
          >
            {req.responseStatus === 0 ? "timeout" : req.responseStatus}
          </span>
        )}
        <ChevronDown
          className={cn("size-3.5 text-text-muted transition-transform", open && "rotate-180")}
        />
      </button>
      {open && (
        <div className="flex flex-col gap-2 border-t border-[#242429] p-3">
          {req.bodyTruncated && <p className="text-xs text-accent-primary">Body truncated by the sandbox receiver.</p>}
          <span className="font-mono text-[10px] tracking-[0.06em] text-text-muted uppercase">
            Headers
          </span>
          <pre className="max-h-40 overflow-auto rounded-[6px] bg-[#101012] p-2.5 font-mono text-[11px] text-text-secondary">
            {JSON.stringify(req.headers, null, 2)}
          </pre>
          <span className="font-mono text-[10px] tracking-[0.06em] text-text-muted uppercase">
            Payload
          </span>
          <pre className="max-h-56 overflow-auto rounded-[6px] bg-[#101012] p-2.5 font-mono text-[11px] text-text-secondary">
            {typeof req.body === "string" ? req.body : JSON.stringify(req.body, null, 2)}
          </pre>
        </div>
      )}
    </li>
  );
}

/** Quickstart action: pick the sink's response mode, then create the Echo Sandbox integration. */
export function EchoSandboxQuickAction() {
  const [mode, setMode] = React.useState<SandboxSimulateMode>("200");
  const updateConfig = useUpdateSandboxConfig();
  const { createSandbox, isCreating } = useCreateEchoSandbox();
  const busy = isCreating || updateConfig.isPending;

  return (
    <div className="flex items-center gap-2">
      <select
        aria-label="Sandbox response mode"
        value={mode}
        onChange={(e) => setMode(e.target.value as SandboxSimulateMode)}
        className="h-8 rounded-[7px] border border-[#242429] bg-[#18181B] px-2 font-mono text-[11px] text-text-primary"
      >
        {SANDBOX_RESPONSE_MODES.map((m) => (
          <option key={m.value} value={m.value}>
            {m.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        disabled={busy}
        onClick={() => updateConfig.mutate(mode, { onSuccess: () => createSandbox() })}
        className="inline-flex h-8 items-center gap-1.5 rounded-[7px] border border-accent-primary/50 bg-state-warn-bg px-3 font-sans text-xs font-semibold text-accent-primary transition-colors hover:bg-[#1F1F23] disabled:opacity-60"
      >
        {busy && <Loader2 className="size-3.5 animate-spin" />}
        Test with Echo Sandbox
      </button>
    </div>
  );
}

export function EchoSandboxPanel({ className }: { className?: string }) {
  const { workspaceId } = useKestrelScope();
  // Local pick shown instantly; cleared on failure so the server value wins.
  const [localMode, setLocalMode] = React.useState<SandboxSimulateMode | null>(
    null
  );
  const configQuery = useSandboxConfigQuery();
  const updateConfig = useUpdateSandboxConfig();
  const mode: SandboxSimulateMode = localMode ?? configQuery.data ?? "200";

  function handleModeChange(next: SandboxSimulateMode) {
    setLocalMode(next);
    updateConfig.mutate(next, {
      onSuccess: () => setLocalMode(null),
      onError: () => setLocalMode(null),
    });
  }
  const integrations = useIntegrationsQuery().data;
  const requestsQuery = useSandboxRequestsQuery();
  const ping = usePingSandbox();
  const { createSandbox, isCreating } = useCreateEchoSandbox();

  const sinkUrl = workspaceId ? getSandboxSinkUrl(workspaceId) : null;
  const displayUrl = sinkUrl;
  const hasSandbox = (integrations ?? []).some((i) =>
    isEchoSandboxIntegration(i, sinkUrl)
  );
  const requests = requestsQuery.data ?? [];

  function handlePing() {
    ping.mutate(mode, {
      onSuccess: (res) => {
        toast.info(
          res.timedOut ? "Sandbox timed out" : `Sandbox responded ${res.status}`,
          { description: `${res.durationMs} ms · simulate=${mode}` }
        );
      },
    });
  }

  return (
    <section
      id="echo-sandbox"
      className={cn(
        "flex flex-col gap-4 rounded-[12px] border border-[#242429] bg-[#101012] p-4",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FlaskConical className="size-4 text-accent-primary" />
          <h2 className="font-sans text-[14px] font-semibold text-text-primary">
            Echo Sandbox
          </h2>
        </div>
        {!hasSandbox && (
          <button
            type="button"
            disabled={isCreating || !workspaceId}
            onClick={() => createSandbox()}
            className="inline-flex h-8 items-center gap-1.5 rounded-[7px] bg-accent-primary px-3 font-sans text-xs font-semibold text-[#09090B] transition-colors hover:bg-accent-primary-hover disabled:opacity-60"
          >
            {isCreating && <Loader2 className="size-3.5 animate-spin" />}
            Create Sandbox Endpoint
          </button>
        )}
      </div>
      <p className="font-sans text-[12.5px] text-text-muted">
        A built-in endpoint that records every request it receives. Route events to it
        without standing up a receiver.
      </p>

      {displayUrl && (
        <div className="flex items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded-[7px] border border-[#242429] bg-[#18181B] px-3 py-1.5 font-mono text-[11.5px] text-text-primary">
            {displayUrl}
          </code>
          <CopyButton value={displayUrl} label="Copy sandbox URL" />
        </div>
      )}

      <div className="flex flex-col gap-2">
        <span className="font-mono text-[10px] tracking-[0.06em] text-text-muted uppercase">
          Simulated response
        </span>
        <div role="radiogroup" aria-label="Simulated response" className="flex flex-wrap gap-1.5">
          {SANDBOX_RESPONSE_MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              role="radio"
              aria-checked={mode === m.value}
              onClick={() => handleModeChange(m.value)}
              className={cn(
                "rounded-[6px] border px-2.5 py-1 font-mono text-[11px] transition-colors",
                mode === m.value
                  ? "border-accent-primary bg-state-warn-bg text-accent-primary"
                  : "border-[#242429] bg-[#18181B] text-text-secondary hover:text-text-primary"
              )}
            >
              {m.label}
            </button>
          ))}
          <button
            type="button"
            disabled={ping.isPending || !workspaceId}
            onClick={handlePing}
            className="ml-auto inline-flex h-7 items-center gap-1.5 rounded-[6px] border border-[#242429] bg-[#18181B] px-2.5 font-sans text-xs font-semibold text-text-primary transition-colors hover:border-accent-primary/50 disabled:opacity-60"
          >
            {ping.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Send className="size-3.5 text-accent-primary" />
            )}
            Send test request
          </button>
        </div>
        <span className="font-mono text-[10px] text-text-muted">
          Saved to the workspace: applies to every request the sandbox receives,
          including routing-rule deliveries.
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] tracking-[0.06em] text-text-muted uppercase">
            Live log · last 20 requests
          </span>
          {requestsQuery.isFetching && (
            <Loader2 className="size-3 animate-spin text-text-muted" />
          )}
        </div>
        {requests.length === 0 ? (
          <p className="rounded-[8px] border border-dashed border-[#242429] px-3 py-5 text-center font-sans text-xs text-text-muted">
            No requests yet. Send a test request or route an event here.
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {requests.map((r) => (
              <RequestRow key={r.id} req={r} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
