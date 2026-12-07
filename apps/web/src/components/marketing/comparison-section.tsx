import { Check, Minus } from "lucide-react";

import { cn } from "@kestrelmq/ui/lib/utils";

type Cell = { text: string; good?: boolean };

const COLUMNS = [
  { key: "diy", label: "DIY Workers" },
  { key: "saas", label: "Managed Gateways" },
  { key: "kmq", label: "Self-Hosted KestrelMQ" },
] as const;

const ROWS: { feature: string; diy: Cell; saas: Cell; kmq: Cell }[] = [
  {
    feature: "License & hosting",
    diy: { text: "Your code, your servers, your maintenance" },
    saas: { text: "Vendor-operated; license and self-hosting options vary" },
    kmq: { text: "MIT engine · operated by you", good: true },
  },
  {
    feature: "Outbound webhooks",
    diy: { text: "Build signing, retries and DLQ yourself" },
    saas: { text: "Included", good: true },
    kmq: {
      text: "HMAC-SHA256 signing, Echo Sandbox, Node/Python/Go verifier, DLQ replay",
      good: true,
    },
  },
  {
    feature: "Inbound gateway",
    diy: { text: "Build per-provider signature checks" },
    saas: { text: "Varies by vendor" },
    kmq: {
      text: "Stripe, Shopify, GitHub or custom HMAC with pause & buffer",
      good: true,
    },
  },
  {
    feature: "Email & chat in the same pipeline",
    diy: { text: "Write and operate each adapter" },
    saas: { text: "Supported channels vary by product" },
    kmq: {
      text: "Webhook, Mailgun email and Telegram share one retry budget",
      good: true,
    },
  },
  {
    feature: "Native MCP for AI agents",
    diy: { text: "None" },
    saas: { text: "Check provider tooling and permissions" },
    kmq: {
      text: "6 tools, 4 secret-redacted topology & contract resources, triggeredBy audit at /mcp",
      good: true,
    },
  },
  {
    feature: "Leaving later",
    diy: { text: "You already own it" },
    saas: { text: "Re-implement against another API" },
    kmq: {
      text: "Compatible emission API; configuration and history need migration",
      good: true,
    },
  },
];

function ComparisonCell({ cell, highlight }: { cell: Cell; highlight?: boolean }) {
  return (
    <div className="flex items-start gap-2">
      {cell.good ? (
        <Check
          aria-hidden="true"
          className={cn(
            "mt-0.5 size-3.5 shrink-0",
            highlight ? "text-accent-primary" : "text-dot-ok"
          )}
        />
      ) : (
        <Minus
          aria-hidden="true"
          className="mt-0.5 size-3.5 shrink-0 text-text-muted"
        />
      )}
      <span
        className={cn(
          "font-sans text-[13px] leading-[1.5]",
          highlight ? "text-text-primary" : "text-text-secondary"
        )}
      >
        {cell.text}
      </span>
    </div>
  );
}

export function ComparisonSection() {
  return (
    <section
      id="compare"
      className="scroll-mt-16 border-b border-border bg-bg-base py-14 md:py-20 lg:py-22"
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-5 sm:px-8 lg:gap-10 lg:px-12">
        <div className="flex max-w-[740px] flex-col gap-3.5">
          <span className="font-mono text-[11px] tracking-[0.08em] text-accent-primary uppercase sm:text-[11.5px]">
            WHY KESTRELMQ
          </span>
          <h2 className="font-sans text-[25px] leading-[1.2] font-bold tracking-[-0.025em] text-text-primary sm:text-[32px] lg:text-[36px]">
            Choose how much infrastructure you want to operate.
          </h2>
          <p className="font-sans text-[14px] leading-[1.65] text-text-secondary sm:text-[15.5px]">
            DIY workers give you full control and the work of building delivery
            safeguards. Managed gateways handle operations with product-specific
            pricing and capabilities. Self-hosted KestrelMQ includes the outbox,
            signing, retries and inspection; you operate the stack.
          </p>
        </div>

        <div className="overflow-x-auto rounded-[10px] border border-border bg-bg-card">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-bg-elevated">
                <th
                  scope="col"
                  className="w-[18%] px-5 py-3.5 font-mono text-[11px] font-medium tracking-[0.06em] text-text-muted uppercase"
                >
                  Capability
                </th>
                {COLUMNS.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className={cn(
                      "px-5 py-3.5 font-sans text-[13.5px] font-semibold",
                      col.key === "kmq"
                        ? "bg-state-warn-bg text-accent-primary"
                        : "text-text-primary"
                    )}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {ROWS.map((row) => (
                <tr key={row.feature}>
                  <th
                    scope="row"
                    className="px-5 py-4 align-top font-sans text-[13px] font-semibold text-text-primary"
                  >
                    {row.feature}
                  </th>
                  <td className="px-5 py-4 align-top">
                    <ComparisonCell cell={row.diy} />
                  </td>
                  <td className="px-5 py-4 align-top">
                    <ComparisonCell cell={row.saas} />
                  </td>
                  <td className="bg-state-warn-bg/40 px-5 py-4 align-top">
                    <ComparisonCell cell={row.kmq} highlight />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
