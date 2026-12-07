import Link from "next/link";
import { FlowPlayback } from "./flow-playback";

const stages = [{
  title: "1. Persist & accept",
  body: "The API validates the workspace key and payload, then atomically commits the event and matched delivery rows in PostgreSQL before dispatching BullMQ work. No matching routes means no deliveries.",
  href: "/docs/getting-started/quickstart",
}, {
  title: "2. Route & shape",
  body: "Event patterns and JsonLogic filters select destinations. Per-integration concurrency caps protect receivers; a queue-depth cap returns 503 with Retry-After when ingestion must slow down.",
  href: "/docs/concepts/routing-rules",
}, {
  title: "3. Sign & dispatch",
  body: "Workers render payloads and sign webhook bytes. DNS-pinned target validation and disabled redirects protect outbound connections. Provider credentials and inbound-source secrets are sealed with AES-256-GCM.",
  href: "/security",
}, {
  title: "4. Inspect & recover",
  body: "Five default attempts use four waits: 10s, 1m, 5m and 30m, with jitter. Extended/replay budgets can reach the 2h tier. Terminal failures remain inspectable and replayable within retention.",
  href: "/docs/concepts/testing-webhooks",
}];

export function EventDeliveryFlow() {
  return (
    <section
      id="architecture"
      aria-labelledby="delivery-flow-title"
      className="scroll-mt-20 border-b border-border py-14 md:py-20">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-7 px-5 sm:px-8 lg:px-12">
        <div id="pipeline" className="scroll-mt-20">
          <p className="mb-3 font-mono text-xs uppercase tracking-wider text-accent-primary">Event delivery flow</p>
          <h2 id="delivery-flow-title" className="text-3xl font-semibold tracking-tight">Persist once. Route with precision. Recover with context.</h2>
          <p className="mt-3 max-w-2xl text-text-secondary">PostgreSQL holds the delivery state. BullMQ workers handle the network, retries, and failure trail.</p>
        </div>
        <FlowPlayback>
          <svg
            role="img"
            aria-labelledby="routing-title routing-description"
            viewBox="0 0 720 176"
            className="w-full">
            <title id="routing-title">An event travels from outbox through BullMQ to a signed HTTP receiver or Echo Sink</title>
            <desc id="routing-description">The API commits an event; workers route, sign and deliver it asynchronously. The button plays a local example.</desc>
            <g fill="none" stroke="#3F3F46" strokeWidth="2">
              <path d="M160 88H236" />
              <path d="M364 88H430V44H510" />
              <path d="M430 88V132H510" />
            </g>
            <g fill="#111114" stroke="#3F3F46">
              <rect x="32" y="60" width="128" height="56" rx="8" />
              <rect x="236" y="60" width="128" height="56" rx="8" />
              <rect x="510" y="16" width="178" height="56" rx="8" />
              <rect x="510" y="104" width="178" height="56" rx="8" />
            </g>
            <g fill="#FAFAFA" textAnchor="middle" fontSize="16" fontFamily="ui-monospace, monospace">
              <text x="96" y="94">Outbox</text>
              <text x="300" y="94">BullMQ</text>
              <text x="599" y="50">Signed HTTP</text>
              <text x="599" y="138">Echo Sink</text>
            </g>
            <circle aria-hidden="true" r="5" fill="#F59E0B" className="kmq-flow-packet" />
          </svg>
        </FlowPlayback>
        <div className="grid gap-3 md:grid-cols-2">
          {stages.map(stage => <details key={stage.title} className="rounded-lg border border-border bg-bg-card p-5">
            <summary
              className="cursor-pointer font-medium text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-accent-primary">{stage.title}</summary>
            <p className="mt-3 text-sm leading-relaxed text-text-secondary">{stage.body}</p>
            <Link
              className="mt-3 inline-block text-sm text-accent-primary underline underline-offset-4"
              href={stage.href}>Read the guide</Link>
          </details>)}
        </div>
      </div>
    </section>
  );
}
