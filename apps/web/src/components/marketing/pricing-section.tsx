"use client";

import { useState } from "react";
import { Check, Server } from "lucide-react";
import { SlidingTabs } from "@kestrelmq/ui/components/sliding-tabs";
import { CLOUD_ACCESS, DASHBOARD_URL, cloudStatus, SELFHOST_DOCS_PATH } from "@kestrelmq/ui/config/site";
import { MarketingAction } from "./marketing-action";
import { SectionHeading } from "./section-heading";

export function PricingSection() {
  const [billing, setBilling] = useState<"monthly" | "yearly">("yearly");
  const plans = [
    { name: "Free", price: "$0", period: "/ month", description: "A managed workspace for trying your first routes.", features: ["10,000 successful deliveries / month", "7-day delivery history", "Single workspace"], action: cloudStatus === "beta" ? { href: `${DASHBOARD_URL}/dashboard/deliveries?demo=1`, label: "Explore demo" } : CLOUD_ACCESS },
    { name: "Pro", price: billing === "yearly" ? "$29" : "$39", period: "/ month", description: "More volume and a longer record of each delivery.", features: ["500,000 successful deliveries / month", "30-day delivery history", "$8 per extra 100,000 deliveries"], action: cloudStatus === "beta" ? CLOUD_ACCESS : { href: CLOUD_ACCESS.href, label: "Get started" } },
  ];
  return (
    <section id="pricing" aria-label="Hosting and pricing" className="scroll-mt-20 border-b border-border py-16 md:py-20">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading eyebrow="Hosting & pricing" title="Your delivery stack, managed." description="Start with Cloud Free and move to Pro as your delivery volume grows. Prefer to run the engine yourself? Self-hosting stays available." />
          <SlidingTabs id="billing-period" label="Cloud billing period" value={billing} onChange={setBilling} options={[{ value: "monthly", label: "Monthly" }, { value: "yearly", label: "Yearly · save 25%" }]} className="w-full sm:w-[300px]" />
        </div>
        <div id="billing-period-panel" role="tabpanel" aria-labelledby={`billing-period-${billing}`} tabIndex={0} className="grid gap-4 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-accent-primary lg:grid-cols-3">
          {plans.map(plan => (
            <article key={plan.name} className={`flex flex-col rounded-xl border p-6 sm:p-7 ${plan.name === "Pro" ? "border-accent-primary/40 bg-gradient-to-b from-accent-primary/[0.05] to-bg-card" : "border-border bg-bg-card"}`}>
              <div className="mb-6 flex items-center justify-between"><h3 className="text-base font-medium">Cloud {plan.name}</h3><span className="font-mono text-[10px] text-text-muted">{cloudStatus === "beta" ? "LIMITED BETA" : "MANAGED"}</span></div>
              <p className="flex items-baseline gap-2"><span className="min-w-[74px] font-sans text-4xl font-semibold tabular-nums tracking-tight">{plan.price}</span><span className="text-xs text-text-muted">{plan.period}</span></p>
              <p className="mt-4 text-sm leading-6 text-text-secondary">{plan.description}</p>
              <FeatureList features={plan.features} />
              <p className="mt-auto text-xs leading-6 text-text-muted">{plan.name === "Pro" ? billing === "yearly" ? "$348 billed yearly. Usage allowance resets monthly." : "$39 billed monthly." : "No delivery charges within the Free allowance."}</p>
              <MarketingAction href={plan.action.href} variant={plan.name === "Pro" ? "primary" : "secondary"} className="mt-4 w-full">{plan.action.label}</MarketingAction>
            </article>
          ))}
          <article className="flex flex-col rounded-xl border border-border bg-bg-card p-6 sm:p-7">
            <div className="mb-6 flex items-center justify-between"><h3 className="text-base font-medium">Self-hosted</h3><Server aria-hidden="true" className="size-4 text-accent-primary" /></div>
            <p className="flex items-baseline gap-2"><span className="text-4xl font-semibold tracking-tight">$0</span><span className="text-xs text-text-muted">license fee</span></p>
            <p className="mt-4 text-sm leading-6 text-text-secondary">Run the engine and dashboard on your own infrastructure.</p>
            <FeatureList features={["MIT-licensed Core and dashboard", "Configurable rate limits and retention", "You manage hosting, updates and backups"]} />
            <MarketingAction href={SELFHOST_DOCS_PATH} variant="secondary" className="mt-auto w-full">Self-hosting guide</MarketingAction>
          </article>
        </div>
        {cloudStatus === "beta" && <p className="text-xs leading-6 text-text-muted">Cloud is in limited beta. The demo uses sample data; contact support to request managed access.</p>}
        <div className="flex flex-col justify-between gap-3 text-xs leading-6 text-text-muted sm:flex-row sm:items-center">
          <p>Failed attempts and retries do not count toward Cloud usage. Self-hosted infrastructure costs are separate.</p>
          <MarketingAction href="/terms" className="text-xs">Billing terms</MarketingAction>
        </div>
      </div>
    </section>
  );
}

function FeatureList({ features }: { features: string[] }) {
  return (
    <ul className="my-6 space-y-3 border-t border-border pt-5">
      {features.map(feature => <li key={feature} className="flex items-start gap-2.5 text-[13px] leading-6 text-text-secondary"><Check aria-hidden="true" className="mt-1 size-3.5 shrink-0 text-text-muted" />{feature}</li>)}
    </ul>
  );
}
