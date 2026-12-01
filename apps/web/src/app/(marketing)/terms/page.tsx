import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";

import { Button } from "@kestrelmq/ui/components/ui/button";
import { siteConfig } from "@kestrelmq/ui/config/site";
import {
  RelatedTrustPages,
  TrustNavStrip,
} from "@/components/marketing/trust-nav";
import { PUBLIC_SITE_URL } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "Terms of Service — KestrelMQ",
  description:
    "KestrelMQ Terms of Service governing Managed Cloud workspaces, rate limits, acceptable webhook use, delivery guarantees, and the MIT-licensed Self-Hosted edition.",
  alternates: {
    canonical: `${PUBLIC_SITE_URL}/terms`,
  },
};

export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 pt-10 pb-16 sm:px-8 md:pt-14 md:pb-20 lg:px-12 lg:pt-16 lg:pb-24">
      <article className="mx-auto flex w-full max-w-[800px] flex-col gap-8">
        <TrustNavStrip current="terms" />

        {/* Header */}
        <header className="flex flex-col gap-3.5">
          <span className="font-mono text-[11px] tracking-[0.08em] text-accent-primary uppercase sm:text-[11.5px]">
            LEGAL &amp; TERMS
          </span>
          <h1 className="font-sans text-[30px] leading-[1.15] font-bold tracking-[-0.03em] text-text-primary sm:text-[40px]">
            Terms of Service
          </h1>
          <p className="font-sans text-[14.5px] leading-[1.65] text-text-secondary sm:text-[16px]">
            Operational terms governing KestrelMQ Managed Cloud workspaces,
            acceptable webhook and messaging use, delivery semantics, and the
            licensing boundary with Self-Hosted MIT deployments.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="inline-flex items-center rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
              Effective 2026-11-30
            </span>
            <span className="inline-flex items-center rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
              Managed Cloud &amp; MIT Open Core
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-dot-ok"
              />
              At-least-once delivery
            </span>
          </div>
        </header>

        <div className="h-px w-full bg-border" />

        {/* 1. Agreement & Open-Source License Split */}
        <section className="flex flex-col gap-3">
          <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[20px]">
            1. Scope &amp; open-core license boundary
          </h2>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            These Terms of Service (&quot;Terms&quot;) form a binding agreement
            between you (and the organization you represent) and KestrelMQ when
            you register for, access, or route traffic through{" "}
            <strong className="font-semibold text-text-primary">
              KestrelMQ Managed Cloud
            </strong>
            .
          </p>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            The KestrelMQ core server, worker engine, MCP server, and{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              @kestrelmq/sdk
            </code>{" "}
            source code published at{" "}
            <a
              href={siteConfig.coreRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-xs text-accent-primary underline-offset-4 hover:underline"
            >
              github.com/dmereiauron/kestrelmq
            </a>{" "}
            are licensed separately under the{" "}
            <strong className="font-semibold text-text-primary">
              MIT License
            </strong>
            . When you deploy Self-Hosted KestrelMQ on your own infrastructure,
            your rights and warranty disclaimers for that software are governed
            by the MIT License without Managed Cloud commercial quotas or seat
            fees, and you assume full operational responsibility for key
            custody (including preserving{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              ENCRYPTION_MASTER_KEY
            </code>
            ), backups, and network egress compliance.
          </p>
        </section>

        {/* 2. Accounts, Workspaces & Credentials */}
        <section className="flex flex-col gap-2.5">
          <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[20px]">
            2. Accounts, workspaces &amp; credential security
          </h2>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            You must provide accurate registration information and safeguard all
            authentication credentials associated with your workspace, including
            operator passwords,{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              kmq_live_
            </code>{" "}
            API keys, and{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              whsec_
            </code>{" "}
            webhook signing secrets. Workspace{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              OWNER
            </code>{" "}
            and{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              ADMIN
            </code>{" "}
            members are responsible for all actions taken by invited operators
            and MCP agents authenticating with workspace keys. Notify{" "}
            <a
              href="mailto:security@kestrelmq.dev"
              className="font-mono text-xs text-accent-primary underline-offset-4 hover:underline"
            >
              security@kestrelmq.dev
            </a>{" "}
            promptly if you suspect unauthorized credential exposure.
          </p>
        </section>

        {/* 3. Acceptable Use Policy */}
        <section className="flex flex-col gap-2.5">
          <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[20px]">
            3. Acceptable use &amp; outbound destinations
          </h2>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            You may configure outbound webhook URLs, email recipients, and chat
            channels only for endpoints and recipients you own or have explicit
            permission to message. When using Managed Cloud, you agree not to:
          </p>
          <ul className="flex flex-col gap-2 pl-5 font-sans text-[14px] leading-[1.7] text-text-secondary list-disc marker:text-text-muted">
            <li>
              Transmit unsolicited bulk commercial messages (spam), phishing
              lures, malware, or unlawful content.
            </li>
            <li>
              Use webhook fan-out or replay features to conduct
              denial-of-service (DoS) amplification against third-party servers.
            </li>
            <li>
              Attempt to bypass SSRF protections, probe private RFC 1918 /
              loopback / cloud metadata addresses, or circumvent per-workspace
              rate limits via multi-account sybil creation.
            </li>
          </ul>
        </section>

        {/* 4. Plans, Quotas, Rate Limits & Billing */}
        <section className="flex flex-col gap-2.5">
          <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[20px]">
            4. Managed Cloud plans, quotas &amp; billing
          </h2>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            Managed Cloud workspaces enforce sliding-window ingestion rate
            limits on{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              POST /v1/events
            </code>
            ,{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              POST /v1/events/bulk
            </code>
            , and{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              POST /mcp
            </code>{" "}
            (60 req / 60s on Free; 3,000 req / 60s on Pro). Requests exceeding
            the active window receive{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-state-error">
              429 Too Many Requests
            </code>{" "}
            in RFC 9457{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              application/problem+json
            </code>{" "}
            format with a{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              Retry-After
            </code>{" "}
            header.
          </p>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            Plan allowances are 10,000 deliveries / month on Free and 500,000
            deliveries / month on Pro, with additional Pro volume billed at $8
            per 100,000 deliveries. Failed retry attempts never count against
            your monthly delivery allowance — only successfully completed
            deliveries increment monthly plan usage.
          </p>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            Pro is billed monthly ($39) or yearly ($29 / month, billed
            annually). Payments are processed by our merchant of record, Polar,
            which handles checkout, invoices, and applicable sales tax or VAT.
            Subscriptions renew automatically each billing cycle until
            canceled. You can cancel at any time from the dashboard or the
            billing portal; cancellation takes effect at the end of the current
            paid period, and your workspace then returns to the Free plan.
          </p>
        </section>

        {/* 4a. Refund Policy */}
        <section id="refunds" className="flex flex-col gap-2.5">
          <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[20px]">
            4a. Refund policy
          </h2>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            If you are not satisfied with a new Pro subscription, email{" "}
            <a
              href="mailto:support@kestrelmq.dev"
              className="font-mono text-xs text-accent-primary underline-offset-4 hover:underline"
            >
              support@kestrelmq.dev
            </a>{" "}
            within 14 days of your first payment for a full refund. After that
            window, fees already paid for a billing period are non-refundable,
            including partial periods after cancellation, except where required
            by applicable law or where we materially failed to provide the
            service. Overage charges are refundable only if caused by a
            KestrelMQ metering error. Approved refunds are returned to the
            original payment method through our merchant of record, typically
            within 5–10 business days. The MIT-licensed Self-Hosted edition is
            free and has nothing to refund.
          </p>
        </section>

        {/* 5. Delivery Semantics & Consumer Idempotency */}
        <section className="flex flex-col gap-2.5">
          <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[20px]">
            5. Delivery semantics &amp; consumer responsibilities
          </h2>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            KestrelMQ provides{" "}
            <strong className="font-semibold text-text-primary">
              at-least-once
            </strong>{" "}
            delivery semantics for accepted events (
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              202 Accepted
            </code>
            ). Because downstream network timeouts or{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              5xx
            </code>{" "}
            responses after payload transmission trigger jittered retries, your
            receiving webhook endpoints should verify{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              X-KestrelMQ-Signature
            </code>{" "}
            and{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              X-KestrelMQ-Timestamp
            </code>{" "}
            and process events idempotently.
          </p>
        </section>

        {/* 6. Customer Data & Intellectual Property */}
        <section className="flex flex-col gap-2.5">
          <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[20px]">
            6. Customer data &amp; intellectual property
          </h2>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            You retain all ownership and intellectual property rights in your
            event payloads, JSON Schemas, Handlebars templates, and routing
            configurations. You grant KestrelMQ a limited, non-exclusive license
            to store, render, sign, and transmit your workspace content solely
            as needed to provide Managed Cloud and in accordance with our{" "}
            <Link
              href="/privacy"
              className="text-accent-primary underline underline-offset-4 hover:text-accent-primary-hover"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </section>

        {/* 7. Warranties, SLAs & Limitation of Liability */}
        <section className="flex flex-col gap-2.5">
          <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[20px]">
            7. Disclaimers, SLAs &amp; limitation of liability
          </h2>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            Except where expressly stated in a signed enterprise Service Level
            Agreement, KestrelMQ Managed Cloud and Self-Hosted software are
            provided &quot;AS IS&quot; and &quot;AS AVAILABLE&quot; without
            implied warranties of merchantability, fitness for a particular
            purpose, or uninterrupted third-party provider availability. To the
            maximum extent permitted by applicable law, neither party shall be
            liable for indirect, incidental, consequential, or lost-profit
            damages, and KestrelMQ&apos;s aggregate liability arising out of
            these Terms shall not exceed the greater of US $100 or the fees paid
            by you to KestrelMQ in the twelve (12) months preceding the claim.
          </p>
        </section>

        {/* 8. Termination & Updates */}
        <section className="flex flex-col gap-2.5">
          <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[20px]">
            8. Suspension, termination &amp; updates
          </h2>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            You may export your schemas and close your Managed Cloud workspace
            at any time — or migrate directly to Self-Hosted KestrelMQ with no
            application code changes. We may suspend workspaces that violate
            Section 3 (Acceptable Use) or pose an immediate security threat. We
            will provide at least 30 days&apos; advance notice via email before
            material changes to these Terms take effect.
          </p>
        </section>

        {/* Contact Card */}
        <div className="flex flex-col justify-between gap-4 rounded-[10px] border border-border bg-bg-card p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 size-4 shrink-0 text-accent-primary" />
            <div className="flex flex-col gap-1">
              <h3 className="font-sans text-[14px] font-semibold text-text-primary">
                Questions about licensing or terms?
              </h3>
              <p className="font-sans text-[13px] text-text-secondary">
                Contact legal@kestrelmq.dev for commercial agreements, custom
                SLAs, or open-core licensing questions. For billing, refunds,
                or account help, write to support@kestrelmq.dev.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            nativeButton={false}
            render={<a href="mailto:legal@kestrelmq.dev" />}
            className="h-9 shrink-0 rounded-[7px] border-border bg-bg-elevated px-4 font-sans text-[13px] font-semibold text-text-primary hover:bg-bg-hover"
          >
            legal@kestrelmq.dev
          </Button>
        </div>

        <RelatedTrustPages current="terms" />
      </article>
    </div>
  );
}
