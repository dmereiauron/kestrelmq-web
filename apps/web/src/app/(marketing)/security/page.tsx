import type { Metadata } from "next";
import {
  AlertTriangle,
  ArrowUpRight,
  FileKey2,
  GlobeLock,
  KeyRound,
  Lock,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";

import { Button } from "@kestrelmq/ui/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@kestrelmq/ui/components/ui/table";
import { MaskedJsonViewer, StatusBadge } from "@kestrelmq/ui/components/kestrel";
import { siteConfig } from "@kestrelmq/ui/config/site";
import {
  RelatedTrustPages,
  TrustNavStrip,
} from "@/components/marketing/trust-nav";
import { PUBLIC_SITE_URL } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "Security Architecture — KestrelMQ",
  description:
    "KestrelMQ security architecture: AES-256-GCM credential encryption, HMAC-SHA256 webhook signatures, DNS-level SSRF protection with socket IP pinning, multi-tenant isolation, and vulnerability disclosure.",
  alternates: {
    canonical: `${PUBLIC_SITE_URL}/security`,
  },
};

const MASKED_AUDIT_SAMPLE = {
  event: "order.paid",
  headers: {
    "content-type": "application/json",
    authorization: "[REDACTED]",
    "x-api-key": "[REDACTED]",
    "x-kestrelmq-timestamp": "1764363092",
    "x-kestrelmq-signature":
      "v1=9c4e2b8f01d7a63e54b109c8a72f6d41e80b3c529a14f7d603e8b2c1a490f512",
  },
  payload: {
    orderId: "ord_9001",
    customerEmail: "ops@example.com",
    privateKey: "[REDACTED]",
    clientSecret: "[REDACTED]",
  },
};

const SSRF_BLOCKED_RANGES = [
  {
    cidr: "127.0.0.0/8, ::1/128",
    scope: "Loopback",
    purpose: "Prevents probing co-located API, Redis, or PostgreSQL sockets",
  },
  {
    cidr: "10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16",
    scope: "RFC 1918 Private",
    purpose: "Blocks internal VPC, Kubernetes pod, and service-mesh traffic",
  },
  {
    cidr: "169.254.0.0/16, fe80::/10",
    scope: "Link-Local & Cloud IMDS",
    purpose:
      "Blocks AWS/GCP/Azure instance metadata endpoints (169.254.169.254)",
  },
  {
    cidr: "100.64.0.0/10, fc00::/7",
    scope: "CGNAT & Unique Local",
    purpose: "Blocks shared carrier/tailnet ranges and IPv6 ULA subnets",
  },
  {
    cidr: "0.0.0.0/8, ::ffff:0:0/96, 224.0.0.0/4",
    scope: "Unspecified, Mapped & Multicast",
    purpose:
      "Normalizes IPv4-mapped IPv6 addresses before CIDR evaluation",
  },
] as const;

export default function SecurityPage() {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 pt-10 pb-16 sm:px-8 md:pt-14 md:pb-20 lg:px-12 lg:pt-16 lg:pb-24">
      <article className="mx-auto flex w-full max-w-[860px] flex-col gap-8">
        <TrustNavStrip current="security" />

        {/* Header */}
        <header className="flex flex-col gap-3.5">
          <span className="font-mono text-[11px] tracking-[0.08em] text-accent-primary uppercase sm:text-[11.5px]">
            SECURITY ARCHITECTURE
          </span>
          <h1 className="font-sans text-[30px] leading-[1.15] font-bold tracking-[-0.03em] text-text-primary sm:text-[40px]">
            How KestrelMQ handles secrets, signatures, and untrusted URLs.
          </h1>
          <p className="font-sans text-[14.5px] leading-[1.65] text-text-secondary sm:text-[16px]">
            A webhook worker makes outbound HTTP requests to URLs supplied by
            users and API callers while holding third-party credentials in its
            database. Below are the exact controls KestrelMQ enforces on stored
            secrets, dual-secret HMAC rotation, outbound TCP sockets, and
            workspace isolation across both Cloud and MIT Self-Hosted.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-dot-ok"
              />
              AES-256-GCM Vault
            </span>
            <span className="inline-flex items-center rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
              HMAC-SHA256 Signatures
            </span>
            <span className="inline-flex items-center rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
              DNS + Socket IP Pinning
            </span>
            <span className="inline-flex items-center rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
              RFC 9700 Token Rotation
            </span>
          </div>
        </header>

        <div className="h-px w-full bg-border" />

        {/* 1. AES-256-GCM Secret Encryption & Zero-PII Redaction */}
        <section id="encryption" className="scroll-mt-20 flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-[7px] border border-border bg-bg-elevated text-accent-primary">
              <Lock className="size-4" />
            </div>
            <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[21px]">
              1. AES-256-GCM secret encryption &amp; credential hygiene
            </h2>
          </div>

          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            External provider credentials (custom webhook headers and signing
            overrides, Mailgun API keys, Telegram Bot tokens) and inbound
            gateway verification secrets never touch PostgreSQL in plaintext.
            Before persistence,{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              CryptoService.encryptDetached
            </code>{" "}
            seals each JSON payload using authenticated{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              AES-256-GCM
            </code>{" "}
            keyed by a 256-bit{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              ENCRYPTION_MASTER_KEY
            </code>
            , generating a fresh cryptographically random 96-bit (12-byte) IV
            and 128-bit (16-byte) GCM authentication tag stored in detached
            columns.
          </p>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5 rounded-[10px] border border-border bg-bg-card p-4">
              <div className="flex items-center gap-2">
                <FileKey2 className="size-3.5 text-accent-primary" />
                <span className="font-mono text-xs font-semibold text-text-primary">
                  Worker-Only Unsealing
                </span>
              </div>
              <p className="font-sans text-[12.5px] leading-[1.6] text-text-secondary">
                Ciphertexts are decrypted strictly in isolated BullMQ worker
                memory for a single dispatch and are never returned by{" "}
                <code className="font-mono text-[11px] text-text-primary">
                  GET /v1/integrations
                </code>
                .
              </p>
            </div>

            <div className="flex flex-col gap-1.5 rounded-[10px] border border-border bg-bg-card p-4">
              <div className="flex items-center gap-2">
                <KeyRound className="size-3.5 text-accent-primary" />
                <span className="font-mono text-xs font-semibold text-text-primary">
                  SHA-256 &amp; Argon2id
                </span>
              </div>
              <p className="font-sans text-[12.5px] leading-[1.6] text-text-secondary">
                Workspace{" "}
                <code className="font-mono text-[11px] text-text-primary">
                  kmq_live_
                </code>{" "}
                API keys are shown once and persisted solely as{" "}
                <code className="font-mono text-[11px] text-text-primary">
                  SHA-256
                </code>{" "}
                digests. Operator passwords use{" "}
                <code className="font-mono text-[11px] text-text-primary">
                  Argon2id
                </code>{" "}
                with dummy verification against timing enumeration.
              </p>
            </div>

            <div className="flex flex-col gap-1.5 rounded-[10px] border border-border bg-bg-card p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-3.5 text-accent-primary" />
                <span className="font-mono text-xs font-semibold text-text-primary">
                  Recursive Masking
                </span>
              </div>
              <p className="font-sans text-[12.5px] leading-[1.6] text-text-secondary">
                Audit snapshots and error logs recursively scrub{" "}
                <code className="font-mono text-[11px] text-text-primary">
                  authorization
                </code>
                ,{" "}
                <code className="font-mono text-[11px] text-text-primary">
                  secret
                </code>
                ,{" "}
                <code className="font-mono text-[11px] text-text-primary">
                  token
                </code>
                ,{" "}
                <code className="font-mono text-[11px] text-text-primary">
                  apiKey
                </code>
                ,{" "}
                <code className="font-mono text-[11px] text-text-primary">
                  privateKey
                </code>
                , and response PII before disk writes.
              </p>
            </div>
          </div>

          <MaskedJsonViewer
            title="delivery_attempts[0].request_snapshot"
            maskedNote="recursive secret & PII scrubbing"
            data={MASKED_AUDIT_SAMPLE}
          />
        </section>

        <div className="h-px w-full bg-border" />

        {/* 2. HMAC-SHA256 Webhook Signatures */}
        <section id="signatures" className="scroll-mt-20 flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-[7px] border border-border bg-bg-elevated text-accent-primary">
              <ShieldCheck className="size-4" />
            </div>
            <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[21px]">
              2. HMAC-SHA256 webhook signatures (outbound &amp; inbound)
            </h2>
          </div>

          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            Every outbound HTTP webhook carries a{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              whsec_
            </code>{" "}
            workspace signature (or a per-integration override). Workers compute{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              HMAC-SHA256(&quot;${"{timestamp}"}.${"{rawBody}"}&quot;, secret)
            </code>{" "}
            over the exact UTF-8 wire bytes at send time. When you rotate a
            secret via{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              POST /v1/workspaces/:id/rotate-secret
            </code>
            , KestrelMQ retains the previous key for{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              gracePeriodHours
            </code>{" "}
            (default 24h) and emits{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              X-KestrelMQ-Signature: v1=&lt;new_hex&gt;,v1=&lt;old_hex&gt;
            </code>{" "}
            so receivers verifying every <code className="font-mono text-xs text-text-primary">v1=</code>{" "}
            entry roll over without downtime.
          </p>

          <div className="overflow-hidden rounded-[10px] border border-border bg-bg-card">
            <div className="flex items-center justify-between border-b border-border bg-bg-elevated px-4 py-2.5">
              <span className="font-mono text-xs text-text-secondary">
                Outbound Webhook Headers · Protected Envelope
              </span>
              <span className="font-mono text-[11px] text-text-muted">
                300s replay window recommended
              </span>
            </div>
            <div className="overflow-x-auto p-4 sm:p-5">
              <pre className="font-mono text-xs leading-[1.7] text-text-secondary">
                <code>
                  <span className="text-accent-agent">Content-Type</span>
                  {": application/json\n"}
                  <span className="text-accent-agent">User-Agent</span>
                  {": KestrelMQ-Webhook/1.0\n"}
                  <span className="text-accent-agent">
                    X-KestrelMQ-Timestamp
                  </span>
                  {": "}
                  <span className="text-text-primary">1764363092</span>
                  {"\n"}
                  <span className="text-accent-agent">
                    X-KestrelMQ-Signature
                  </span>
                  {": "}
                  <span className="text-accent-primary">
                    v1=9c4e2b8f01d7a63e54b109c8a72f6d41e80b3c529a14f7d603e8b2c1a490f512
                  </span>
                </code>
              </pre>
            </div>
          </div>

          <p className="font-sans text-[13.5px] leading-[1.65] text-text-secondary">
            Custom integration headers cannot overwrite{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              X-KestrelMQ-Signature
            </code>{" "}
            or{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              X-KestrelMQ-Timestamp
            </code>
            . In the dashboard Delivery Inspector, the{" "}
            <strong className="font-semibold text-text-primary">
              Verify Signature
            </strong>{" "}
            tab generates ready-to-run Node.js, Python, and Go verification
            snippets for any recorded attempt, while the built-in Echo Sandbox (
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              /v1/sandbox/sink/:workspaceId
            </code>
            ) verifies signatures live without external request bins. On the
            ingress path, Inbound Gateways verify Stripe, Shopify, GitHub, and
            custom HMAC signatures using{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              crypto.timingSafeEqual
            </code>{" "}
            against the raw unparsed HTTP body buffer before any event enters
            PostgreSQL or BullMQ.
          </p>
        </section>

        <div className="h-px w-full bg-border" />

        {/* 3. DNS-Level SSRF Protection with Socket IP Pinning */}
        <section id="ssrf" className="scroll-mt-20 flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-[7px] border border-border bg-bg-elevated text-accent-primary">
              <GlobeLock className="size-4" />
            </div>
            <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[21px]">
              3. DNS-level SSRF protection with socket IP pinning
            </h2>
          </div>

          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            Because operators and API callers supply destination URLs (via
            integration endpoints,{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              targetOverride
            </code>
            , or{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              recipient.webhookUrl
            </code>
            ), naive URL string checks are vulnerable to DNS aliases and
            short-TTL{" "}
            <strong className="font-semibold text-text-primary">
              DNS rebinding (TOCTOU)
            </strong>{" "}
            attacks. KestrelMQ enforces a two-stage network guard on outbound
            webhook dispatches and live connectivity probes:
          </p>

          <ol className="flex flex-col gap-2.5 pl-5 font-sans text-[14px] leading-[1.7] text-text-secondary list-decimal marker:font-mono marker:text-accent-primary">
            <li>
              <strong className="font-semibold text-text-primary">
                Pre-flight DNS resolution &amp; CIDR policy check:
              </strong>{" "}
              Every{" "}
              <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
                A
              </code>{" "}
              and{" "}
              <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
                AAAA
              </code>{" "}
              record returned for the target hostname is normalized (including
              IPv4-mapped IPv6 forms) and checked against reserved, private,
              loopback, and cloud metadata subnets. If any resolved address
              falls inside a denied range, the dispatch is aborted before
              opening a socket.
            </li>
            <li>
              <strong className="font-semibold text-text-primary">
                Socket-level IP pinning:
              </strong>{" "}
              Instead of allowing the HTTP client to perform a second
              unvalidated OS DNS lookup during connection setup, the transport
              agent pins the TCP/TLS socket directly to the pre-validated IP
              address while preserving the original hostname for TLS{" "}
              <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
                SNI
              </code>{" "}
              certificate verification and the HTTP{" "}
              <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
                Host
              </code>{" "}
              header. Outbound requests enforce a strict{" "}
              <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
                10s
              </code>{" "}
              execution timeout.
            </li>
          </ol>

          <div className="overflow-hidden rounded-[10px] border border-border bg-bg-card">
            <Table>
              <TableHeader>
                <TableRow className="border-border bg-bg-elevated hover:bg-bg-elevated">
                  <TableHead className="px-4 font-mono text-[10px] tracking-[0.08em] text-text-muted uppercase">
                    BLOCKED CIDR RANGES
                  </TableHead>
                  <TableHead className="font-mono text-[10px] tracking-[0.08em] text-text-muted uppercase">
                    CLASSIFICATION
                  </TableHead>
                  <TableHead className="hidden px-4 font-mono text-[10px] tracking-[0.08em] text-text-muted uppercase md:table-cell">
                    PROTECTION GOAL
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {SSRF_BLOCKED_RANGES.map((row) => (
                  <TableRow
                    key={row.cidr}
                    className="border-border hover:bg-bg-hover/50"
                  >
                    <TableCell className="px-4 py-3 font-mono text-xs text-text-primary">
                      {row.cidr}
                    </TableCell>
                    <TableCell className="py-3 font-sans text-xs font-medium text-text-secondary">
                      {row.scope}
                    </TableCell>
                    <TableCell className="hidden px-4 py-3 font-sans text-xs text-text-muted md:table-cell">
                      {row.purpose}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>

        <div className="h-px w-full bg-border" />

        {/* 4. Multi-Tenant Workspace Isolation */}
        <section id="isolation" className="scroll-mt-20 flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-[7px] border border-border bg-bg-elevated text-accent-primary">
              <Users className="size-4" />
            </div>
            <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[21px]">
              4. Multi-tenant workspace isolation &amp; RBAC
            </h2>
          </div>

          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            Every domain entity in PostgreSQL — events, schemas, templates,
            integrations, routing rules, inbound sources, deliveries, and
            attempt logs — is strictly partitioned by{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              workspace_id
            </code>
            . Tenant context is resolved exclusively from cryptographic
            authentication material at the NestJS guard boundary:
          </p>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-2.5 rounded-[10px] border border-border bg-bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-sans text-[15px] font-semibold text-text-primary">
                  API Key Data-Plane Scope
                </h3>
                <span className="rounded-[5px] border border-border bg-bg-elevated px-2 py-0.5 font-mono text-[10px] text-text-secondary">
                  /v1/events · /mcp
                </span>
              </div>
              <p className="font-sans text-[13px] leading-[1.65] text-text-secondary">
                <code className="font-mono text-[11.5px] text-text-primary">
                  ApiKeyGuard
                </code>{" "}
                resolves{" "}
                <code className="font-mono text-[11.5px] text-text-primary">
                  workspaceId
                </code>{" "}
                directly from the{" "}
                <code className="font-mono text-[11.5px] text-text-primary">
                  SHA-256
                </code>{" "}
                hash of the presented{" "}
                <code className="font-mono text-[11.5px] text-text-primary">
                  kmq_live_
                </code>{" "}
                key — never from request bodies or MCP tool parameters, making
                cross-workspace prompt injection or IDOR impossible.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 rounded-[10px] border border-border bg-bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-sans text-[15px] font-semibold text-text-primary">
                  RBAC &amp; RFC 9700 Sessions
                </h3>
                <div className="flex items-center gap-1">
                  <StatusBadge status="OWNER" showDot={false} size="sm" />
                  <StatusBadge status="ADMIN" showDot={false} size="sm" />
                  <StatusBadge status="VIEWER" showDot={false} size="sm" />
                </div>
              </div>
              <p className="font-sans text-[13px] leading-[1.65] text-text-secondary">
                Control-plane endpoints verify{" "}
                <code className="font-mono text-[11.5px] text-text-primary">
                  workspace_members
                </code>{" "}
                role hierarchy alongside domain-separated JWTs. Refresh tokens
                rotate atomically via a Redis Lua script; replaying a rotated{" "}
                <code className="font-mono text-[11.5px] text-text-primary">
                  jti
                </code>{" "}
                immediately revokes the entire session family.
              </p>
            </div>
          </div>

          <p className="font-sans text-[13.5px] leading-[1.65] text-text-secondary">
            Per-workspace Redis sliding-window rate limits (
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              ratelimit:workspace:{"{workspaceId}"}
            </code>
            ), per-integration concurrency caps (
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              maxConcurrency
            </code>{" "}
            1..50), and global queue backpressure (
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              503 Service Unavailable
            </code>{" "}
            +{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              Retry-After
            </code>{" "}
            above{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              MAX_QUEUE_WAITING_JOBS
            </code>
            ) isolate noisy-neighbor bursts before database or Redis exhaustion.
            Every event and replay records{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              triggeredBy
            </code>{" "}
            (
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              api
            </code>
            ,{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              dashboard
            </code>
            , or{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              mcp
            </code>
            ), and a daily maintenance worker automatically purges expired{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              delivery_attempts
            </code>{" "}
            rows according to workspace retention policy (7 days on Free, 30
            days on Pro, or operator-defined on Self-Hosted).
          </p>
        </section>

        <div className="h-px w-full bg-border" />

        {/* 5. Vulnerability Disclosure Contact */}
        <section
          id="vulnerability-disclosure"
          className="scroll-mt-20 flex flex-col gap-4"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-[7px] border border-state-warn-border bg-state-warn-bg text-state-warn">
              <ShieldAlert className="size-4" />
            </div>
            <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[21px]">
              5. Responsible vulnerability disclosure
            </h2>
          </div>

          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            If you find a security vulnerability in the KestrelMQ core engine,{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              @kestrelmq/sdk
            </code>
            , the{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              kestrelmq
            </code>{" "}
            Python package, the MCP server, the dashboard, or KestrelMQ Cloud,{" "}
            <strong className="font-semibold text-text-primary">
              please report it privately rather than opening a public GitHub
              issue
            </strong>
            .
          </p>

          <div className="flex flex-col gap-4 rounded-[10px] border border-border bg-bg-card p-5 sm:p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[10.5px] tracking-[0.06em] text-text-muted uppercase">
                  ACKNOWLEDGMENT SLA
                </span>
                <span className="font-sans text-sm font-semibold text-text-primary">
                  Within 48 hours
                </span>
                <span className="font-sans text-xs text-text-secondary">
                  Initial confirmation of receipt
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[10.5px] tracking-[0.06em] text-text-muted uppercase">
                  TRIAGE &amp; SEVERITY
                </span>
                <span className="font-sans text-sm font-semibold text-text-primary">
                  Within 5 business days
                </span>
                <span className="font-sans text-xs text-text-secondary">
                  Reproduction &amp; remediation timeline
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[10.5px] tracking-[0.06em] text-text-muted uppercase">
                  SAFE HARBOR
                </span>
                <span className="font-sans text-sm font-semibold text-text-primary">
                  Good-faith research
                </span>
                <span className="font-sans text-xs text-text-secondary">
                  Test against your own workspaces only
                </span>
              </div>
            </div>

            <div className="h-px w-full bg-border" />

            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent-primary" />
                <div className="flex flex-col gap-1">
                  <span className="font-sans text-[14px] font-semibold text-text-primary">
                    Report a vulnerability
                  </span>
                  <span className="font-sans text-[13px] text-text-secondary">
                    Email{" "}
                    <a
                      href="mailto:security@kestrelmq.dev"
                      className="font-mono text-xs text-accent-primary underline-offset-4 hover:underline"
                    >
                      security@kestrelmq.dev
                    </a>{" "}
                    with reproduction steps and affected versions, or open a
                    private GitHub Security Advisory.
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                <Button
                  nativeButton={false}
                  render={<a href="mailto:security@kestrelmq.dev" />}
                  className="h-9 gap-1.5 rounded-[7px] bg-accent-primary px-3.5 font-sans text-[12.5px] font-semibold text-[#09090B] hover:bg-accent-primary-hover"
                >
                  <Mail className="size-3.5" />
                  <span>security@kestrelmq.dev</span>
                </Button>
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={
                    <a
                      href={`${siteConfig.coreRepoUrl}/security/advisories`}
                      target="_blank"
                      rel="noopener noreferrer"
                    />
                  }
                  className="h-9 gap-1.5 rounded-[7px] border-border bg-bg-elevated px-3.5 font-sans text-[12.5px] font-semibold text-text-primary hover:bg-bg-hover"
                >
                  <span>GitHub Advisory</span>
                  <ArrowUpRight className="size-3.5 text-text-muted" />
                </Button>
              </div>
            </div>
          </div>
        </section>

        <RelatedTrustPages current="security" />
      </article>
    </div>
  );
}
