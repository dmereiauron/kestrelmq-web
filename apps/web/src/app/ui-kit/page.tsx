"use client";

import * as React from "react";
import {
  Activity,
  Ban,
  Bot,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  CircleCheck,
  Code,
  Copy,
  DatabaseZap,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Link as LinkIcon,
  ListTree,
  Lock,
  Mail,
  Pause,
  Play,
  RotateCcw,
  Search,
  Send,
  Timer,
  TriangleAlert,
  Webhook,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@kestrelmq/ui/components/ui/badge";
import { Button } from "@kestrelmq/ui/components/ui/button";
import { Card, CardContent } from "@kestrelmq/ui/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@kestrelmq/ui/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@kestrelmq/ui/components/ui/dropdown-menu";
import { Input } from "@kestrelmq/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@kestrelmq/ui/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@kestrelmq/ui/components/ui/sheet";
import { Switch } from "@kestrelmq/ui/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@kestrelmq/ui/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@kestrelmq/ui/components/ui/tabs";

import {
  AttemptTimeline,
  ChannelBadge,
  EmptyStateCard,
  MaskedJsonViewer,
  ProblemDetailsBanner,
  StatusBadge,
  type DeliveryAttemptItem,
} from "@kestrelmq/ui/components/kestrel";

/* -------------------------------------------------------------------------- */
/* Demo Fixtures matching @design/kestrelmq-design-system.pen                 */
/* -------------------------------------------------------------------------- */

const SURFACE_SWATCHES = [
  {
    name: "Primary Background",
    hex: "#09090B",
    token: "--bg-base",
    usage: "App canvas, page shell",
    swatchClass: "bg-bg-base",
  },
  {
    name: "Elevated Surface",
    hex: "#111114 / #101012",
    token: "--bg-elevated / --bg-card",
    usage: "Cards, sidebar, dialogs",
    swatchClass: "bg-bg-elevated",
  },
  {
    name: "Interactive / Code",
    hex: "#18181B",
    token: "--bg-hover",
    usage: "Hover rows, code blocks",
    swatchClass: "bg-bg-hover",
  },
  {
    name: "Subtle Border",
    hex: "#27272A / #242429",
    token: "--border",
    usage: "Dividers, card outlines",
    swatchClass: "bg-border",
  },
  {
    name: "Focus Ring",
    hex: "#3F3F46",
    token: "--ring",
    usage: "Keyboard focus, active input",
    swatchClass: "bg-ring",
  },
];

const BRAND_SWATCHES = [
  {
    name: "Kestrel Electric Amber",
    hex: "#F59E0B",
    token: "--accent-primary",
    usage: "Primary actions, active nav, retry state",
    swatchClass: "bg-accent-primary",
  },
  {
    name: "MCP Cyan",
    hex: "#38BDF8",
    token: "--accent-agent",
    usage: "MCP tools, AI agents, streaming HTTP",
    swatchClass: "bg-accent-agent",
  },
  {
    name: "Text Primary",
    hex: "#FAFAFA",
    token: "--text-primary",
    usage: "Headings, table values",
    swatchClass: "bg-text-primary",
  },
  {
    name: "Text Secondary",
    hex: "#A1A1AA",
    token: "--text-secondary",
    usage: "Body copy, labels",
    swatchClass: "bg-text-secondary",
  },
  {
    name: "Text Muted",
    hex: "#71717A",
    token: "--text-muted",
    usage: "Captions, placeholder, disabled",
    swatchClass: "bg-text-muted",
  },
];

const SEMANTIC_SWATCHES = [
  {
    name: "DELIVERED / ACTIVE / 200 OK",
    hex: "#10B981",
    token: "--state-success",
    usage: "tint #064E3B/30",
    chipClass: "bg-state-success-bg text-state-success",
    sample: "DELIVERED",
  },
  {
    name: "PENDING / RETRYING / PAUSED",
    hex: "#F59E0B",
    token: "--state-warn",
    usage: "tint #78350F/30",
    chipClass: "bg-state-warn-bg text-state-warn",
    sample: "RETRYING (2/5)",
  },
  {
    name: "FAILED / DLQ / 4xx–5xx",
    hex: "#F43F5E",
    token: "--state-error",
    usage: "tint #881337/30",
    chipClass: "bg-state-error-bg text-state-error",
    sample: "FAILED",
  },
  {
    name: "CANCELED / DISABLED",
    hex: "#71717A",
    token: "--state-neutral",
    usage: "tint #27272A/50",
    chipClass: "bg-state-neutral-bg text-state-neutral",
    sample: "CANCELED",
  },
];

const MASKED_PAYLOAD_SAMPLE = {
  event: "order.paid",
  payload: {
    orderId: "ord_9001",
    amount: 149.99,
    card: "[REDACTED]",
    apiKey: "[REDACTED]",
  },
  idempotencyKey: "order-paid-ord_9001",
};

const TIMELINE_ATTEMPTS: DeliveryAttemptItem[] = [
  {
    attemptNumber: 1,
    state: "error",
    statusLabel: "503 Service Unavailable",
    duration: "10,004 ms",
    backoffLabel: "next in 10s",
    note: "ECONNRESET · transient",
    requestPayload: {
      event: "order.paid",
      amount: 149.99,
      authorization: "[REDACTED]",
    },
    response: {
      error: "service unavailable",
      upstream: "edge-eu-central-1",
    },
  },
  {
    attemptNumber: 2,
    state: "error",
    statusLabel: "429 Too Many Requests",
    duration: "312 ms",
    backoffLabel: "next in 1m",
    note: "Retry-After: 44",
    requestPayload: {
      event: "order.paid",
      amount: 149.99,
      authorization: "[REDACTED]",
    },
    response: {
      error: "rate limit exceeded",
      retryAfter: 44,
    },
  },
  {
    attemptNumber: 3,
    state: "error",
    statusLabel: "500 Internal Server Error",
    duration: "1,284 ms",
    backoffLabel: "next in 5m",
    note: "upstream error",
    requestPayload: {
      event: "order.paid",
      amount: 149.99,
      authorization: "[REDACTED]",
    },
    response: {
      error: "upstream timeout",
      trace: "[REDACTED]",
    },
  },
  {
    attemptNumber: 4,
    state: "pending",
    statusLabel: "PENDING",
    duration: "—",
    backoffLabel: "scheduled +30m",
    note: "jitter ±10%",
  },
  {
    attemptNumber: 5,
    state: "idle",
    statusLabel: "NOT RUN",
    duration: "—",
    backoffLabel: "final · then DLQ",
    note: "max attempts",
  },
];

const SAMPLE_DELIVERIES = [
  {
    id: "9bafef5c-41d2…",
    event: "order.paid",
    status: "DELIVERED" as const,
    attempt: undefined,
    channelIcon: Webhook,
    target: "https://api.acme.com/hooks",
    attemptsText: "1 / 5",
    latency: "9.4 ms",
    latencyClass: "text-state-success",
  },
  {
    id: "3c71aa20-9f18…",
    event: "order.refunded",
    status: "RETRYING" as const,
    attempt: 2,
    channelIcon: Mail,
    target: "ops@acme.com",
    attemptsText: "2 / 5",
    latency: "1,284 ms",
    latencyClass: "text-state-warn",
  },
  {
    id: "a0d9e41b-72cc…",
    event: "invoice.failed",
    status: "FAILED" as const,
    attempt: undefined,
    channelIcon: Send,
    target: "chat_id: 884512003",
    attemptsText: "5 / 5",
    latency: "10,004 ms",
    latencyClass: "text-state-error",
  },
  {
    id: "5e2b7d93-01af…",
    event: "user.invited",
    status: "CANCELED" as const,
    attempt: undefined,
    channelIcon: Webhook,
    target: "https://hooks.acme.dev/mq",
    attemptsText: "0 / 5",
    latency: "—",
    latencyClass: "text-state-neutral",
  },
];

/* -------------------------------------------------------------------------- */
/* Section Helpers                                                            */
/* -------------------------------------------------------------------------- */

function SectionHeader({
  kicker,
  title,
  description,
}: {
  kicker: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <span className="font-mono text-xs tracking-[1.6px] text-accent-primary uppercase">
        {kicker}
      </span>
      <h2 className="font-sans text-3xl font-bold tracking-[-0.02em] text-text-primary sm:text-4xl">
        {title}
      </h2>
      <p className="max-w-3xl font-sans text-sm leading-[1.6] text-text-secondary">
        {description}
      </p>
    </div>
  );
}

function GroupDivider({
  label,
  note,
  noteRight = false,
}: {
  label: string;
  note?: string;
  noteRight?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <h3 className="font-sans text-base font-semibold text-text-primary">
        {label}
      </h3>
      {!noteRight && note && (
        <span className="font-mono text-[11px] text-text-muted">{note}</span>
      )}
      <div className="h-px flex-1 bg-border" />
      {noteRight && note && (
        <span className="font-mono text-[11px] text-text-muted">{note}</span>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* /ui-kit Page                                                               */
/* -------------------------------------------------------------------------- */

export default function UiKitShowcasePage() {
  const [secretRevealed, setSecretRevealed] = React.useState(false);
  const [sourcePaused, setSourcePaused] = React.useState(false);
  const [confirmKeyName, setConfirmKeyName] = React.useState(
    "Production Checkout Service"
  );

  return (
    <main className="min-h-screen bg-bg-base text-text-primary">
      {/* Top sticky bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-bg-base/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 py-3.5 sm:px-12">
          <div className="flex items-center gap-3">
            <div className="flex size-7 items-center justify-center rounded-[6px] border border-border bg-bg-card font-mono text-xs font-semibold text-accent-primary">
              K
            </div>
            <span className="font-sans text-sm font-semibold text-text-primary">
              KestrelMQ Design System
            </span>
            <Badge
              variant="outline"
              className="rounded-[6px] border-border bg-bg-card font-mono text-[11px] text-text-muted"
            >
              base-nova · Tailwind v4
            </Badge>
          </div>

          <nav className="flex flex-wrap items-center gap-4 font-mono text-xs text-text-secondary">
            <a href="#base" className="hover:text-accent-primary">
              00 Base
            </a>
            <a href="#colors" className="hover:text-accent-primary">
              01 Colors
            </a>
            <a href="#typography" className="hover:text-accent-primary">
              02 Typography
            </a>
            <a href="#badges" className="hover:text-accent-primary">
              03 Badges
            </a>
            <a href="#components" className="hover:text-accent-primary">
              04 Components
            </a>
          </nav>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px] flex-col gap-16 px-6 py-12 sm:px-12 sm:py-16">
        {/* ================================================================ */}
        {/* 00 Base Components                                               */}
        {/* ================================================================ */}
        <section
          id="base"
          className="flex flex-wrap items-center gap-10 rounded-[8px] border border-border bg-bg-card p-8 sm:p-10"
        >
          <div className="w-44 shrink-0">
            <p className="font-mono text-[11px] tracking-[1.4px] text-accent-primary uppercase">
              00 BASE ATOMS
            </p>
            <p className="mt-1.5 font-sans text-[13px] leading-[1.6] text-text-muted">
              Base atoms reused across the kit
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div className="flex flex-col gap-2">
              <span className="font-mono text-[10px] text-text-muted">
                StatusBadge atom
              </span>
              <StatusBadge status="DELIVERED" />
            </div>

            <div className="flex flex-col gap-2">
              <span className="font-mono text-[10px] text-text-muted">
                ChannelBadge atom
              </span>
              <ChannelBadge channel="WEBHOOK" />
            </div>

            <div className="flex flex-col gap-2">
              <span className="font-mono text-[10px] text-text-muted">
                shadcn Badge primitive
              </span>
              <div className="flex items-center gap-2">
                <Badge>Primary</Badge>
                <Badge variant="secondary">Secondary</Badge>
                <Badge variant="outline">Outline</Badge>
                <Badge variant="destructive">Destructive</Badge>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 01 Color Tokens                                                  */}
        {/* ================================================================ */}
        <section
          id="colors"
          className="flex flex-col gap-12 rounded-[8px] border border-border-subtle bg-bg-base p-6 sm:p-12"
        >
          <SectionHeader
            kicker="KESTRELMQ · DESIGN SYSTEM · 01"
            title="Color Tokens & Surface Hierarchy"
            description="A dark-first palette built for operational dashboards: near-black surfaces, one electric amber accent for action, cyan reserved for MCP / AI agent surfaces, and four semantic states mapped 1:1 to the delivery status enums."
          />

          {/* Canvas & Surfaces */}
          <div className="flex flex-col gap-5">
            <GroupDivider label="Canvas & Surfaces" note="dark-only" noteRight />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {SURFACE_SWATCHES.map((item) => (
                <div key={item.name} className="flex flex-col gap-3">
                  <div
                    className={`h-[92px] w-full rounded-[8px] border border-border ${item.swatchClass}`}
                  />
                  <div className="flex flex-col gap-1">
                    <span className="font-sans text-[13px] font-semibold text-text-primary">
                      {item.name}
                    </span>
                    <span className="font-mono text-xs text-text-secondary">
                      {item.hex}
                    </span>
                    <span className="font-mono text-[11px] text-text-muted">
                      {item.token}
                    </span>
                    <span className="font-sans text-[11px] text-text-muted">
                      {item.usage}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Brand & Accent */}
          <div className="flex flex-col gap-5">
            <GroupDivider
              label="Brand & Accent"
              note="2 accents only"
              noteRight
            />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {BRAND_SWATCHES.map((item) => (
                <div key={item.name} className="flex flex-col gap-3">
                  <div
                    className={`h-[92px] w-full rounded-[8px] border border-border ${item.swatchClass}`}
                  />
                  <div className="flex flex-col gap-1">
                    <span className="font-sans text-[13px] font-semibold text-text-primary">
                      {item.name}
                    </span>
                    <span className="font-mono text-xs text-text-secondary">
                      {item.hex}
                    </span>
                    <span className="font-mono text-[11px] text-text-muted">
                      {item.token}
                    </span>
                    <span className="font-sans text-[11px] text-text-muted">
                      {item.usage}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Semantic Delivery & System States */}
          <div className="flex flex-col gap-5">
            <GroupDivider
              label="Semantic Delivery & System States"
              note="maps to deliveries.status"
              noteRight
            />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {SEMANTIC_SWATCHES.map((item) => (
                <div key={item.name} className="flex flex-col gap-3">
                  <div
                    className={`flex h-[92px] w-full items-center justify-center rounded-[8px] border border-border font-mono text-xs ${item.chipClass}`}
                  >
                    {item.sample}
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-sans text-[13px] font-semibold text-text-primary">
                      {item.name}
                    </span>
                    <span className="font-mono text-xs text-text-secondary">
                      {item.hex}
                    </span>
                    <span className="font-mono text-[11px] text-text-muted">
                      {item.token}
                    </span>
                    <span className="font-sans text-[11px] text-text-muted">
                      {item.usage}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 02 Typography & Code                                             */}
        {/* ================================================================ */}
        <section
          id="typography"
          className="flex flex-col gap-12 rounded-[8px] border border-border-subtle bg-bg-base p-6 sm:p-12"
        >
          <SectionHeader
            kicker="FOUNDATIONS · 02"
            title="Typography Scale & Code Formatting"
            description="Geist carries the interface. JetBrains Mono (tabular-nums, ligatures off) carries every value an operator copies, greps or pastes into a terminal: event names, UUIDs, API key prefixes, signature headers, latencies and JSON payloads."
          />

          {/* UI Sans */}
          <div className="flex flex-col gap-6">
            <GroupDivider
              label="UI Sans — Geist"
              note="-webkit-font-smoothing: antialiased"
            />

            <div className="divide-y divide-border-subtle">
              <div className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:gap-8">
                <div className="w-56 shrink-0">
                  <p className="font-sans text-[13px] font-semibold text-text-primary">
                    Display H1
                  </p>
                  <p className="font-mono text-[11px] text-text-muted">
                    36 / Bold / -0.02em
                  </p>
                </div>
                <p className="font-sans text-4xl font-bold tracking-[-0.02em] text-text-primary">
                  Guaranteed webhook delivery
                </p>
              </div>

              <div className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:gap-8">
                <div className="w-56 shrink-0">
                  <p className="font-sans text-[13px] font-semibold text-text-primary">
                    Page Title H2
                  </p>
                  <p className="font-mono text-[11px] text-text-muted">
                    24 / SemiBold / -0.01em
                  </p>
                </div>
                <p className="font-sans text-2xl font-semibold tracking-[-0.01em] text-text-primary">
                  Deliveries · Acme Commerce
                </p>
              </div>

              <div className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:gap-8">
                <div className="w-56 shrink-0">
                  <p className="font-sans text-[13px] font-semibold text-text-primary">
                    Section Header H3
                  </p>
                  <p className="font-mono text-[11px] text-text-muted">
                    16 / SemiBold
                  </p>
                </div>
                <p className="font-sans text-base font-semibold text-text-primary">
                  Routing Rules &amp; Schemas
                </p>
              </div>

              <div className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:gap-8">
                <div className="w-56 shrink-0">
                  <p className="font-sans text-[13px] font-semibold text-text-primary">
                    Body
                  </p>
                  <p className="font-mono text-[11px] text-text-muted">
                    14 / Regular / 1.6
                  </p>
                </div>
                <p className="font-sans text-sm leading-[1.6] text-text-secondary">
                  Events are persisted and enqueued in under 10 ms, then
                  delivered by isolated workers.
                </p>
              </div>

              <div className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:gap-8">
                <div className="w-56 shrink-0">
                  <p className="font-sans text-[13px] font-semibold text-text-primary">
                    Muted Caption
                  </p>
                  <p className="font-mono text-[11px] text-text-muted">
                    12 / Regular
                  </p>
                </div>
                <p className="font-sans text-xs text-text-muted">
                  Cached for 60s · last refreshed 42 seconds ago
                </p>
              </div>
            </div>
          </div>

          {/* Monospace + MaskedJsonViewer */}
          <div className="flex flex-col gap-6">
            <GroupDivider
              label="Monospace — JetBrains Mono"
              note="tabular-nums, font-variant-ligatures: none"
            />

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-2 rounded-[8px] border border-border bg-bg-card p-4">
                  <span className="font-sans text-[11px] tracking-[0.4px] text-text-muted">
                    Event name
                  </span>
                  <span className="font-mono text-sm text-accent-primary">
                    order.paid
                  </span>
                </div>
                <div className="flex flex-col gap-2 rounded-[8px] border border-border bg-bg-card p-4">
                  <span className="font-sans text-[11px] tracking-[0.4px] text-text-muted">
                    Wildcard pattern
                  </span>
                  <span className="font-mono text-sm text-accent-primary">
                    order.*
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-2 rounded-[8px] border border-border bg-bg-card p-4">
                  <span className="font-sans text-[11px] tracking-[0.4px] text-text-muted">
                    Delivery UUID
                  </span>
                  <span className="font-mono text-sm text-text-primary">
                    9bafef5c-41d2-4e07-…
                  </span>
                </div>
                <div className="flex flex-col gap-2 rounded-[8px] border border-border bg-bg-card p-4">
                  <span className="font-sans text-[11px] tracking-[0.4px] text-text-muted">
                    API key prefix
                  </span>
                  <span className="font-mono text-sm text-accent-agent">
                    kmq_live_7f3b…a19c
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-2 rounded-[8px] border border-border bg-bg-card p-4">
                  <span className="font-sans text-[11px] tracking-[0.4px] text-text-muted">
                    HMAC header
                  </span>
                  <span className="font-mono text-sm text-accent-agent">
                    X-KestrelMQ-Signature
                  </span>
                </div>
                <div className="flex flex-col gap-2 rounded-[8px] border border-border bg-bg-card p-4">
                  <span className="font-sans text-[11px] tracking-[0.4px] text-text-muted">
                    Latency pill (tabular-nums)
                  </span>
                  <span className="font-mono text-sm text-state-success">
                    9.4 ms · 10,004 ms
                  </span>
                </div>
              </div>
            </div>

            {/* Domain Component: MaskedJsonViewer */}
            <MaskedJsonViewer
              title="delivery_attempts[0].request_payload"
              maskedNote="sensitive keys masked"
              data={MASKED_PAYLOAD_SAMPLE}
            />
          </div>
        </section>

        {/* ================================================================ */}
        {/* 03 Badges & Status Pills                                         */}
        {/* ================================================================ */}
        <section
          id="badges"
          className="flex flex-col gap-10 rounded-[8px] border border-border-subtle bg-bg-base p-6 sm:p-12"
        >
          <SectionHeader
            kicker="COMPONENTS · 03"
            title="Domain Badges & Status Pills"
            description="Every badge maps to a real enum in the schema — deliveries.status, integrations.channel, inbound_sources.provider_type, event_schemas.validation_mode and workspaces.plan — so the UI never invents a state the backend cannot produce."
          />

          {/* Delivery Status */}
          <div className="flex flex-col gap-5">
            <GroupDivider label="Delivery Status" note="deliveries.status" />
            <div className="flex flex-wrap items-center gap-3.5">
              <StatusBadge status="PENDING" />
              <StatusBadge status="SCHEDULED" />
              <StatusBadge status="RETRYING" attempt={2} maxAttempts={5} />
              <StatusBadge status="DELIVERED" />
              <StatusBadge status="FAILED" />
              <StatusBadge status="DLQ" />
              <StatusBadge status="CANCELED" />
              <StatusBadge status="PAUSED" />
            </div>
          </div>

          {/* Channel & Provider */}
          <div className="flex flex-col gap-5">
            <GroupDivider
              label="Channel & Provider"
              note="integrations.channel + provider"
            />
            <div className="flex flex-wrap items-center gap-3.5">
              <ChannelBadge channel="WEBHOOK" />
              <ChannelBadge channel="EMAIL" />
              <ChannelBadge channel="TELEGRAM" />
              <ChannelBadge channel="MCP" />
            </div>
          </div>

          {/* Inbound Sources */}
          <div className="flex flex-col gap-5">
            <GroupDivider
              label="Inbound Sources"
              note="inbound_sources.provider_type + is_paused"
            />
            <div className="flex flex-wrap items-center gap-3.5">
              <ChannelBadge channel="STRIPE" />
              <ChannelBadge channel="SHOPIFY" />
              <ChannelBadge channel="GITHUB" />
              <ChannelBadge channel="CUSTOM_HMAC" />
              <div className="hidden h-5 w-px bg-border sm:block" />
              <StatusBadge status="ACTIVE" />
              <StatusBadge status="PAUSED" bufferingCount={42} />
            </div>
          </div>

          {/* Schema Validation Modes */}
          <div className="flex flex-col gap-5">
            <GroupDivider
              label="Schema Validation Modes"
              note="event_schemas.validation_mode"
            />
            <div className="flex flex-wrap items-center gap-3.5">
              <StatusBadge status="DISABLED" />
              <StatusBadge status="WARN" />
              <StatusBadge status="STRICT" />
            </div>
          </div>

          {/* Workspace Plans & Cache */}
          <div className="flex flex-col gap-5">
            <GroupDivider
              label="Workspace Plans & Cache"
              note="workspaces.plan"
            />
            <div className="flex flex-wrap items-center gap-3.5">
              <StatusBadge status="FREE" />
              <StatusBadge status="PRO" />
              <StatusBadge status="ENTERPRISE" />
              <div className="hidden h-5 w-px bg-border sm:block" />
              <ChannelBadge channel="REDIS_CACHE" />
              <ChannelBadge channel="RATE_LIMIT" />
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 04 Core UI Components                                            */}
        {/* ================================================================ */}
        <section
          id="components"
          className="flex flex-col gap-12 rounded-[8px] border border-border-subtle bg-bg-base p-6 sm:p-12"
        >
          <SectionHeader
            kicker="COMPONENTS · 04"
            title="Core UI Components"
            description="shadcn/ui Base UI primitives tuned for KestrelMQ's control plane: credential-safe inputs, replay actions, keyset pagination and RFC 9457 problem surfaces."
          />

          {/* 1. Buttons & Icon Actions */}
          <div className="flex flex-col gap-5">
            <GroupDivider label="Buttons" note="height 36 · radius 8" />
            <div className="flex flex-wrap items-center gap-3.5">
              <Button
                size="lg"
                onClick={() =>
                  toast.success("Test event enqueued", {
                    description:
                      "order.paid · persisted & queued in 4.2 ms.",
                  })
                }
                className="rounded-[6px] bg-accent-primary px-4 text-[13px] font-semibold text-[#09090B] hover:bg-accent-primary-hover"
              >
                <Zap className="size-3.5" />
                Send Test Event
              </Button>

              <Button
                variant="outline"
                size="lg"
                className="rounded-[6px] border-border bg-bg-card px-4 text-[13px] font-semibold text-text-primary hover:bg-bg-hover"
              >
                <RotateCcw className="size-3.5" />
                Replay Delivery
              </Button>

              <Button
                variant="ghost"
                size="lg"
                className="rounded-[6px] px-4 text-[13px] font-semibold text-text-secondary hover:bg-bg-hover hover:text-text-primary"
              >
                <ListTree className="size-3.5" />
                Inspect Attempts
              </Button>

              <Button
                variant="destructive"
                size="lg"
                className="rounded-[6px] border border-border bg-state-error-bg px-4 text-[13px] font-semibold text-state-error hover:bg-state-error/20"
              >
                <Ban className="size-3.5" />
                Cancel Delivery
              </Button>

              <Button
                size="lg"
                className="rounded-[6px] bg-state-error px-4 text-[13px] font-semibold text-[#09090B] hover:bg-state-error/90"
              >
                <KeyRound className="size-3.5" />
                Revoke Key
              </Button>

              <Button
                variant="outline"
                size="lg"
                disabled
                className="rounded-[6px] border-border bg-state-neutral-bg px-4 text-[13px] font-semibold text-text-muted"
              >
                <Play className="size-3.5" />
                Resume Source
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="font-sans text-xs text-text-muted">
                Icon actions (32×32)
              </span>
              <Button
                variant="outline"
                size="icon"
                aria-label="Replay"
                className="rounded-[6px] border-border bg-bg-card text-accent-primary hover:bg-bg-hover"
              >
                <RotateCcw className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Inspect"
                className="rounded-[6px] border-border bg-bg-card text-text-secondary hover:bg-bg-hover"
              >
                <Search className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Copy"
                className="rounded-[6px] border-border bg-bg-card text-text-secondary hover:bg-bg-hover"
              >
                <Copy className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Cancel"
                className="rounded-[6px] border-border bg-bg-card text-state-error hover:bg-bg-hover"
              >
                <Ban className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Pause"
                className="rounded-[6px] border-border bg-bg-card text-accent-primary hover:bg-bg-hover"
              >
                <Pause className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Open"
                className="rounded-[6px] border-border bg-bg-card text-accent-agent hover:bg-bg-hover"
              >
                <ExternalLink className="size-3.5" />
              </Button>
            </div>
          </div>

          {/* 2. Form Controls & Secret Inputs */}
          <div className="flex flex-col gap-5">
            <GroupDivider
              label="Form Controls & Secret Inputs"
              note="AES-256-GCM at rest"
            />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Column A */}
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="integration-name"
                    className="font-sans text-xs font-medium text-text-secondary"
                  >
                    Integration name
                  </label>
                  <Input
                    id="integration-name"
                    defaultValue="Order Fulfillment Webhook"
                    className="h-10 rounded-[6px] border-border bg-bg-elevated px-3 text-[13px] text-text-primary"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="target-url"
                    className="font-sans text-xs font-medium text-text-secondary"
                  >
                    Target URL · monospace
                  </label>
                  <div className="relative flex items-center">
                    <LinkIcon className="pointer-events-none absolute left-3 size-3.5 text-text-muted" />
                    <Input
                      id="target-url"
                      defaultValue="https://api.acme.com/hooks/kestrel"
                      className="h-10 rounded-[6px] border-border bg-bg-elevated pl-9 font-mono text-[13px] text-text-primary"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="font-sans text-xs font-medium text-text-secondary">
                    Channel (Base UI Select)
                  </span>
                  <Select defaultValue="WEBHOOK">
                    <SelectTrigger className="h-10 w-full rounded-[6px] border-border bg-bg-elevated px-3 font-mono text-[13px] text-text-primary">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="border-border bg-bg-elevated font-mono text-xs">
                      <SelectItem value="WEBHOOK">WEBHOOK</SelectItem>
                      <SelectItem value="EMAIL">EMAIL</SelectItem>
                      <SelectItem value="TELEGRAM">TELEGRAM</SelectItem>
                      <SelectItem value="MCP">MCP</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between rounded-[6px] border border-border bg-bg-card px-3.5 py-3">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-sans text-[13px] font-medium text-text-primary">
                      Pause inbound gateway (Base UI Switch)
                    </span>
                    <span className="font-mono text-[11px] text-text-muted">
                      Buffers incoming webhooks as PAUSED until resumed
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge
                      status={sourcePaused ? "PAUSED" : "ACTIVE"}
                      size="sm"
                    />
                    <Switch
                      checked={sourcePaused}
                      onCheckedChange={setSourcePaused}
                      aria-label="Pause inbound gateway"
                    />
                  </div>
                </div>
              </div>

              {/* Column B */}
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <span className="font-sans text-xs font-medium text-text-secondary">
                    Workspace API key
                  </span>
                  <div className="flex h-10 items-center gap-2.5 rounded-[6px] border border-border bg-bg-elevated px-3">
                    <Lock className="size-3.5 shrink-0 text-text-muted" />
                    <span className="font-mono text-[13px] text-accent-agent">
                      kmq_live_
                    </span>
                    <span className="flex-1 truncate font-mono text-[13px] text-text-secondary">
                      {secretRevealed
                        ? "7f3b9910e4c82d1fa19c"
                        : "••••••••••••••••••••"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSecretRevealed((v) => !v)}
                      aria-label={
                        secretRevealed ? "Hide API key" : "Reveal API key"
                      }
                      className="flex size-[26px] items-center justify-center rounded-[6px] bg-bg-card text-text-secondary transition-colors hover:bg-bg-hover hover:text-text-primary"
                    >
                      {secretRevealed ? (
                        <EyeOff className="size-3.5" />
                      ) : (
                        <Eye className="size-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(
                          "kmq_live_7f3b9910e4c82d1fa19c"
                        );
                        toast.success("API key copied to clipboard", {
                          description:
                            "kmq_live_7f3b…a19c · shown once, store it in your secret manager.",
                        });
                      }}
                      aria-label="Copy API key"
                      className="flex size-[26px] items-center justify-center rounded-[6px] bg-bg-card text-text-secondary transition-colors hover:bg-bg-hover hover:text-text-primary"
                    >
                      <Copy className="size-3.5" />
                    </button>
                  </div>
                  <span className="font-mono text-[11px] text-text-muted">
                    Shown once at creation · SHA-256 hash stored
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="font-sans text-xs font-medium text-text-secondary">
                    Handlebars body template
                  </span>
                  <div className="overflow-hidden rounded-[6px] border border-border bg-bg-card">
                    <div className="flex items-center gap-2 border-b border-border bg-bg-hover px-3 py-2">
                      <Code className="size-3.5 text-text-muted" />
                      <span className="flex-1 font-mono text-[11px] text-text-secondary">
                        order-paid.hbs
                      </span>
                      <span className="font-mono text-[10px] text-state-success">
                        sandboxed
                      </span>
                    </div>
                    <pre className="p-3.5 font-mono text-[12.5px] leading-[1.6] text-text-secondary">
                      <code>
                        &lt;h1&gt;Thanks,{" "}
                        <span className="text-accent-primary">
                          {"{{customer.name}}"}
                        </span>
                        &lt;/h1&gt;{"\n"}
                        &lt;p&gt;Order{" "}
                        <span className="text-accent-primary">
                          {"{{orderId}}"}
                        </span>{" "}
                        · $
                        <span className="text-accent-primary">
                          {"{{amount}}"}
                        </span>
                        &lt;/p&gt;{"\n"}
                        <span className="text-accent-agent">{"{{#if "}</span>
                        <span className="text-accent-primary">refunded</span>
                        <span className="text-accent-agent">{"}}"}</span>
                        {"\n"}
                        {"  "}&lt;p&gt;Refund issued.&lt;/p&gt;{"\n"}
                        <span className="text-accent-agent">{"{{/if}}"}</span>
                      </code>
                    </pre>
                  </div>
                  <span className="font-mono text-[11px] text-text-muted">
                    BYOT fallback: payload.html / payload.text
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. KPI Metric Cards */}
          <div className="flex flex-col gap-5">
            <GroupDivider
              label="KPI Metric Cards"
              note="GET /v1/analytics/summary"
            />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="rounded-[8px] border border-border bg-bg-card py-5 ring-0">
                <CardContent className="flex flex-col gap-3.5 px-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-sans text-xs font-medium text-text-secondary">
                      Events ingested
                    </span>
                    <Activity className="size-4 text-text-muted" />
                  </div>
                  <div className="font-mono text-[32px] leading-none tracking-[-1px] text-text-primary">
                    148,920
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-[6px] border border-border bg-state-success-bg px-2 py-1 font-mono text-[11px] text-state-success">
                      +12.4%
                    </span>
                    <span className="font-sans text-[11px] text-text-muted">
                      24h window
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-[8px] border border-border bg-bg-card py-5 ring-0">
                <CardContent className="flex flex-col gap-3.5 px-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-sans text-xs font-medium text-text-secondary">
                      Success rate
                    </span>
                    <CircleCheck className="size-4 text-text-muted" />
                  </div>
                  <div className="font-mono text-[32px] leading-none tracking-[-1px] text-text-primary">
                    99.84%
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-[6px] border border-border bg-state-success-bg px-2 py-1 font-mono text-[11px] text-state-success">
                      +0.21%
                    </span>
                    <span className="font-sans text-[11px] text-text-muted">
                      delivered / total
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-accent-agent-bg px-2 py-1 font-mono text-[10px] text-accent-agent">
                      <DatabaseZap className="size-3" />
                      Redis cached · 60s
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-[8px] border border-border bg-bg-card py-5 ring-0">
                <CardContent className="flex flex-col gap-3.5 px-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-sans text-xs font-medium text-text-secondary">
                      p95 duration
                    </span>
                    <Timer className="size-4 text-text-muted" />
                  </div>
                  <div className="font-mono text-[32px] leading-none tracking-[-1px] text-text-primary">
                    23.4ms
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-[6px] border border-border bg-state-success-bg px-2 py-1 font-mono text-[11px] text-state-success">
                      -4.1ms
                    </span>
                    <span className="font-sans text-[11px] text-text-muted">
                      PERCENTILE_CONT(0.95)
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-[8px] border border-border bg-bg-card py-5 ring-0">
                <CardContent className="flex flex-col gap-3.5 px-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-sans text-xs font-medium text-text-secondary">
                      Dead letter queue
                    </span>
                    <TriangleAlert className="size-4 text-state-error" />
                  </div>
                  <div className="font-mono text-[32px] leading-none tracking-[-1px] text-text-primary">
                    37
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-[6px] border border-border bg-state-error-bg px-2 py-1 font-mono text-[11px] text-state-error">
                      +9
                    </span>
                    <span className="font-sans text-[11px] text-text-muted">
                      deliveries-dlq depth
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* 4. Domain Component: AttemptTimeline */}
          <div className="flex flex-col gap-5">
            <GroupDivider
              label="Delivery Attempt Timeline"
              note="delivery_attempts · max_attempts 5 (click any attempt to toggle snapshot)"
            />
            <AttemptTimeline
              deliveryId="9bafef5c-41d2-4e07-b8a1-7c2d9e3f1a44"
              deliveryStatus="RETRYING"
              currentAttempt={4}
              maxAttempts={5}
              attempts={TIMELINE_ATTEMPTS}
              defaultExpandedAttempts={[3]}
            />
          </div>

          {/* 5. Data Table & Keyset Cursor Pagination + Tabs */}
          <div className="flex flex-col gap-5">
            <GroupDivider
              label="Data Table & Keyset Cursor Pagination"
              note="GET /v1/deliveries?limit=20&cursor=…"
            />

            <Tabs defaultValue="all" className="gap-3">
              <TabsList className="bg-bg-card border border-border">
                <TabsTrigger value="all" className="font-mono text-xs">
                  All (148,920)
                </TabsTrigger>
                <TabsTrigger value="retrying" className="font-mono text-xs">
                  Retrying (14)
                </TabsTrigger>
                <TabsTrigger value="dlq" className="font-mono text-xs">
                  DLQ (37)
                </TabsTrigger>
              </TabsList>

              <TabsContent value="all">
                <div className="overflow-hidden rounded-[8px] border border-border bg-bg-card">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border hover:bg-transparent">
                        <TableHead className="px-5 font-mono text-[10px] tracking-[1px] text-text-muted uppercase">
                          STATUS
                        </TableHead>
                        <TableHead className="font-mono text-[10px] tracking-[1px] text-text-muted uppercase">
                          EVENT
                        </TableHead>
                        <TableHead className="font-mono text-[10px] tracking-[1px] text-text-muted uppercase">
                          TARGET
                        </TableHead>
                        <TableHead className="text-right font-mono text-[10px] tracking-[1px] text-text-muted uppercase">
                          ATTEMPTS
                        </TableHead>
                        <TableHead className="text-right font-mono text-[10px] tracking-[1px] text-text-muted uppercase">
                          LATENCY
                        </TableHead>
                        <TableHead className="px-5 text-right font-mono text-[10px] tracking-[1px] text-text-muted uppercase">
                          ACTIONS
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {SAMPLE_DELIVERIES.map((row) => {
                        const RowIcon = row.channelIcon;
                        return (
                          <TableRow
                            key={row.id}
                            className="border-border hover:bg-bg-hover/60"
                          >
                            <TableCell className="px-5 py-3.5">
                              <StatusBadge
                                status={row.status}
                                attempt={row.attempt}
                                showDot={false}
                                size="sm"
                              />
                            </TableCell>
                            <TableCell className="py-3.5">
                              <div className="flex flex-col gap-0.5">
                                <span className="font-mono text-[13px] text-accent-primary">
                                  {row.event}
                                </span>
                                <span className="font-mono text-[11px] text-text-muted">
                                  {row.id}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="py-3.5">
                              <div className="flex items-center gap-2">
                                <RowIcon className="size-3.5 text-text-muted" />
                                <span className="font-mono text-xs text-text-secondary">
                                  {row.target}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="py-3.5 text-right font-mono text-xs text-text-secondary">
                              {row.attemptsText}
                            </TableCell>
                            <TableCell
                              className={`py-3.5 text-right font-mono text-xs ${row.latencyClass}`}
                            >
                              {row.latency}
                            </TableCell>
                            <TableCell className="px-5 py-3.5 text-right">
                              <div className="inline-flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="icon-sm"
                                  aria-label="Replay delivery"
                                  className="rounded-[6px] border-border bg-bg-card text-accent-primary hover:bg-bg-hover"
                                >
                                  <RotateCcw className="size-3.5" />
                                </Button>

                                {/* Sheet Inspector Trigger */}
                                <Sheet>
                                  <SheetTrigger
                                    render={
                                      <Button
                                        variant="outline"
                                        size="icon-sm"
                                        aria-label="Inspect delivery"
                                        className="rounded-[6px] border-border bg-bg-card text-text-secondary hover:bg-bg-hover"
                                      />
                                    }
                                  >
                                    <Search className="size-3.5" />
                                  </SheetTrigger>
                                  <SheetContent className="border-border bg-bg-card sm:max-w-md">
                                    <SheetHeader className="border-b border-border pb-4">
                                      <div className="flex items-center gap-2">
                                        <SheetTitle className="text-sm font-semibold text-text-primary">
                                          Delivery Inspector
                                        </SheetTitle>
                                        <StatusBadge
                                          status={row.status}
                                          attempt={row.attempt}
                                          size="sm"
                                        />
                                      </div>
                                      <SheetDescription className="font-mono text-xs text-text-muted">
                                        {row.event} · {row.id}
                                      </SheetDescription>
                                    </SheetHeader>
                                    <div className="flex flex-col gap-4 overflow-y-auto p-4">
                                      <MaskedJsonViewer
                                        variant="compact"
                                        title="REQUEST PAYLOAD · MASKED"
                                        data={MASKED_PAYLOAD_SAMPLE}
                                      />
                                    </div>
                                    <SheetFooter className="border-t border-border bg-bg-elevated">
                                      <Button className="w-full bg-accent-primary font-semibold text-[#09090B] hover:bg-accent-primary-hover">
                                        <RotateCcw className="size-3.5" />
                                        Replay Delivery
                                      </Button>
                                    </SheetFooter>
                                  </SheetContent>
                                </Sheet>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>

                  {/* Keyset Cursor Pagination Footer */}
                  <div className="flex flex-wrap items-center gap-3 border-t border-border bg-bg-elevated px-5 py-3.5">
                    <span className="font-sans text-xs text-text-muted">
                      Showing 20 of ∞ · keyset cursor, no page numbers
                    </span>
                    <div className="flex-1" />
                    <span className="rounded-[6px] border border-border bg-bg-card px-2.5 py-1 font-mono text-[11px] text-text-secondary">
                      cursor=eyJpZCI6IjllMm…
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled
                      className="rounded-[6px] border-border bg-state-neutral-bg font-sans text-xs"
                    >
                      <ChevronLeft className="size-3.5" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-[6px] border-border bg-bg-card font-sans text-xs text-text-primary hover:bg-bg-hover"
                    >
                      Next
                      <ChevronRight className="size-3.5" />
                    </Button>
                    <span className="rounded-[6px] border border-border bg-state-success-bg px-2.5 py-1 font-mono text-[11px] text-state-success">
                      hasMore: true
                    </span>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="retrying">
                <EmptyStateCard
                  title="No retrying deliveries in filter"
                  description="All transient upstream 5xx / 429 retries have either settled or drained within their backoff window."
                  actionLabel="Reset Filter"
                />
              </TabsContent>

              <TabsContent value="dlq">
                <EmptyStateCard
                  icon={TriangleAlert}
                  title="Dead letter queue ready for replay"
                  description="Deliveries that exhaust all 5 backoff attempts wait in deliveries-dlq with masked payloads intact."
                  actionLabel="Replay All DLQ"
                  actionIcon={RotateCcw}
                />
              </TabsContent>
            </Tabs>
          </div>

          {/* 6. Domain Component: ProblemDetailsBanner & Inline Banners */}
          <div className="flex flex-col gap-5">
            <GroupDivider
              label="RFC 9457 Problem Details & Rate Limit Banner"
              note="application/problem+json"
            />
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_420px]">
              <ProblemDetailsBanner />

              <div className="flex flex-col gap-4">
                <div className="flex items-start gap-3 rounded-[8px] border border-border bg-state-warn-bg p-4">
                  <Pause className="mt-0.5 size-4 shrink-0 text-accent-primary" />
                  <div className="flex-1">
                    <p className="font-sans text-[13px] font-semibold text-accent-primary">
                      Inbound source paused
                    </p>
                    <p className="mt-1 font-sans text-xs leading-[1.55] text-text-secondary">
                      Buffering 42 webhooks as PAUSED. Resume drains at
                      max_rate_per_sec = 10.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="font-sans text-xs font-semibold text-accent-primary hover:underline"
                  >
                    Resume
                  </button>
                </div>

                <div className="flex items-start gap-3 rounded-[8px] border border-border bg-accent-agent-bg p-4">
                  <Bot className="mt-0.5 size-4 shrink-0 text-accent-agent" />
                  <div className="flex-1">
                    <p className="font-sans text-[13px] font-semibold text-accent-agent">
                      MCP session active
                    </p>
                    <p className="mt-1 font-sans text-xs leading-[1.55] text-text-secondary">
                      Claude Code connected via Streamable HTTP on /mcp with
                      kmq_live_7f3b…
                    </p>
                  </div>
                  <button
                    type="button"
                    className="font-sans text-xs font-semibold text-accent-agent hover:underline"
                  >
                    Revoke
                  </button>
                </div>

                <div className="flex items-start gap-3 rounded-[8px] border border-border bg-state-success-bg p-4">
                  <CircleCheck className="mt-0.5 size-4 shrink-0 text-state-success" />
                  <div className="flex-1">
                    <p className="font-sans text-[13px] font-semibold text-state-success">
                      Migration applied
                    </p>
                    <p className="mt-1 font-sans text-xs leading-[1.55] text-text-secondary">
                      prisma migrate deploy · 12 tables in sync. Workers
                      restarted gracefully.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="font-sans text-xs font-semibold text-state-success hover:underline"
                  >
                    Logs
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 7. Navigation Primitives (DropdownMenu) & EmptyStateCard */}
          <div className="flex flex-col gap-5">
            <GroupDivider
              label="Navigation Primitives & Empty State"
              note="DropdownMenu · EmptyStateCard"
            />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
              {/* Workspace Switcher powered by Base UI DropdownMenu */}
              <div className="flex flex-col gap-3">
                <span className="font-mono text-[10px] text-text-muted">
                  WorkspaceSwitcher · DropdownMenu
                </span>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <button
                        type="button"
                        className="flex w-full items-center gap-2.5 rounded-[6px] border border-border bg-bg-card px-3 py-2.5 text-left transition-colors hover:border-ring focus-visible:border-accent-primary outline-none"
                      />
                    }
                  >
                    <span className="flex size-[26px] shrink-0 items-center justify-center rounded-[6px] border border-border bg-bg-base font-sans text-[10px] font-semibold text-accent-primary">
                      AC
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate font-sans text-[13px] font-semibold text-text-primary">
                        Acme Commerce
                      </span>
                      <span className="truncate font-mono text-[10px] text-text-muted">
                        ENTERPRISE · 3,000 req/60s
                      </span>
                    </span>
                    <ChevronsUpDown className="size-4 text-text-muted" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-72 border-border bg-bg-elevated">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel className="font-mono text-[10px] uppercase">
                        Workspaces
                      </DropdownMenuLabel>
                      <DropdownMenuItem className="flex items-center justify-between">
                        <span>Acme Commerce</span>
                        <Check className="size-3.5 text-accent-primary" />
                      </DropdownMenuItem>
                      <DropdownMenuItem className="flex items-center justify-between">
                        <span>Acme Staging</span>
                        <StatusBadge status="PRO" size="sm" showDot={false} />
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="font-mono text-xs text-accent-primary">
                        + Create workspace
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Domain Component: EmptyStateCard */}
              <div className="flex flex-col gap-3">
                <span className="font-mono text-[10px] text-text-muted">
                  EmptyStateCard · Deliveries / Rules
                </span>
                <EmptyStateCard
                  onAction={() =>
                    toast.success("Test event dispatched", {
                      description:
                        "order.paid queued — check AttemptTimeline above.",
                    })
                  }
                />
              </div>
            </div>
          </div>

          {/* 8. Feedback & Confirmation (Base UI Dialog + Sonner Toasts) */}
          <div className="flex flex-col gap-5">
            <GroupDivider
              label="Feedback & Confirmation"
              note="Base UI Dialog · Sonner Toast"
            />
            <div className="flex flex-wrap items-center gap-3.5">
              <Dialog>
                <DialogTrigger
                  render={
                    <Button
                      variant="destructive"
                      size="lg"
                      className="rounded-[6px] border border-border bg-state-error-bg px-4 text-[13px] font-semibold text-state-error hover:bg-state-error/20"
                    />
                  }
                >
                  <TriangleAlert className="size-3.5" />
                  Open Destructive Confirmation Dialog
                </DialogTrigger>
                <DialogContent className="border border-border bg-bg-card p-0 sm:max-w-[520px]">
                  <DialogHeader className="flex-row items-center gap-3 border-b border-border px-4.5 py-4">
                    <div className="flex size-[30px] shrink-0 items-center justify-center rounded-[6px] border border-border bg-bg-base text-dot-err">
                      <TriangleAlert className="size-4" />
                    </div>
                    <DialogTitle className="text-[14.5px] font-semibold text-text-primary">
                      Revoke API key &amp; rotate signing secret?
                    </DialogTitle>
                  </DialogHeader>

                  <div className="flex flex-col gap-3.5 px-4.5 py-4">
                    <DialogDescription className="text-[13px] leading-[1.7] text-text-secondary">
                      Backends using{" "}
                      <code className="font-mono text-accent-agent">
                        kmq_live_7f3b…a19c
                      </code>{" "}
                      will receive 401 immediately, and receivers verifying the
                      old{" "}
                      <code className="font-mono text-text-primary">
                        X-KestrelMQ-Signature
                      </code>{" "}
                      will reject deliveries until they are updated. This cannot
                      be undone.
                    </DialogDescription>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="confirm-revoke"
                        className="font-sans text-xs font-medium text-text-secondary"
                      >
                        Type the key name to confirm
                      </label>
                      <Input
                        id="confirm-revoke"
                        value={confirmKeyName}
                        onChange={(e) => setConfirmKeyName(e.target.value)}
                        className="h-10 rounded-[6px] border-state-error-border bg-bg-base font-mono text-xs text-text-primary"
                      />
                    </div>
                  </div>

                  <DialogFooter className="mx-0 mb-0 border-t border-border bg-bg-base px-4.5 py-3.5">
                    <DialogClose
                      render={
                        <Button
                          variant="outline"
                          className="rounded-[6px] border-border bg-transparent text-text-primary"
                        />
                      }
                    >
                      Cancel
                    </DialogClose>
                    <DialogClose
                      render={
                        <Button
                          onClick={() =>
                            toast.error("API key revoked & secret rotated", {
                              description:
                                "kmq_live_7f3b…a19c invalidated immediately.",
                            })
                          }
                          className="rounded-[6px] border border-state-error-border bg-[#881337] text-dot-err hover:bg-[#881337]/80"
                        />
                      }
                    >
                      <KeyRound className="size-3.5" />
                      Revoke &amp; Rotate
                    </DialogClose>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Button
                variant="outline"
                size="lg"
                onClick={() =>
                  toast.success("API key copied to clipboard", {
                    description:
                      "kmq_live_7f3b…a19c · shown once, store it in your secret manager.",
                  })
                }
                className="rounded-[6px] border-border bg-bg-card px-4 text-[13px] font-semibold text-text-primary hover:bg-bg-hover"
              >
                <Check className="size-3.5 text-dot-ok" />
                Trigger Success Toast
              </Button>

              <Button
                variant="outline"
                size="lg"
                onClick={() =>
                  toast.error("Delivery replay failed", {
                    description:
                      "Target returned 503 · the job was re-queued with a fresh retry budget.",
                  })
                }
                className="rounded-[6px] border-border bg-bg-card px-4 text-[13px] font-semibold text-text-primary hover:bg-bg-hover"
              >
                <TriangleAlert className="size-3.5 text-dot-err" />
                Trigger Error Toast
              </Button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
