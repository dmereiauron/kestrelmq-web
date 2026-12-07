"use client";

import * as React from "react";
import {
  Bot,
  Braces,
  Check,
  Copy,
  Database,
  User,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";

import { cloudStatus } from "@kestrelmq/ui/config/site";
import { ChannelBadge, StatusBadge } from "@kestrelmq/ui/components/kestrel";

type McpTarget = "cloud" | "self-hosted";

const MCP_URLS: Record<McpTarget, string> = {
  cloud: "https://api.kestrelmq.dev/mcp",
  "self-hosted": "http://localhost:8080/mcp",
};

const MCP_TARGET_LABELS: Record<McpTarget, string> = {
  cloud: "Cloud",
  "self-hosted": "Self-hosted",
};

function buildMcpConfig(target: McpTarget): string {
  return `{
  "mcpServers": {
    "kestrelmq": {
      "type": "http",
      "url": "${MCP_URLS[target]}",
      "headers": {
        "Authorization": "Bearer \${KESTRELMQ_API_KEY}"
      }
    }
  }
}`;
}

const MCP_TOOLS = [
  {
    name: "send_event",
    description:
      "Enqueue an outbound event; matching routing rules fan out into deliveries. Supports idempotencyKey.",
    mode: "write",
  },
  {
    name: "list_deliveries",
    description:
      "List recent deliveries, newest first, with keyset cursor pagination.",
    mode: "read",
  },
  {
    name: "inspect_delivery",
    description:
      "Fetch one delivery with its event, integration, rule and masked attempt timeline.",
    mode: "read",
  },
  {
    name: "replay_delivery",
    description:
      "Reset a FAILED delivery to PENDING and re-enqueue it with a fresh retry budget.",
    mode: "write",
  },
  {
    name: "get_analytics_summary",
    description:
      "Totals, per-status counts, success rate and avg / p95 attempt duration over a window.",
    mode: "read",
  },
  {
    name: "toggle_inbound_source",
    description:
      "Pause an inbound source to buffer webhooks without loss, or resume and drain at max_rate_per_sec.",
    mode: "write",
  },
] as const;

const MCP_RESOURCES = [
  {
    uri: "kestrelmq://schemas",
    description:
      "Event names with validation mode, payload variables and JSON Schema. Read before send_event.",
  },
  {
    uri: "kestrelmq://templates",
    description:
      "Notification templates with Handlebars variables and the routing rules that use them.",
  },
  {
    uri: "kestrelmq://routing-rules",
    description:
      "Topology: which events route to which integration. URL targets are reduced to their origin.",
  },
  {
    uri: "kestrelmq://integrations",
    description:
      "Topology: channels, providers and pause state. Credentials and URLs are never included.",
  },
] as const;

export function McpSection() {
  const [copied, setCopied] = React.useState(false);
  const [target, setTarget] = React.useState<McpTarget>(cloudStatus === "live" ? "cloud" : "self-hosted");
  const mcpConfig = React.useMemo(() => buildMcpConfig(target), [target]);

  const handleCopy = React.useCallback(async () => {
    try {
      await navigator.clipboard.writeText(mcpConfig);
      setCopied(true);
      toast.success(".mcp.json copied to clipboard", {
        description: "Paste into Claude Code or Cursor MCP settings.",
      });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Failed to copy .mcp.json");
    }
  }, [mcpConfig]);

  return (
    <section
      id="mcp"
      className="scroll-mt-16 border-b border-border bg-bg-base py-14 md:py-20 lg:py-22"
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-5 sm:px-8 lg:gap-10 lg:px-12">
        {/* Section Heading */}
        <div className="flex max-w-[820px] flex-col gap-3.5">
          <span className="font-mono text-[11px] tracking-[0.08em] text-accent-primary uppercase sm:text-[11.5px]">
            NATIVE MCP SERVER
          </span>
          <h2 className="font-sans text-[25px] leading-[1.2] font-bold tracking-[-0.025em] text-text-primary sm:text-[32px] lg:text-[36px]">
            Inspect and replay failed deliveries from Claude Code or Cursor.
          </h2>
          <p className="font-sans text-[14px] leading-[1.65] text-text-secondary sm:text-[15.5px]">
            Point your editor at{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-[13px] text-text-primary">
              /mcp
            </code>{" "}
            with a workspace{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-[13px] text-text-primary">
              kmq_live_
            </code>{" "}
            key. The stateless Streamable HTTP endpoint runs behind the same API
            key guard and sliding-window rate limit as{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-[13px] text-text-primary">
              POST /v1/events
            </code>
            , and tags agent-initiated writes with{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-[13px] text-text-primary">
              triggeredBy: &quot;mcp&quot;
            </code>
            .
          </p>
        </div>

        {/* Two-Column Split: Left .mcp.json Config | Right Agent Session */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
          {/* Left: .mcp.json Config Card */}
          <div className="flex flex-col overflow-hidden rounded-[10px] border border-border bg-bg-card lg:col-span-5">
            <div className="flex items-center justify-between gap-2 border-b border-border bg-bg-elevated px-4 py-3">
              <div className="flex items-center gap-2">
                <Braces className="size-3.5 shrink-0 text-text-muted" />
                <span className="font-mono text-xs text-text-primary">
                  .mcp.json
                </span>
                <span className="hidden font-mono text-[11px] text-text-muted sm:inline">
                  · Claude Code · Cursor
                </span>
              </div>

              <button
                type="button"
                onClick={handleCopy}
                aria-label="Copy .mcp.json configuration"
                className="inline-flex h-7 items-center gap-1.5 rounded-[6px] border border-border bg-bg-card px-2.5 font-mono text-[11px] text-text-secondary transition-colors hover:bg-bg-hover hover:text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {copied ? (
                  <>
                    <Check className="size-3 text-dot-ok" />
                    <span className="text-dot-ok">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <div
              role="group"
              aria-label="MCP endpoint"
              className="flex items-center gap-1 border-b border-border px-4 py-2"
            >
              {(Object.keys(MCP_URLS) as McpTarget[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={target === key}
                  onClick={() => setTarget(key)}
                  className={
                    "rounded-[5px] border px-2 py-0.5 font-mono text-[10.5px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring " +
                    (target === key
                      ? "border-accent-primary/40 bg-state-warn-bg text-accent-primary"
                      : "border-border bg-bg-card text-text-muted hover:text-text-primary")
                  }
                >
                  {MCP_TARGET_LABELS[key]}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-x-auto p-4 sm:p-5">
              <pre className="font-mono text-[11.5px] leading-[1.7] text-text-secondary sm:text-[12px]">
                <code>{mcpConfig}</code>
              </pre>
              <p className="pt-3 font-sans text-[11.5px] leading-[1.5] text-text-muted">
                {target === "cloud"
                  ? "KestrelMQ Cloud endpoint. Create a workspace API key in the dashboard."
                  : "Self-hosted gateway on port 8080 (selfhost-up.sh) or 3000 in local dev. Swap the host for your domain in production."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-border bg-bg-elevated px-4 py-3">
              <span className="font-mono text-[10.5px] text-text-muted">
                6 tools · 4 resources · triggeredBy: mcp audit · Streamable HTTP
              </span>
            </div>
          </div>

          {/* Right: AI Agent Session Preview */}
          <div className="flex flex-col overflow-hidden rounded-[10px] border border-border bg-bg-card lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-bg-elevated px-4 py-3">
              <div className="flex items-center gap-2">
                <Bot className="size-4 shrink-0 text-accent-agent" />
                <span className="font-sans text-[13px] font-semibold text-text-primary">
                  Agent session
                </span>
              </div>
              <ChannelBadge channel="MCP" size="sm" />
            </div>

            <div className="flex flex-col gap-3 p-4 sm:p-5">
              {/* Operator Prompt */}
              <div className="flex items-start gap-2.5 rounded-[8px] border border-border bg-bg-elevated px-3.5 py-3">
                <User className="mt-0.5 size-3.5 shrink-0 text-text-muted" />
                <p className="font-sans text-[13px] leading-[1.55] text-text-primary">
                  “Check the{" "}
                  <span className="font-mono text-xs text-accent-primary">
                    order.paid
                  </span>{" "}
                  schema, send a test event, and inspect the webhook delivery
                  attempt.”
                </p>
              </div>

              {/* 1. Resource Read: kestrelmq://schemas */}
              <div className="flex flex-col gap-2 rounded-[8px] border border-border bg-bg-base p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Database className="size-3.5 shrink-0 text-accent-agent" />
                    <span className="font-mono text-xs font-medium text-accent-agent">
                      kestrelmq://schemas
                    </span>
                  </div>
                  <span className="rounded-[5px] border border-border bg-bg-elevated px-2 py-0.5 font-mono text-[10px] text-text-secondary">
                    MCP resource
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 rounded-[6px] border border-border bg-bg-elevated px-3 py-2 font-mono text-[11px] text-text-secondary">
                  <span
                    aria-hidden="true"
                    className="size-1.5 shrink-0 rounded-full bg-dot-ok"
                  />
                  <span>
                    Matched contract{" "}
                    <strong className="font-normal text-text-primary">
                      order.paid
                    </strong>{" "}
                    · variables: [amount, orderId]
                  </span>
                  <StatusBadge
                    status="STRICT"
                    showDot={false}
                    size="sm"
                    className="ml-auto"
                  />
                </div>
              </div>

              {/* 2. Tool Call: send_event */}
              <div className="flex flex-col gap-2 rounded-[8px] border border-border bg-bg-base p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Wrench className="size-3.5 shrink-0 text-text-muted" />
                    <span className="font-mono text-xs font-medium text-text-primary">
                      send_event
                    </span>
                  </div>
                  <span className="rounded-[5px] border border-border bg-bg-elevated px-2 py-0.5 font-mono text-[10px] text-text-secondary">
                    workspace-scoped
                  </span>
                </div>
                <p className="overflow-x-auto font-mono text-[11px] text-text-muted">
                  {`{ "event": "order.paid", "payload": { "orderId": "ord_9001", "amount": 149.99 } }`}
                </p>
                <div className="flex flex-wrap items-center gap-2 rounded-[6px] border border-border bg-bg-elevated px-3 py-2 font-mono text-[11px] text-text-secondary">
                  <span
                    aria-hidden="true"
                    className="size-1.5 shrink-0 rounded-full bg-dot-ok"
                  />
                  <span>
                    202 Accepted · eventId{" "}
                    <span className="text-text-primary">01937a84-6c21...</span>{" "}
                    · enqueued 9bafef5c-41d2...
                  </span>
                </div>
              </div>

              {/* 3. Tool Call: inspect_delivery */}
              <div className="flex flex-col gap-2 rounded-[8px] border border-border bg-bg-base p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Wrench className="size-3.5 shrink-0 text-text-muted" />
                    <span className="font-mono text-xs font-medium text-text-primary">
                      inspect_delivery
                    </span>
                  </div>
                  <span className="rounded-[5px] border border-border bg-bg-elevated px-2 py-0.5 font-mono text-[10px] text-text-secondary">
                    workspace-scoped
                  </span>
                </div>
                <p className="overflow-x-auto font-mono text-[11px] text-text-muted">
                  {`{ "deliveryId": "9bafef5c-41d2-4e89-9a0b-3c14d78e02f1" }`}
                </p>
                <div className="flex flex-wrap items-center gap-2 rounded-[6px] border border-border bg-bg-elevated px-3 py-2 font-mono text-[11px] text-text-secondary">
                  <span
                    aria-hidden="true"
                    className="size-1.5 shrink-0 rounded-full bg-dot-ok"
                  />
                  <span>
                    Attempt #1 · 200 OK in 23.4ms · sensitive headers{" "}
                    <span className="text-state-error">[REDACTED]</span>
                  </span>
                  <StatusBadge
                    status="DELIVERED"
                    showDot={false}
                    size="sm"
                    className="ml-auto"
                  />
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Tool & Resource Catalog */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-3">
            {MCP_TOOLS.map((tool) => (
              <div
                key={tool.name}
                className="flex flex-col gap-2 rounded-[10px] border border-border bg-bg-card p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-mono text-xs font-medium text-text-primary">
                    <Wrench className="size-3.5 shrink-0 text-text-muted" />
                    {tool.name}
                  </span>
                  <span className="rounded-[5px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
                    {tool.mode}
                  </span>
                </div>
                <p className="font-sans text-[12.5px] leading-[1.55] text-text-secondary">
                  {tool.description}
                </p>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-3 lg:col-span-4">
            {MCP_RESOURCES.map((res) => (
              <div
                key={res.uri}
                className="flex flex-col gap-2 rounded-[10px] border border-accent-agent-border bg-accent-agent-bg p-4"
              >
                <span className="flex items-center gap-2 font-mono text-xs font-medium text-accent-agent">
                  <Database className="size-3.5 shrink-0" />
                  {res.uri}
                </span>
                <p className="font-sans text-[12.5px] leading-[1.55] text-text-secondary">
                  {res.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
