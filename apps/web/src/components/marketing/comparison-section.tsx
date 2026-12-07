import { Code2, Cloud, Server } from "lucide-react";
import { SectionHeading } from "./section-heading";

const options = [
  { icon: Cloud, title: "KestrelMQ Cloud", label: "Managed hosting", body: "Use the delivery engine without operating the stack.", facts: ["Routing, signing, retries and inspection in one workspace", "Free and Pro plans billed by successful deliveries"] },
  { icon: Server, title: "KestrelMQ Self-hosted", label: "Your infrastructure", body: "Run the open-source engine when you need direct infrastructure control.", facts: ["MIT-licensed Core and dashboard", "You manage updates, capacity and backups"] },
  { icon: Code2, title: "Build around a queue", label: "Your implementation", body: "Design the delivery behavior around your own workers.", facts: ["Choose every contract and operational safeguard", "Build and maintain signing, recovery and tooling"] },
];

export function ComparisonSection() {
  return (
    <section id="compare" aria-label="Compare delivery approaches" className="scroll-mt-20 border-b border-border py-16 md:py-20">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-5 sm:px-8 lg:px-12">
        <SectionHeading eyebrow="Build or adopt" title="Managed convenience. Open-source freedom." description="Let Cloud run the delivery stack, or host the engine yourself when infrastructure control matters." />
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
