"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { Lock, Mail } from "lucide-react";

import { Button } from "@kestrelmq/ui/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@kestrelmq/ui/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@kestrelmq/ui/components/ui/tabs";
import { MaskedJsonViewer, StatusBadge } from "@kestrelmq/ui/components/kestrel";

export type LegalTabValue = "privacy" | "terms" | "security";

interface TabMeta {
  title: string;
  lead: string;
  related: { value: LegalTabValue; title: string; desc: string }[];
}

const TAB_META: Record<LegalTabValue, TabMeta> = {
  privacy: {
    title: "Privacy Policy",
    lead: "How KestrelMQ Cloud handles the data you route through it — and what changes when you run the same software yourself.",
    related: [
      {
        value: "terms",
        title: "Terms of Service",
        desc: "Acceptable use, SLAs and workspace plan limits",
      },
      {
        value: "security",
        title: "Security & Data Retention",
        desc: "AES-256-GCM vault, PII masking and 7/30/90-day retention",
      },
    ],
  },
  terms: {
    title: "Terms of Service",
    lead: "Operational terms governing KestrelMQ Cloud Early Access, workspace rate limits, acceptable webhook use, and the MIT self-hosted split.",
    related: [
      {
        value: "privacy",
        title: "Privacy Policy",
        desc: "Data collection, zero-PII logging and sub-processors",
      },
      {
        value: "security",
        title: "Security & Data Retention",
        desc: "AES-256-GCM vault, PII masking and 7/30/90-day retention",
      },
    ],
  },
  security: {
    title: "Security & Data Retention",
    lead: "Cryptographic envelope architecture, recursive PII redaction before disk persistence, and automated 7 / 30 / 90-day audit retention windows.",
    related: [
      {
        value: "privacy",
        title: "Privacy Policy",
        desc: "How KestrelMQ Cloud handles workspace and event data",
      },
      {
        value: "terms",
        title: "Terms of Service",
        desc: "Acceptable use, quotas and delivery semantics",
      },
    ],
  },
};

const RETENTION_ROWS = [
  {
    plan: "FREE" as const,
    retention: "7 days",
    quota: "60 req / 60s",
    selfHosted: "Configurable via .env",
  },
  {
    plan: "PRO" as const,
    retention: "30 days",
    quota: "600 req / 60s",
    selfHosted: "Cloud & Self-Hosted override",
  },
  {
    plan: "ENTERPRISE" as const,
    retention: "90 days",
    quota: "3,000+ req / 60s",
    selfHosted: "Custom / Unlimited VPC",
  },
];

const MASKED_AUDIT_SAMPLE = {
  event: "order.paid",
  headers: {
    "content-type": "application/json",
    authorization: "[REDACTED]",
    "x-api-key": "[REDACTED]",
    "x-kestrelmq-signature": "t=1764363092,v1=9c4e2b8f01d7a63e",
  },
  payload: {
    orderId: "ord_9001",
    customerEmail: "ops@acme.io",
    cardToken: "[REDACTED]",
    clientSecret: "[REDACTED]",
  },
};

function isValidLegalTab(val: string | null): val is LegalTabValue {
  return val === "privacy" || val === "terms" || val === "security";
}

function SearchParamsTabSync({
  onSelect,
}: {
  onSelect: (tab: LegalTabValue) => void;
}) {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");

  React.useEffect(() => {
    if (isValidLegalTab(tabParam)) {
      onSelect(tabParam);
    }
  }, [tabParam, onSelect]);

  return null;
}

export function LegalTabs() {
  const [activeTab, setActiveTab] = React.useState<LegalTabValue>("privacy");

  const handleTabChange = React.useCallback((nextValue: unknown) => {
    if (typeof nextValue === "string" && isValidLegalTab(nextValue)) {
      setActiveTab(nextValue);
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.set("tab", nextValue);
        window.history.replaceState(null, "", url.toString());
      }
    }
  }, []);

  const meta = TAB_META[activeTab];

  return (
    <article className="mx-auto flex w-full max-w-[780px] flex-col gap-7">
      <React.Suspense fallback={null}>
        <SearchParamsTabSync onSelect={setActiveTab} />
      </React.Suspense>

      {/* Header Block */}
      <header className="flex flex-col gap-3.5">
        <span className="font-mono text-[11px] tracking-[0.08em] text-accent-primary uppercase sm:text-[11.5px]">
          LEGAL &amp; POLICY
        </span>
        <h1 className="font-sans text-[30px] leading-[1.15] font-bold tracking-[-0.03em] text-text-primary sm:text-[40px]">
          {meta.title}
        </h1>
        <p className="font-sans text-[14.5px] leading-[1.65] text-text-secondary sm:text-[16px]">
          {meta.lead}
        </p>

        {/* Metadata Badges */}
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <span className="inline-flex items-center rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
            Effective 2026-11-27
          </span>
          <span className="inline-flex items-center rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
            Version 2.1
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

      {/* Switcher Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="flex flex-col gap-7"
      >
        <TabsList className="!h-auto w-full flex-col items-stretch gap-1 rounded-[8px] border border-border bg-bg-card p-1 sm:flex-row sm:items-center">
          <TabsTrigger
            value="privacy"
            className="h-9 flex-1 justify-start rounded-[6px] px-3.5 font-sans text-[13px] text-text-secondary sm:justify-center data-active:border-border data-active:bg-bg-elevated data-active:font-semibold data-active:text-accent-primary dark:data-active:border-border dark:data-active:bg-bg-elevated dark:data-active:text-accent-primary"
          >
            Privacy Policy
          </TabsTrigger>
          <TabsTrigger
            value="terms"
            className="h-9 flex-1 justify-start rounded-[6px] px-3.5 font-sans text-[13px] text-text-secondary sm:justify-center data-active:border-border data-active:bg-bg-elevated data-active:font-semibold data-active:text-accent-primary dark:data-active:border-border dark:data-active:bg-bg-elevated dark:data-active:text-accent-primary"
          >
            Terms of Service
          </TabsTrigger>
          <TabsTrigger
            value="security"
            className="h-9 flex-1 justify-start rounded-[6px] px-3.5 font-sans text-[13px] text-text-secondary sm:justify-center data-active:border-border data-active:bg-bg-elevated data-active:font-semibold data-active:text-accent-primary dark:data-active:border-border dark:data-active:bg-bg-elevated dark:data-active:text-accent-primary"
          >
            Security &amp; Data Retention
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: PRIVACY POLICY */}
        <TabsContent value="privacy" className="flex flex-col gap-7">
          <section className="flex flex-col gap-2.5">
            <h2 className="font-sans text-[18px] font-semibold text-text-primary sm:text-[20px]">
              1. What we collect
            </h2>
            <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
              KestrelMQ Cloud stores the minimum needed to operate the delivery
              pipeline: your account email and Argon2id password hash, workspace
              metadata, integration credentials (encrypted with{" "}
              <code className="font-mono text-xs text-text-primary">
                AES-256-GCM
              </code>{" "}
              before they touch disk), and the events you send us. We do not run
              analytics trackers, advertising pixels, or third-party session
              recorders on the dashboard.
            </p>
          </section>

          <section className="flex flex-col gap-2.5">
            <h2 className="font-sans text-[18px] font-semibold text-text-primary sm:text-[20px]">
              2. Zero-PII logging
            </h2>
            <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
              Application logs and{" "}
              <code className="font-mono text-xs text-text-primary">
                delivery_attempts
              </code>{" "}
              audit snapshots pass through a recursive redaction pass before
              they are written. Keys matching{" "}
              <code className="font-mono text-xs text-text-primary">
                authorization
              </code>
              ,{" "}
              <code className="font-mono text-xs text-text-primary">
                password
              </code>
              ,{" "}
              <code className="font-mono text-xs text-text-primary">token</code>
              ,{" "}
              <code className="font-mono text-xs text-text-primary">
                secret
              </code>
              ,{" "}
              <code className="font-mono text-xs text-text-primary">
                apiKey
              </code>
              ,{" "}
              <code className="font-mono text-xs text-text-primary">card</code>{" "}
              and similar patterns are replaced with{" "}
              <code className="rounded-[3px] bg-state-error-bg px-1 py-0.5 font-mono text-xs text-state-error">
                &quot;[REDACTED]&quot;
              </code>
              . Request and response bodies are stored for troubleshooting only
              and inherit the same masking — we never log raw credentials or
              signature material.
            </p>
          </section>

          <section className="flex flex-col gap-2.5">
            <h2 className="font-sans text-[18px] font-semibold text-text-primary sm:text-[20px]">
              3. Encryption
            </h2>
            <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
              Integration credentials and inbound signing secrets are sealed
              with{" "}
              <code className="font-mono text-xs text-text-primary">
                AES-256-GCM
              </code>{" "}
              using a per-instance master key; workspace API keys are stored
              only as{" "}
              <code className="font-mono text-xs text-text-primary">
                SHA-256
              </code>{" "}
              hashes; outbound webhooks are signed with{" "}
              <code className="font-mono text-xs text-text-primary">
                HMAC-SHA256
              </code>{" "}
              over a timestamped body. Traffic to the API and to your endpoints
              is TLS-only.
            </p>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="font-sans text-[18px] font-semibold text-text-primary sm:text-[20px]">
              4. Retention windows
            </h2>
            <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
              Delivery attempt audit rows are deleted on a daily scheduled job
              according to the workspace plan. Events and deliveries are
              retained for the life of the workspace and removed within 30 days
              of account deletion.
            </p>
            <div className="overflow-hidden rounded-[8px] border border-border bg-bg-card">
              <Table>
                <TableHeader>
                  <TableRow className="border-border bg-bg-elevated hover:bg-bg-elevated">
                    <TableHead className="px-4 font-mono text-[10px] tracking-[0.08em] text-text-muted uppercase">
                      PLAN
                    </TableHead>
                    <TableHead className="font-mono text-[10px] tracking-[0.08em] text-text-muted uppercase">
                      ATTEMPT RETENTION
                    </TableHead>
                    <TableHead className="px-4 font-mono text-[10px] tracking-[0.08em] text-text-muted uppercase">
                      DEFAULT QUOTA
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {RETENTION_ROWS.map((row) => (
                    <TableRow
                      key={row.plan}
                      className="border-border hover:bg-bg-hover/50"
                    >
                      <TableCell className="px-4 py-3 font-mono text-xs text-text-primary">
                        {row.plan}
                      </TableCell>
                      <TableCell className="py-3 font-mono text-xs text-text-secondary">
                        {row.retention}
                      </TableCell>
                      <TableCell className="px-4 py-3 font-mono text-xs text-text-secondary">
                        {row.quota}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>

          <section className="flex flex-col gap-2.5">
            <h2 className="font-sans text-[18px] font-semibold text-text-primary sm:text-[20px]">
              5. Self-hosted vs. cloud responsibility
            </h2>
            <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
              When you run KestrelMQ yourself, no data reaches us: the software
              contains no telemetry or phone-home. You are the sole controller
              and processor of everything in your PostgreSQL and Redis
              instances, and you choose your own retention constants and rate
              limits. This policy governs KestrelMQ Cloud only.
            </p>
          </section>

          <section className="flex flex-col gap-2.5">
            <h2 className="font-sans text-[18px] font-semibold text-text-primary sm:text-[20px]">
              6. Sub-processors
            </h2>
            <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
              KestrelMQ Cloud uses a single infrastructure provider for compute
              and managed PostgreSQL/Redis, plus an email provider for
              transactional account mail. Your own outbound providers (Mailgun,
              Telegram, your webhook endpoints) are configured by you and are
              not our sub-processors.
            </p>
          </section>

          <section className="flex flex-col gap-2.5">
            <h2 className="font-sans text-[18px] font-semibold text-text-primary sm:text-[20px]">
              7. Your rights &amp; contact
            </h2>
            <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
              You can export or delete your workspace data at any time from the
              dashboard, or by writing to{" "}
              <a
                href="mailto:privacy@kestrelmq.io"
                className="font-mono text-xs text-accent-primary underline-offset-4 hover:underline"
              >
                privacy@kestrelmq.io
              </a>
              . Deletion requests are honoured within 30 days and cascade across
              events, deliveries, and audit rows.
            </p>
          </section>
        </TabsContent>

        {/* TAB 2: TERMS OF SERVICE */}
        <TabsContent value="terms" className="flex flex-col gap-7">
          <section className="flex flex-col gap-2.5">
            <h2 className="font-sans text-[18px] font-semibold text-text-primary sm:text-[20px]">
              1. Scope &amp; open-source license split
            </h2>
            <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
              The KestrelMQ engine,{" "}
              <code className="font-mono text-xs text-text-primary">
                @kestrelmq/sdk
              </code>
              , and MCP server source code are distributed under the{" "}
              <strong className="font-semibold text-text-primary">
                MIT License
              </strong>
              . Self-hosted deployments run entirely under the MIT License
              without commercial restriction. These Terms of Service apply when
              you create an account on or route traffic through KestrelMQ Cloud.
            </p>
          </section>

          <section className="flex flex-col gap-2.5">
            <h2 className="font-sans text-[18px] font-semibold text-text-primary sm:text-[20px]">
              2. Acceptable use &amp; outbound endpoints
            </h2>
            <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
              You may only configure outbound webhook URLs, email recipients,
              and bot chat channels that you own or are explicitly authorized to
              message. You must not use KestrelMQ Cloud to send unsolicited bulk
              mail, amplify denial-of-service traffic, probe private RFC 1918 /
              loopback networks (SSRF), or transmit unlawful content.
            </p>
          </section>

          <section className="flex flex-col gap-2.5">
            <h2 className="font-sans text-[18px] font-semibold text-text-primary sm:text-[20px]">
              3. Workspace plans, quotas &amp; rate limiting
            </h2>
            <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
              Ingestion requests to{" "}
              <code className="font-mono text-xs text-text-primary">
                POST /v1/events
              </code>{" "}
              and{" "}
              <code className="font-mono text-xs text-text-primary">/mcp</code>{" "}
              are metered per workspace in a 60-second Redis sliding window (60
              req/60s on <code className="font-mono text-xs">FREE</code>, 600
              req/60s on <code className="font-mono text-xs">PRO</code>, and
              3,000+ req/60s on{" "}
              <code className="font-mono text-xs">ENTERPRISE</code>). Excess
              calls receive{" "}
              <code className="font-mono text-xs text-state-error">
                429 Too Many Requests
              </code>{" "}
              with{" "}
              <code className="font-mono text-xs text-text-primary">
                Retry-After
              </code>{" "}
              headers in RFC 9457{" "}
              <code className="font-mono text-xs text-text-primary">
                application/problem+json
              </code>{" "}
              format.
            </p>
          </section>

          <section className="flex flex-col gap-2.5">
            <h2 className="font-sans text-[18px] font-semibold text-text-primary sm:text-[20px]">
              4. Delivery semantics &amp; consumer idempotency
            </h2>
            <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
              KestrelMQ guarantees{" "}
              <strong className="font-semibold text-text-primary">
                at-least-once
              </strong>{" "}
              delivery for accepted events (`202 Accepted`). Because upstream
              network timeouts after HTTP dispatch can trigger retries, your
              downstream webhook consumers should verify{" "}
              <code className="font-mono text-xs text-text-primary">
                X-KestrelMQ-Signature
              </code>{" "}
              and deduplicate by delivery ID.
            </p>
          </section>

          <section className="flex flex-col gap-2.5">
            <h2 className="font-sans text-[18px] font-semibold text-text-primary sm:text-[20px]">
              5. Early access, SLA &amp; termination
            </h2>
            <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
              Managed Pro and Enterprise workspaces during Early Access may
              evolve quota thresholds with 30 days&apos; prior notice. Dedicated
              uptime SLAs apply only under signed Enterprise agreements. You may
              close your workspace and export configuration schemas at any time.
            </p>
          </section>
        </TabsContent>

        {/* TAB 3: SECURITY & DATA RETENTION */}
        <TabsContent value="security" className="flex flex-col gap-7">
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <Lock className="size-4 text-accent-primary" />
              <h2 className="font-sans text-[18px] font-semibold text-text-primary sm:text-[20px]">
                1. Credential vault encryption (AES-256-GCM)
              </h2>
            </div>
            <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
              Every outbound adapter secret (webhook signing keys, Mailgun API
              keys, SMTP credentials, Telegram bot tokens) and every inbound
              HMAC verification secret is encrypted before PostgreSQL storage
              using{" "}
              <code className="font-mono text-xs text-text-primary">
                AES-256-GCM
              </code>{" "}
              authenticated encryption with a unique 96-bit initialization
              vector (IV) and 128-bit authentication tag per record. Secrets are
              decrypted exclusively in isolated BullMQ worker memory for the
              duration of a single dispatch.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[11px] text-text-secondary">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-dot-ok"
                />
                AES-256-GCM (96-bit IV + 128-bit Tag)
              </span>
              <span className="inline-flex items-center rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[11px] text-text-secondary">
                SHA-256 API Key Digests
              </span>
              <span className="inline-flex items-center rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[11px] text-text-secondary">
                Argon2id Passwords
              </span>
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="font-sans text-[18px] font-semibold text-text-primary sm:text-[20px]">
              2. Recursive PII &amp; secret masking
            </h2>
            <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
              Before any{" "}
              <code className="font-mono text-xs text-text-primary">
                delivery_attempts
              </code>{" "}
              snapshot or structured application log is persisted, KestrelMQ
              traverses headers, nested objects, and arrays to replace keys
              matching{" "}
              <code className="font-mono text-xs text-text-primary">
                authorization
              </code>
              ,{" "}
              <code className="font-mono text-xs text-text-primary">
                password
              </code>
              ,{" "}
              <code className="font-mono text-xs text-text-primary">token</code>
              ,{" "}
              <code className="font-mono text-xs text-text-primary">
                secret
              </code>
              ,{" "}
              <code className="font-mono text-xs text-text-primary">
                apiKey
              </code>
              , and{" "}
              <code className="font-mono text-xs text-text-primary">card</code>{" "}
              with{" "}
              <code className="rounded-[3px] bg-state-error-bg px-1 py-0.5 font-mono text-xs text-state-error">
                &quot;[REDACTED]&quot;
              </code>
              :
            </p>
            <MaskedJsonViewer
              title="delivery_attempts[0].request_snapshot"
              maskedNote="recursive PII & secret masking"
              data={MASKED_AUDIT_SAMPLE}
            />
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="font-sans text-[18px] font-semibold text-text-primary sm:text-[20px]">
              3. Data retention schedule (7 / 30 / 90 days)
            </h2>
            <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
              A background cleanup worker prunes{" "}
              <code className="font-mono text-xs text-text-primary">
                delivery_attempts
              </code>{" "}
              payload and response snapshots daily based on the workspace&apos;s
              tier (`7`, `30`, or `90` days). Self-hosted operators can override
              each window via environment variables. Workspace deletion cascades
              across all events, deliveries, and DLQ jobs within 30 days.
            </p>

            <div className="overflow-hidden rounded-[8px] border border-border bg-bg-card">
              <Table>
                <TableHeader>
                  <TableRow className="border-border bg-bg-elevated hover:bg-bg-elevated">
                    <TableHead className="px-4 font-mono text-[10px] tracking-[0.08em] text-text-muted uppercase">
                      PLAN
                    </TableHead>
                    <TableHead className="font-mono text-[10px] tracking-[0.08em] text-text-muted uppercase">
                      AUDIT RETENTION
                    </TableHead>
                    <TableHead className="font-mono text-[10px] tracking-[0.08em] text-text-muted uppercase">
                      RATE LIMIT
                    </TableHead>
                    <TableHead className="hidden px-4 font-mono text-[10px] tracking-[0.08em] text-text-muted uppercase sm:table-cell">
                      DEPLOYMENT
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {RETENTION_ROWS.map((row) => (
                    <TableRow
                      key={row.plan}
                      className="border-border hover:bg-bg-hover/50"
                    >
                      <TableCell className="px-4 py-3">
                        <StatusBadge status={row.plan} size="sm" />
                      </TableCell>
                      <TableCell className="py-3 font-mono text-xs font-semibold text-text-primary">
                        {row.retention}
                      </TableCell>
                      <TableCell className="py-3 font-mono text-xs text-text-secondary">
                        {row.quota}
                      </TableCell>
                      <TableCell className="hidden px-4 py-3 font-sans text-xs text-text-muted sm:table-cell">
                        {row.selfHosted}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>
        </TabsContent>
      </Tabs>

      {/* Contact Box */}
      <div className="flex flex-col justify-between gap-4 rounded-[10px] border border-border bg-bg-card p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <Mail className="mt-0.5 size-4 shrink-0 text-accent-primary" />
          <div className="flex flex-col gap-1">
            <h3 className="font-sans text-[14px] font-semibold text-text-primary">
              Questions about this policy?
            </h3>
            <p className="font-sans text-[13px] text-text-secondary">
              privacy@kestrelmq.io · or open an issue on GitHub for self-hosted
              questions.
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          nativeButton={false}
          render={<a href="mailto:privacy@kestrelmq.io" />}
          className="h-9 shrink-0 rounded-[7px] border-border bg-bg-elevated px-4 font-sans text-[13px] font-semibold text-text-primary hover:bg-bg-hover"
        >
          Contact us
        </Button>
      </div>

      {/* Related Legal Documents Quick Switchers */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {meta.related.map((rel) => (
          <button
            key={rel.value}
            type="button"
            onClick={() => handleTabChange(rel.value)}
            className="flex flex-col items-start gap-1 rounded-[8px] border border-border bg-bg-card p-4 text-left transition-colors hover:bg-bg-hover outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="font-sans text-[13.5px] font-semibold text-text-primary">
              {rel.title}
            </span>
            <span className="font-sans text-[12.5px] text-text-muted">
              {rel.desc}
            </span>
          </button>
        ))}
      </div>
    </article>
  );
}
