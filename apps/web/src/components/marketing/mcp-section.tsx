"use client";
import * as React from "react";
import Link from "next/link";
import { Check, Copy } from "lucide-react";
import { SlidingTabs } from "@kestrelmq/ui/components/sliding-tabs";
import { toast } from "sonner";
import { cloudStatus } from "@kestrelmq/ui/config/site";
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

const MCP_TOOLS = [{
  name: "send_event",
  description: "Enqueue an outbound event; matching routing rules fan out into deliveries. Supports idempotencyKey.",
  mode: "write",
}, {
  name: "list_deliveries",
  description: "List recent deliveries, newest first, with keyset cursor pagination.",
  mode: "read",
}, {
  name: "inspect_delivery",
  description: "Fetch one delivery with its event, integration, rule and masked attempt timeline.",
  mode: "read",
}, {
  name: "replay_delivery",
  description: "Reset a FAILED delivery to PENDING and re-enqueue it with a fresh retry budget.",
  mode: "write",
}, {
  name: "get_analytics_summary",
  description: "Totals, per-status counts, success rate and avg / p95 attempt duration over a window.",
  mode: "read",
}, {
  name: "toggle_inbound_source",
  description: "Pause an inbound source to buffer webhooks without loss, or resume and drain at max_rate_per_sec.",
  mode: "write",
}] as const;

const MCP_RESOURCES = [{
  uri: "kestrelmq://schemas",
  description: "Event names with validation mode, payload variables and JSON Schema. Read before send_event.",
}, {
  uri: "kestrelmq://templates",
  description: "Notification templates with Handlebars variables and the routing rules that use them.",
}, {
  uri: "kestrelmq://routing-rules",
  description: "Topology: which events route to which integration. URL targets are reduced to their origin.",
}, {
  uri: "kestrelmq://integrations",
  description: "Topology: channels, providers and pause state. Credentials and URLs are never included.",
}] as const;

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
      aria-labelledby="mcp-title"
      className="scroll-mt-20 border-b border-border py-14 md:py-20">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-7 px-5 sm:px-8 lg:px-12">
        <div>
          <p className="mb-3 font-mono text-xs uppercase tracking-wider text-accent-primary">Native MCP</p>
          <h2 id="mcp-title" className="text-3xl font-semibold tracking-tight">Inspect a failure. Replay it from your editor.</h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-text-secondary">Connect a workspace key at /mcp. Tools validate inputs, resources redact credentials, and agent writes record triggeredBy: mcp.</p>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-border bg-bg-card">
            <div className="flex items-center justify-between gap-3 border-b border-border p-4">
              <span className="font-mono text-xs">.mcp.json</span>
              <button
                aria-label="Copy MCP configuration"
                type="button"
                onClick={handleCopy}
                className="rounded p-2 outline-none focus-visible:ring-2 focus-visible:ring-accent-primary">{copied ? <Check className="size-4" /> : <Copy className="size-4" />}</button>
            </div>
            <div className="p-3">
              <SlidingTabs
                id="mcp-target"
                label="MCP endpoint"
                value={target}
                onChange={setTarget}
                options={(Object.keys(MCP_URLS) as McpTarget[]).map(value => ({
                  value,
                  label: MCP_TARGET_LABELS[value],
                }))} />
            </div>
            <div
              id="mcp-target-panel"
              role="tabpanel"
              aria-labelledby={`mcp-target-${target}`}
              tabIndex={0}
              className="min-h-[290px] overflow-x-auto p-5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-primary">
              <pre className="font-mono text-xs leading-6 text-text-secondary"><code>{mcpConfig}</code></pre>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-bg-card p-6">
            <h3 className="font-medium">Example recovery session</h3>
            <p className="mb-4 mt-2 text-xs text-text-muted">Illustrative conversation · the receiver has been fixed</p>
            <ol className="space-y-5 text-sm text-text-secondary">
              <li><p className="text-text-primary">1. Inspect the failed delivery</p><code className="mt-2 block text-xs text-accent-primary">inspect_delivery({`{ deliveryId }`})</code><p className="mt-2">Review the masked attempts and final HTTP 500 before taking action.</p></li>
              <li><p className="text-text-primary">2. Replay after recovery</p><code className="mt-2 block text-xs text-accent-primary">replay_delivery({`{ deliveryId }`})</code><p className="mt-2">A new retry budget is queued. Attribution records the MCP caller; delivery success still depends on the receiver.</p></li>
            </ol>
            <Link
              href="/docs/mcp/mcp-server"
              className="mt-6 inline-block text-sm text-accent-primary underline">MCP setup and reference</Link>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <details className="rounded-lg border border-border bg-bg-card p-5">
            <summary
              className="cursor-pointer font-medium outline-none focus-visible:ring-2 focus-visible:ring-accent-primary">6 tools</summary>
            <dl className="mt-4 space-y-4">{MCP_TOOLS.map(tool => <div key={tool.name}>
                <dt className="font-mono text-xs text-accent-primary">{tool.name}· {tool.mode}</dt>
                <dd className="mt-1 text-sm text-text-secondary">{tool.description}</dd>
              </div>)}</dl>
          </details>
          <details className="rounded-lg border border-border bg-bg-card p-5">
            <summary
              className="cursor-pointer font-medium outline-none focus-visible:ring-2 focus-visible:ring-accent-primary">4 read-only resources</summary>
            <dl className="mt-4 space-y-4">{MCP_RESOURCES.map(resource => <div key={resource.uri}>
                <dt className="break-all font-mono text-xs text-accent-primary">{resource.uri}</dt>
                <dd className="mt-1 text-sm text-text-secondary">{resource.description}</dd>
              </div>)}</dl>
          </details>
        </div>
      </div>
    </section>
  );
}
