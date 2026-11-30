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

import { ChannelBadge, StatusBadge } from "@kestrelmq/ui/components/kestrel";

const MCP_CONFIG_JSON = `{
  "mcpServers": {
    "kestrelmq": {
      "type": "http",
      "url": "http://localhost:3000/mcp",
      "headers": {
        "Authorization": "Bearer \${KESTRELMQ_API_KEY}"
      }
    }
  }
}`;

export function McpSection() {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = React.useCallback(async () => {
    try {
      await navigator.clipboard.writeText(MCP_CONFIG_JSON);
      setCopied(true);
      toast.success(".mcp.json copied to clipboard", {
        description: "Paste into Claude Code or Cursor MCP settings.",
      });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Failed to copy .mcp.json");
    }
  }, []);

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
            Your delivery pipeline, operable by AI agents.
          </h2>
          <p className="font-sans text-[14px] leading-[1.65] text-text-secondary sm:text-[15.5px]">
            A stateless Streamable HTTP server at{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-[13px] text-text-primary">
              /mcp
            </code>{" "}
            exposes workspace-isolated tools and schema discovery resources to
            Claude Code and Cursor — behind the same API key guard and rate
            limit as REST.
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

            <div className="flex-1 overflow-x-auto p-4 sm:p-5">
              <pre className="font-mono text-[11.5px] leading-[1.7] text-text-secondary sm:text-[12px]">
                <code>
                  <span className="text-text-muted">{"{"}</span>
                  {"\n  "}
                  <span className="text-accent-agent">
                    &quot;mcpServers&quot;
                  </span>
                  <span className="text-text-muted">: {"{"}</span>
                  {"\n    "}
                  <span className="text-text-primary">
                    &quot;kestrelmq&quot;
                  </span>
                  <span className="text-text-muted">: {"{"}</span>
                  {"\n      "}
                  <span className="text-accent-agent">&quot;type&quot;</span>
                  <span className="text-text-muted">: </span>
                  <span className="text-state-success">&quot;http&quot;</span>
                  <span className="text-text-muted">,</span>
                  {"\n      "}
                  <span className="text-accent-agent">&quot;url&quot;</span>
                  <span className="text-text-muted">: </span>
                  <span className="text-state-success">
                    &quot;http://localhost:3000/mcp&quot;
                  </span>
                  <span className="text-text-muted">,</span>
                  {"\n      "}
                  <span className="text-accent-agent">
                    &quot;headers&quot;
                  </span>
                  <span className="text-text-muted">: {"{"}</span>
                  {"\n        "}
                  <span className="text-accent-agent">
                    &quot;Authorization&quot;
                  </span>
                  <span className="text-text-muted">: </span>
                  <span className="text-accent-primary">
                    &quot;Bearer ${"{KESTRELMQ_API_KEY}"}&quot;
                  </span>
                  {"\n      "}
                  <span className="text-text-muted">{"}"}</span>
                  {"\n    "}
                  <span className="text-text-muted">{"}"}</span>
                  {"\n  "}
                  <span className="text-text-muted">{"}"}</span>
                  {"\n"}
                  <span className="text-text-muted">{"}"}</span>
                </code>
              </pre>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-border bg-bg-elevated px-4 py-3">
              <span className="font-mono text-[10.5px] text-text-muted">
                Tools &amp; resources:
              </span>
              <span className="rounded-[5px] border border-border bg-bg-card px-2 py-0.5 font-mono text-[10.5px] text-text-secondary">
                send_event
              </span>
              <span className="rounded-[5px] border border-border bg-bg-card px-2 py-0.5 font-mono text-[10.5px] text-text-secondary">
                inspect_delivery
              </span>
              <span className="rounded-[5px] border border-accent-agent-border bg-accent-agent-bg px-2 py-0.5 font-mono text-[10.5px] text-accent-agent">
                kestrelmq://schemas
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
      </div>
    </section>
  );
}
