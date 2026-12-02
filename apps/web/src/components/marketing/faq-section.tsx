import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";

const FAQ_ITEMS: { q: string; a: ReactNode }[] = [
  {
    q: "Do failed retries count against my monthly quota?",
    a: (
      <>
        No. Only successfully completed deliveries count toward your monthly
        allowance (10,000 on Free, 500,000 on Pro). Retries, 429/5xx responses
        and deliveries that end in the dead-letter queue are never billed.
      </>
    ),
  },
  {
    q: "What does at-least-once delivery mean, and how does Idempotency-Key fit in?",
    a: (
      <>
        Every accepted event (<code>202 Accepted</code>) is delivered at least
        once, so a timeout or 5xx after the payload was sent can cause a retry
        and a duplicate. Send an <code>Idempotency-Key</code> on ingest to make
        your own retries safe: a repeated key within 24 hours returns the
        original event instead of creating a new one. On the receiving side,
        verify <code>X-KestrelMQ-Signature</code> and de-duplicate on{" "}
        <code>X-KestrelMQ-Delivery-Id</code>.
      </>
    ),
  },
  {
    q: "Can I move from Cloud to Self-Hosted later (or the other way)?",
    a: (
      <>
        Yes. Cloud and Self-Hosted run the same REST endpoints, JSON Schema
        contracts, Handlebars templates and signature format, so switching is a
        base URL and API key change. Self-hosting is MIT licensed with no quotas
        or license fees: <code>./scripts/selfhost-up.sh</code> starts the full
        stack in about five minutes (
        <Link href="/docs/getting-started/docker-quickstart">
          self-hosting guide
        </Link>
        ).
      </>
    ),
  },
  {
    q: "Which languages have official SDKs?",
    a: (
      <>
        TypeScript and Python. Install <code>npm install @kestrelmq/sdk</code>{" "}
        or <code>pip install kestrelmq</code> (Python 3.10+, sync and async
        clients). Both send events and verify webhook signatures, including
        during secret rotation. Any other language can call the REST API
        directly; see the{" "}
        <Link href="/docs/getting-started/quickstart">quickstart</Link>.
      </>
    ),
  },
  {
    q: "How do billing, cancellation and refunds work?",
    a: (
      <>
        Pro is $39 / month, or $29 / month billed yearly. Payments are handled
        by our merchant of record, Polar. Cancel any time and keep Pro until the
        end of the paid period. New Pro subscriptions can be refunded in full
        within 14 days; details are in the{" "}
        <Link href="/terms#refunds">refund policy</Link>. Questions? Email{" "}
        <a href="mailto:support@kestrelmq.dev">support@kestrelmq.dev</a>.
      </>
    ),
  },
  {
    q: "What happens if I go over my plan?",
    a: (
      <>
        Free workspaces are capped at 10,000 deliveries / month. Pro includes
        500,000 and adds $8 per extra 100k. Separately, requests above your
        rate limit (60 or 3,000 per minute) receive <code>429</code> with a{" "}
        <code>Retry-After</code> header.
      </>
    ),
  },
];

export function FaqSection() {
  return (
    <section
      id="faq"
      className="scroll-mt-16 border-t border-border bg-bg-card py-14 md:py-20 lg:py-22"
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-5 sm:px-8 lg:gap-10 lg:px-12">
        <div className="flex max-w-[740px] flex-col gap-3.5">
          <span className="font-mono text-[11px] tracking-[0.08em] text-accent-primary uppercase sm:text-[11.5px]">
            FAQ
          </span>
          <h2 className="font-sans text-[25px] leading-[1.2] font-bold tracking-[-0.025em] text-text-primary sm:text-[32px] lg:text-[36px]">
            Questions, answered.
          </h2>
        </div>

        <div className="flex max-w-[860px] flex-col divide-y divide-border rounded-[10px] border border-border bg-bg-base">
          {FAQ_ITEMS.map((item) => (
            <details key={item.q} className="group px-5 py-4 sm:px-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-sans text-[14.5px] font-semibold text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDown
                  aria-hidden="true"
                  className="size-4 shrink-0 text-text-muted transition-transform group-open:rotate-180"
                />
              </summary>
              <div className="pt-3 font-sans text-[13.5px] leading-[1.7] text-text-secondary [&_a]:text-accent-primary [&_a]:underline [&_a]:underline-offset-4 [&_code]:rounded-[4px] [&_code]:border [&_code]:border-border [&_code]:bg-bg-elevated [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_code]:text-text-primary">
                {item.a}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
