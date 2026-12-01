import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";

import { Button } from "@kestrelmq/ui/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@kestrelmq/ui/components/ui/table";
import { StatusBadge } from "@kestrelmq/ui/components/kestrel";
import {
  RelatedTrustPages,
  TrustNavStrip,
} from "@/components/marketing/trust-nav";
import { PUBLIC_SITE_URL } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "Privacy Policy — KestrelMQ",
  description:
    "KestrelMQ Privacy Policy covering Managed Cloud data processing, zero-PII recursive log redaction, retention schedules, and zero-telemetry Self-Hosted deployments.",
  alternates: {
    canonical: `${PUBLIC_SITE_URL}/privacy`,
  },
};

const RETENTION_SCHEDULE = [
  {
    plan: "FREE" as const,
    attemptWindow: "7 days",
    rateQuota: "60 req / 60s",
    deployment: "Managed Cloud Free",
  },
  {
    plan: "PRO" as const,
    attemptWindow: "30 days",
    rateQuota: "3,000 req / 60s",
    deployment: "Managed Cloud Pro",
  },
] as const;

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 pt-10 pb-16 sm:px-8 md:pt-14 md:pb-20 lg:px-12 lg:pt-16 lg:pb-24">
      <article className="mx-auto flex w-full max-w-[800px] flex-col gap-8">
        <TrustNavStrip current="privacy" />

        {/* Header */}
        <header className="flex flex-col gap-3.5">
          <span className="font-mono text-[11px] tracking-[0.08em] text-accent-primary uppercase sm:text-[11.5px]">
            LEGAL &amp; PRIVACY
          </span>
          <h1 className="font-sans text-[30px] leading-[1.15] font-bold tracking-[-0.03em] text-text-primary sm:text-[40px]">
            Privacy Policy
          </h1>
          <p className="font-sans text-[14.5px] leading-[1.65] text-text-secondary sm:text-[16px]">
            How KestrelMQ Managed Cloud collects, processes, and retains
            workspace and event data — and how Self-Hosted MIT deployments keep
            100% of operational data inside your own infrastructure.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="inline-flex items-center rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
              Effective 2026-11-30
            </span>
            <span className="inline-flex items-center rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
              Managed Cloud &amp; Self-Hosted
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-dot-ok"
              />
              Zero-PII logging
            </span>
          </div>
        </header>

        <div className="h-px w-full bg-border" />

        {/* 1. Scope: Managed Cloud vs. Self-Hosted */}
        <section className="flex flex-col gap-3">
          <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[20px]">
            1. Scope: Managed Cloud vs. Self-Hosted deployments
          </h2>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            KestrelMQ is available both as a hosted service (
            <strong className="font-semibold text-text-primary">
              KestrelMQ Managed Cloud
            </strong>
            ) and as open-source software distributed under the MIT License (
            <strong className="font-semibold text-text-primary">
              Self-Hosted KestrelMQ
            </strong>
            ):
          </p>
          <ul className="flex flex-col gap-2 pl-5 font-sans text-[14px] leading-[1.7] text-text-secondary list-disc marker:text-text-muted">
            <li>
              <strong className="font-semibold text-text-primary">
                Managed Cloud:
              </strong>{" "}
              KestrelMQ acts as the data controller for operator account and
              billing records, and as a data processor acting strictly on your
              instructions for the events, recipient metadata, templates, and
              integration configurations you submit to your workspace.
            </li>
            <li>
              <strong className="font-semibold text-text-primary">
                Self-Hosted (Zero Telemetry):
              </strong>{" "}
              The open-source KestrelMQ container images, CLI, MCP server, and{" "}
              <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
                @kestrelmq/sdk
              </code>{" "}
              contain no telemetry beacons, analytics calls, license checks, or
              phone-home endpoints. When you self-host KestrelMQ, no personal or
              operational data is transmitted to us, and you remain the sole
              controller and processor of your PostgreSQL and Redis stores.
            </li>
          </ul>
        </section>

        {/* 2. Information We Collect on Managed Cloud */}
        <section className="flex flex-col gap-3">
          <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[20px]">
            2. Information we collect on Managed Cloud
          </h2>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            On Managed Cloud, we collect only the minimum data necessary to
            authenticate operators, execute event routing, and maintain service
            security:
          </p>
          <ul className="flex flex-col gap-2 pl-5 font-sans text-[14px] leading-[1.7] text-text-secondary list-disc marker:text-text-muted">
            <li>
              <strong className="font-semibold text-text-primary">
                Account &amp; Workspace Records:
              </strong>{" "}
              Operator email address, display name,{" "}
              <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
                Argon2id
              </code>{" "}
              password hash, workspace membership roles (
              <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
                OWNER
              </code>
              ,{" "}
              <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
                ADMIN
              </code>
              ,{" "}
              <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
                VIEWER
              </code>
              ), and{" "}
              <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
                SHA-256
              </code>{" "}
              digests of workspace API keys.
            </li>
            <li>
              <strong className="font-semibold text-text-primary">
                Integration Credentials:
              </strong>{" "}
              Third-party adapter tokens, webhook endpoints, and inbound signing
              secrets encrypted prior to database storage with{" "}
              <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
                AES-256-GCM
              </code>
              .
            </li>
            <li>
              <strong className="font-semibold text-text-primary">
                Routed Event &amp; Delivery Data:
              </strong>{" "}
              Event names, JSON payloads, recipient routing fields, JSON
              Schemas, Handlebars templates, and masked delivery attempt logs
              submitted via{" "}
              <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
                /v1/events
              </code>
              , inbound webhook gateways, or{" "}
              <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
                /mcp
              </code>
              .
            </li>
            <li>
              <strong className="font-semibold text-text-primary">
                Operational &amp; Billing Metadata:
              </strong>{" "}
              Request timestamps, HTTP status codes, sliding-window rate
              counters, and subscription billing identifiers processed by our
              payment provider (we never store raw payment card numbers).
            </li>
          </ul>
          <p className="font-sans text-[13.5px] leading-[1.65] text-text-secondary">
            We do not run third-party advertising trackers, behavioral profiling
            pixels, or session-replay scripts on our documentation site or
            control-plane dashboard. Authentication uses strictly necessary{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              HttpOnly
            </code>{" "}
            cookies.
          </p>
        </section>

        {/* 3. How We Use Information */}
        <section className="flex flex-col gap-2.5">
          <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[20px]">
            3. How we use information
          </h2>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            We process Managed Cloud data solely to: (a) validate, queue, sign,
            deliver, and replay events across your configured channels; (b)
            provide delivery observability, dead-letter recovery, and MCP agent
            inspection tools within your workspace; (c) enforce rate limits,
            prevent SSRF/abuse, and protect platform integrity; and (d) send
            essential account, security, or billing notifications. We never sell
            customer data or train machine-learning models on your event
            payloads.
          </p>
        </section>

        {/* 4. Zero-PII Logging & Recursive Redaction */}
        <section className="flex flex-col gap-2.5">
          <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[20px]">
            4. Zero-PII logging &amp; recursive secret redaction
          </h2>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            Before structured application logs or{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              delivery_attempts
            </code>{" "}
            audit snapshots are written to disk, KestrelMQ runs a recursive
            scrubber across headers, nested objects, and arrays. Keys matching{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              authorization
            </code>
            ,{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              password
            </code>
            ,{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              token
            </code>
            ,{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              secret
            </code>
            ,{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              apiKey
            </code>
            , and{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              privateKey
            </code>{" "}
            — along with{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              email
            </code>{" "}
            and{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              phone
            </code>{" "}
            keys in upstream response bodies and exception traces — are replaced
            with{" "}
            <code className="rounded-[3px] bg-state-error-bg px-1 py-0.5 font-mono text-xs text-state-error">
              &quot;[REDACTED]&quot;
            </code>
            . See our{" "}
            <Link
              href="/security"
              className="text-accent-primary underline underline-offset-4 hover:text-accent-primary-hover"
            >
              Security Architecture
            </Link>{" "}
            for full cryptographic details.
          </p>
        </section>

        {/* 5. Data Retention & Deletion */}
        <section className="flex flex-col gap-3">
          <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[20px]">
            5. Data retention &amp; deletion schedules
          </h2>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            On Managed Cloud, a scheduled daily maintenance job automatically
            purges expired{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              delivery_attempts
            </code>{" "}
            snapshots in batches according to your workspace plan. Self-hosted
            operators configure retention windows directly via environment
            variables. When a workspace or account is deleted, all associated
            events, deliveries, schemas, templates, and encrypted credentials
            cascade-delete within 30 days.
          </p>

          <div className="overflow-hidden rounded-[10px] border border-border bg-bg-card">
            <Table>
              <TableHeader>
                <TableRow className="border-border bg-bg-elevated hover:bg-bg-elevated">
                  <TableHead className="px-4 font-mono text-[10px] tracking-[0.08em] text-text-muted uppercase">
                    PLAN
                  </TableHead>
                  <TableHead className="font-mono text-[10px] tracking-[0.08em] text-text-muted uppercase">
                    ATTEMPT LOG RETENTION
                  </TableHead>
                  <TableHead className="font-mono text-[10px] tracking-[0.08em] text-text-muted uppercase">
                    INGESTION RATE LIMIT
                  </TableHead>
                  <TableHead className="hidden px-4 font-mono text-[10px] tracking-[0.08em] text-text-muted uppercase sm:table-cell">
                    ENVIRONMENT
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {RETENTION_SCHEDULE.map((row) => (
                  <TableRow
                    key={row.plan}
                    className="border-border hover:bg-bg-hover/50"
                  >
                    <TableCell className="px-4 py-3">
                      <StatusBadge status={row.plan} size="sm" />
                    </TableCell>
                    <TableCell className="py-3 font-mono text-xs font-semibold text-text-primary">
                      {row.attemptWindow}
                    </TableCell>
                    <TableCell className="py-3 font-mono text-xs text-text-secondary">
                      {row.rateQuota}
                    </TableCell>
                    <TableCell className="hidden px-4 py-3 font-sans text-xs text-text-muted sm:table-cell">
                      {row.deployment}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="border-border hover:bg-bg-hover/50">
                  <TableCell className="px-4 py-3">
                    <StatusBadge status="ACTIVE" label="SELF-HOSTED" size="sm" />
                  </TableCell>
                  <TableCell className="py-3 font-mono text-xs font-semibold text-text-primary">
                    Operator-defined
                  </TableCell>
                  <TableCell className="py-3 font-mono text-xs text-text-secondary">
                    Configurable via .env
                  </TableCell>
                  <TableCell className="hidden px-4 py-3 font-sans text-xs text-text-muted sm:table-cell">
                    Your PostgreSQL &amp; Redis
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </section>

        {/* 6. Sub-processors & Outbound Destinations */}
        <section className="flex flex-col gap-2.5">
          <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[20px]">
            6. Sub-processors &amp; customer-configured destinations
          </h2>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            KestrelMQ Managed Cloud relies on vetted cloud infrastructure
            sub-processors for compute, encrypted PostgreSQL and Redis storage,
            transactional account email, and subscription billing. External
            endpoints that you configure inside your workspace (such as your own
            webhook URLs, Mailgun domains, or Telegram chats) are direct
            integrations controlled by you rather than KestrelMQ sub-processors.
          </p>
        </section>

        {/* 7. Your Privacy Rights & Contact */}
        <section className="flex flex-col gap-2.5">
          <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[20px]">
            7. Your rights &amp; privacy contact
          </h2>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            Depending on your jurisdiction (including the EEA, UK, and
            California), you have the right to access, correct, export, or
            delete your personal data, or object to certain processing. You can
            export schemas and delete workspaces directly in the dashboard, or
            submit a request to{" "}
            <a
              href="mailto:privacy@kestrelmq.dev"
              className="font-mono text-xs text-accent-primary underline-offset-4 hover:underline"
            >
              privacy@kestrelmq.dev
            </a>
            . Verified requests receive a response within 30 days.
          </p>
        </section>

        {/* Contact Card */}
        <div className="flex flex-col justify-between gap-4 rounded-[10px] border border-border bg-bg-card p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 size-4 shrink-0 text-accent-primary" />
            <div className="flex flex-col gap-1">
              <h3 className="font-sans text-[14px] font-semibold text-text-primary">
                Privacy &amp; DPA inquiries
              </h3>
              <p className="font-sans text-[13px] text-text-secondary">
                Reach our team at privacy@kestrelmq.dev for data export, deletion,
                or Data Processing Addendum requests.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            nativeButton={false}
            render={<a href="mailto:privacy@kestrelmq.dev" />}
            className="h-9 shrink-0 rounded-[7px] border-border bg-bg-elevated px-4 font-sans text-[13px] font-semibold text-text-primary hover:bg-bg-hover"
          >
            privacy@kestrelmq.dev
          </Button>
        </div>

        <RelatedTrustPages current="privacy" />
      </article>
    </div>
  );
}
