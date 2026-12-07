"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Server } from "lucide-react";

import { Button } from "@kestrelmq/ui/components/ui/button";
import { StatusBadge } from "@kestrelmq/ui/components/kestrel";
import { cn } from "@kestrelmq/ui/lib/utils";
import { DASHBOARD_URL, cloudStatus, SELFHOST_DOCS_PATH } from "@kestrelmq/ui/config/site";

type Billing = "monthly" | "yearly";

const FREE_FEATURES = [
  "10,000 deliveries / month",
  "Configurable ingestion rate limit",
  "7-day delivery history retention",
  "1 workspace",
];

const PRO_FEATURES = [
  "500,000 deliveries / month + $8 per extra 100k",
  "Configurable ingestion rate limit",
  "30-day delivery history retention",
  "Single workspace · workspace-scoped billing",
  "DLQ alerts & bulk replay",
];

export function PricingSection() {
  const [billing, setBilling] = React.useState<Billing>("yearly");
  const proPrice = billing === "yearly" ? "$29" : "$39";
  const proPeriod =
    billing === "yearly" ? "/ month · $348 billed yearly" : "/ month · billed monthly";

  return (
    <section
      id="pricing"
      className="scroll-mt-16 bg-bg-base py-14 md:py-20 lg:py-22"
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-5 sm:px-8 lg:gap-10 lg:px-12">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="flex max-w-[740px] flex-col gap-3.5">
            <span className="font-mono text-[11px] tracking-[0.08em] text-accent-primary uppercase sm:text-[11.5px]">
              CLOUD PRICING
            </span>
            <h2 className="font-sans text-[25px] leading-[1.2] font-bold tracking-[-0.025em] text-text-primary sm:text-[32px] lg:text-[36px]">
              Predictable cloud pricing. MIT self-hosted is $0.
            </h2>
            <p className="font-sans text-[14px] leading-[1.65] text-text-secondary sm:text-[15.5px]">
              Two managed plans, no sales calls.{" "}
              <strong className="font-semibold text-text-primary">
                Failed retries never count against your monthly delivery quota
              </strong>{" "}
              — a downstream 500 storm won&apos;t burn your allowance.
            </p>
          </div>

          <div
            role="group"
            aria-label="Billing period"
            className="inline-flex w-fit items-center gap-0.5 rounded-[9px] border border-border bg-bg-card p-[3px]"
          >
            {(
              [
                ["monthly", "Monthly"],
                ["yearly", "Yearly (Save 25%)"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={billing === value}
                onClick={() => setBilling(value)}
                className={cn(
                  "rounded-[7px] px-3.5 py-1.5 font-sans text-[12.5px] font-medium transition-colors",
                  billing === value
                    ? "bg-bg-elevated text-accent-primary"
                    : "text-text-muted hover:text-text-primary"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>


        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <PlanCard
            name="Free"
            plan="FREE"
            price="$0"
            period="/ month"
            description="For staging environments, side projects, and wiring up your first webhook consumers."
            features={FREE_FEATURES}
            ctaLabel={cloudStatus === "beta" ? "Explore Cloud beta" : "Start for free"}
            ctaHref={`${DASHBOARD_URL}/register`}
          />
          <PlanCard
            name="Pro"
            plan="PRO"
            price={proPrice}
            period={proPeriod}
            description="For production volume, 30-day attempt history, and dead-letter alerting."
            features={PRO_FEATURES}
            ctaLabel={cloudStatus === "beta" ? "Explore Cloud beta" : "Get Pro"}
            ctaHref={`${DASHBOARD_URL}/register`}
            highlighted
          />
        </div>

        <div className="flex flex-col gap-4 rounded-[10px] border border-dashed border-border bg-bg-card/60 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-[8px] border border-border bg-bg-elevated text-accent-primary">
              <Server className="size-[18px]" />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="font-sans text-[15px] font-semibold text-text-primary sm:text-[16px]">
                Self-Hosted · MIT Open Source
              </h3>
              <p className="font-sans text-[13.5px] leading-[1.6] text-text-secondary">
                Run the same gateway, workers, and dashboard on your own Docker
                host or VPC with no quotas, no telemetry, and no license keys.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={SELFHOST_DOCS_PATH} />}
            className="h-9 shrink-0 gap-1.5 rounded-[7px] border-border bg-bg-elevated px-3.5 font-sans text-[12.5px] font-semibold text-text-primary hover:bg-bg-hover"
          >
            <span>Self-hosting docs</span>
            <ArrowUpRight className="size-3.5 text-text-muted" />
          </Button>
        </div>
      </div>
    </section>
  );
}

function PlanCard({
  name,
  plan,
  price,
  period,
  description,
  features,
  ctaLabel,
  ctaHref,
  highlighted = false,
}: {
  name: string;
  plan: "FREE" | "PRO";
  price: string;
  period: string;
  description: string;
  features: string[];
  ctaLabel: string;
  ctaHref: string;
  highlighted?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col justify-between gap-6 rounded-[10px] border bg-bg-card p-6 sm:p-7",
        highlighted
          ? "border-accent-primary/45 ring-1 ring-accent-primary/15"
          : "border-border"
      )}
    >
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-sans text-[17px] font-semibold text-text-primary">
            {name}
          </h3>
          <StatusBadge status={plan} size="sm" />
        </div>

        <div className="flex items-baseline gap-2.5">
          <span className="font-sans text-[34px] leading-none font-bold tracking-[-0.03em] text-text-primary sm:text-[38px]">
            {price}
          </span>
          <span className="font-sans text-xs text-text-muted">{period}</span>
        </div>

        <p className="font-sans text-[13.5px] leading-[1.6] text-text-secondary">
          {description}
        </p>

        <div className="h-px w-full bg-border" />

        <ul className="flex flex-col gap-2.5">
          {features.map((feat) => (
            <li key={feat} className="flex items-start gap-2.5">
              <Check
                className={cn(
                  "mt-0.5 size-3.5 shrink-0",
                  highlighted ? "text-accent-primary" : "text-text-muted"
                )}
              />
              <span className="font-sans text-[13px] leading-[1.5] text-text-secondary">
                {feat}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <Button
        variant={highlighted ? "default" : "outline"}
        nativeButton={false}
        render={<a href={ctaHref} />}
        className={
          highlighted
            ? "h-11 w-full justify-center rounded-[8px] bg-accent-primary font-sans text-[13.5px] font-semibold text-[#09090B] hover:bg-accent-primary-hover"
            : "h-11 w-full justify-center rounded-[8px] border-border bg-bg-elevated font-sans text-[13.5px] font-semibold text-text-primary hover:bg-bg-hover"
        }
      >
        {ctaLabel}
      </Button>
    </div>
  );
}
