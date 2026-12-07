import { Code2, Cloud, Server } from "lucide-react";
import { SectionHeading } from "./section-heading";

const options = [
  { icon: Server, title: "Self-host KestrelMQ", label: "Your infrastructure", body: "Keep the delivery tooling and run the stack yourself.", facts: ["Outbox, signing, retries and inspection included", "You manage updates, capacity and backups"] },
  { icon: Cloud, title: "Use a managed gateway", label: "Vendor-operated", body: "Hand off day-to-day delivery operations.", facts: ["Features and hosting options vary by provider", "Evaluate usage pricing, limits and data policies"] },
  { icon: Code2, title: "Build around a queue", label: "Your implementation", body: "Design the delivery behavior around your own workers.", facts: ["Choose every contract and operational safeguard", "Build and maintain signing, recovery and tooling"] },
];

export function ComparisonSection() {
  return (
    <section id="compare" aria-label="Compare delivery approaches" className="scroll-mt-20 border-b border-border py-16 md:py-20">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-5 sm:px-8 lg:px-12">
        <SectionHeading eyebrow="Build or adopt" title="Choose what you want to own." description="The trade-off is how much delivery infrastructure you want to build and operate." />
        <div className="grid gap-4 md:grid-cols-3">
          {options.map(({ icon: Icon, title, label, body, facts }) => (
            <article key={title} className="rounded-xl border border-border bg-bg-card p-6">
              <Icon aria-hidden="true" className="mb-5 size-5 text-text-muted" />
              <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-text-muted">{label}</p>
              <h3 className="text-base font-medium text-text-primary">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-text-secondary">{body}</p>
              <ul className="mt-5 space-y-2 border-t border-border pt-4 text-xs leading-6 text-text-muted">
                {facts.map(fact => <li key={fact}>{fact}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
