"use client";

import * as React from "react";
import { Bot, Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@kestrelmq/ui/lib/utils";
import { KESTREL_API_URL } from "@kestrelmq/api-client";

const MCP_URL = `${KESTREL_API_URL}/mcp`;

const MCP_TOOLS = [
  ["send_event", "Validate and enqueue an event"],
  ["list_deliveries", "Paginated deliveries with filters"],
  ["inspect_delivery", "Delivery with attempts (secrets masked)"],
  ["replay_delivery", "Retry a FAILED delivery"],
  ["get_analytics_summary", "Workspace metrics (24h / 7d / 30d)"],
  ["toggle_inbound_source", "Pause or resume an inbound source"],
] as const;

const CLIENTS = {
  claude: {
    label: "Claude Code CLI",
    file: ".mcp.json",
    json: {
      mcpServers: {
        kestrelmq: {
          type: "http",
          url: MCP_URL,
          headers: { Authorization: "Bearer ${KESTRELMQ_API_KEY}" },
        },
      },
    },
  },
  cursor: {
    label: "Cursor IDE",
    file: ".cursor/mcp.json",
    json: {
      mcpServers: {
        kestrelmq: {
          url: MCP_URL,
          headers: { Authorization: "Bearer ${env:KESTRELMQ_API_KEY}" },
        },
      },
    },
  },
} as const;

type ClientId = keyof typeof CLIENTS;

export function McpSetupCard({ className }: { className?: string }) {
  const [client, setClient] = React.useState<ClientId>("claude");
  const [copied, setCopied] = React.useState<string | null>(null);
  const config = CLIENTS[client];
  const configText = JSON.stringify(config.json, null, 2);

  async function copy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied((c) => (c === id ? null : c)), 1500);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Could not copy to clipboard");
    }
  }

  const copyIcon = (id: string) =>
    copied === id ? (
      <Check className="size-3.5 text-state-success" />
    ) : (
      <Copy className="size-3.5" />
    );

  return (
    <section
      id="mcp"
      className={cn(
        "scroll-mt-20 flex flex-col gap-4 rounded-[12px] border border-[#242429] bg-[#101012] p-4",
        className
      )}
    >
      <div className="flex flex-col gap-0.5">
        <span className="font-mono text-[10px] tracking-[0.08em] text-text-muted uppercase">
          MCP &amp; AI AGENTS
        </span>
        <h2 className="flex items-center gap-2 font-sans text-[16px] font-semibold text-text-primary">
          <Bot className="size-4 text-accent-agent" />
          Connect an AI agent
        </h2>
        <p className="font-sans text-[12.5px] text-text-muted">
          Authenticate with a <code>kmq_live_</code> API key from above, exposed to your
          agent as <code>KESTRELMQ_API_KEY</code>.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-[7px] border border-[#242429] bg-[#18181B] px-3 py-1.5 font-mono text-[11.5px] text-text-primary">
          {MCP_URL}
        </code>
        <button
          type="button"
          aria-label="Copy MCP endpoint URL"
          onClick={() => void copy("url", MCP_URL)}
          className="inline-flex size-8 items-center justify-center rounded-[7px] border border-[#242429] bg-[#18181B] text-text-muted hover:text-text-primary"
        >
          {copyIcon("url")}
        </button>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="tablist" aria-label="MCP client" className="flex gap-1.5">
            {(Object.keys(CLIENTS) as ClientId[]).map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={client === id}
                onClick={() => setClient(id)}
                className={cn(
                  "rounded-[6px] border px-2.5 py-1 font-sans text-xs font-semibold transition-colors",
                  client === id
                    ? "border-accent-primary bg-state-warn-bg text-accent-primary"
                    : "border-[#242429] bg-[#18181B] text-text-secondary hover:text-text-primary"
                )}
              >
                {CLIENTS[id].label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void copy("config", configText)}
            className="inline-flex h-7 items-center gap-1.5 rounded-[6px] border border-[#242429] bg-[#18181B] px-2.5 font-sans text-xs font-semibold text-text-primary hover:border-accent-primary/50"
          >
            {copyIcon("config")}
            Copy {config.file}
          </button>
        </div>
        <pre className="overflow-x-auto rounded-[8px] border border-[#242429] bg-[#18181B] p-3 font-mono text-[11.5px] leading-[1.55] text-text-secondary">
          {configText}
        </pre>
      </div>

      <div className="flex flex-col gap-2">
        <span className="font-mono text-[10px] tracking-[0.06em] text-text-muted uppercase">
          6 available tools
        </span>
        <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {MCP_TOOLS.map(([name, desc]) => (
            <li
              key={name}
              className="flex flex-col gap-0.5 rounded-[8px] border border-[#242429] bg-[#18181B] px-3 py-2"
            >
              <code className="font-mono text-[11.5px] font-semibold text-accent-agent">
                {name}
              </code>
              <span className="font-sans text-xs text-text-muted">{desc}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
