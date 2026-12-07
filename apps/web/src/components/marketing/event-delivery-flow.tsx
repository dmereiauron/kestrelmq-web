import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { FlowPlayback } from "./flow-playback";

const stages = [
  {
    title: "Persist & accept",
    body: "Validate the event and commit it with matched delivery rows in one PostgreSQL transaction.",
    href: "/docs/getting-started/quickstart",
  },
  {
    title: "Route & shape",
    body: "Match event patterns and filters, then control concurrent work per integration.",
    href: "/docs/concepts/routing-rules",
  },
  {
    title: "Sign & dispatch",
    body: "Workers render and sign payloads, then deliver through DNS-pinned HTTP connections.",
    href: "/security",
  },
  {
    title: "Inspect & recover",
    body: "Review each attempt, retry transient errors, and replay failures after the receiver recovers.",
    href: "/docs/concepts/testing-webhooks",
  },
];

export function EventDeliveryFlow() {
  return (
    <section
      id="architecture"
      aria-labelledby="delivery-flow-title"
      className="scroll-mt-20 border-b border-border py-14 md:py-20"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <header id="pipeline" className="mb-9 max-w-2xl scroll-mt-20 md:mb-11">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.12em] text-accent-primary">
            Architecture
          </p>
          <h2 id="delivery-flow-title" className="text-3xl font-semibold tracking-tight sm:text-[34px] sm:leading-tight">
            Inside the delivery engine.
          </h2>
          <p className="mt-3 text-sm leading-6 text-text-secondary sm:text-[15px]">
            Durable acceptance, controlled dispatch, and a useful record when a receiver fails.
          </p>
        </header>

        <div className="grid items-center gap-9 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
          <ol className="grid gap-7 sm:grid-cols-2 lg:grid-cols-1 lg:gap-6">
            {stages.map((stage, index) => (
              <li key={stage.title} className="flex items-start gap-4">
                <span aria-hidden="true" className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-bg-elevated font-mono text-[11px] text-text-muted">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="text-sm font-medium text-text-primary">
                    <Link href={stage.href} className="group inline-flex items-center gap-2 rounded outline-none hover:text-accent-primary focus-visible:ring-2 focus-visible:ring-accent-primary">
                      {stage.title}
                      <ArrowUpRight aria-hidden="true" className="size-3 text-text-muted transition-colors group-hover:text-accent-primary" />
                    </Link>
                  </h3>
                  <p className="mt-1.5 max-w-[390px] text-[13px] leading-[1.7] text-text-secondary">
                    {stage.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <FlowPlayback>
            <svg
              role="img"
              aria-labelledby="routing-title routing-description"
              viewBox="0 0 560 224"
              className="mx-auto hidden h-auto w-full max-w-[560px] sm:block"
            >
              <title id="routing-title">Outbox through BullMQ to signed HTTP or the Echo Sink</title>
              <desc id="routing-description">PostgreSQL persists the event. BullMQ workers dispatch it asynchronously to a receiver.</desc>
              <defs>
                <pattern id="routing-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <circle cx="1" cy="1" r="0.7" fill="#27272A" />
                </pattern>
              </defs>
              <rect width="560" height="224" fill="url(#routing-grid)" />
              <g fill="none" stroke="#3F3F46" strokeWidth="1.5">
                <path d="M136 112H206" />
                <path d="M324 112H355V65H402" />
                <path d="M355 112V163H402" />
              </g>
              <g fill="#111114" stroke="#3F3F46">
                <rect x="18" y="88" width="118" height="48" rx="7" />
                <rect x="206" y="88" width="118" height="48" rx="7" />
                <rect x="402" y="41" width="140" height="48" rx="7" />
                <rect x="402" y="139" width="140" height="48" rx="7" stroke="#78531A" />
              </g>
              <g textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="13">
                <text x="77" y="117" fill="#FAFAFA">Outbox</text>
                <text x="265" y="117" fill="#FAFAFA">BullMQ</text>
                <text x="472" y="70" fill="#A1A1AA">Signed HTTP</text>
                <text x="472" y="168" fill="#F59E0B">Echo Sink</text>
              </g>
              <g fill="#71717A" textAnchor="middle" fontSize="10" fontFamily="ui-monospace, monospace">
                <text x="77" y="158">POSTGRESQL</text>
                <text x="265" y="158">WORKERS</text>
              </g>
              <circle aria-hidden="true" r="3.5" fill="#F59E0B" className="kmq-flow-packet" />
            </svg>
            <ol aria-label="Delivery path" className="space-y-3 py-6 sm:hidden">
              {[
                ["Outbox", "Committed to PostgreSQL"],
                ["BullMQ", "Queued for a worker"],
                ["Receiver", "Signed HTTP or Echo Sink"],
              ].map(([title, caption]) => (
                <li key={title} className="flex items-center justify-between gap-4 border-l-2 border-accent-primary/40 py-2 pl-4">
                  <span className="font-mono text-xs text-text-primary">{title}</span>
                  <span className="text-right text-xs text-text-muted">{caption}</span>
                </li>
              ))}
            </ol>
          </FlowPlayback>
        </div>
      </div>
    </section>
  );
}
