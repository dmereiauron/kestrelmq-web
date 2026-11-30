import * as React from "react";
import {
  Bot,
  CreditCard,
  DatabaseZap,
  Gauge,
  Globe,
  KeyRound,
  Mail,
  Send,
  ShoppingBag,
  Webhook,
  type LucideIcon,
} from "lucide-react";
import { cn } from "../../lib/utils";

export type KestrelChannel = "WEBHOOK" | "EMAIL" | "TELEGRAM" | "MCP";

export type KestrelInboundProvider =
  | "STRIPE"
  | "SHOPIFY"
  | "GITHUB"
  | "CUSTOM_HMAC"
  | "NONE";

export type KestrelSystemChip = "REDIS_CACHE" | "RATE_LIMIT";

export type ChannelBadgeType =
  | KestrelChannel
  | KestrelInboundProvider
  | KestrelSystemChip;

function GitHubMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

interface ChannelSpec {
  label: string;
  meta: string;
  icon: LucideIcon | React.ComponentType<{ className?: string }>;
  iconClassName: string;
}

const CHANNEL_SPECS: Record<ChannelBadgeType, ChannelSpec> = {
  // Outbound channels (integrations.channel + provider)
  WEBHOOK: {
    label: "Webhook",
    meta: "HTTP",
    icon: Webhook,
    iconClassName: "text-accent-primary",
  },
  EMAIL: {
    label: "Email",
    meta: "Mailgun",
    icon: Mail,
    iconClassName: "text-accent-primary",
  },
  TELEGRAM: {
    label: "Telegram",
    meta: "Bot API",
    icon: Send,
    iconClassName: "text-accent-agent",
  },
  MCP: {
    label: "MCP",
    meta: "Streamable HTTP",
    icon: Bot,
    iconClassName: "text-accent-agent",
  },

  // Inbound webhook providers (inbound_sources.provider_type)
  STRIPE: {
    label: "Stripe",
    meta: "t=,v1=",
    icon: CreditCard,
    iconClassName: "text-text-secondary",
  },
  SHOPIFY: {
    label: "Shopify",
    meta: "X-Shopify-Hmac-Sha256",
    icon: ShoppingBag,
    iconClassName: "text-text-secondary",
  },
  GITHUB: {
    label: "GitHub",
    meta: "X-Hub-Signature-256",
    icon: GitHubMark,
    iconClassName: "text-text-secondary",
  },
  CUSTOM_HMAC: {
    label: "Custom HMAC",
    meta: "sha256",
    icon: KeyRound,
    iconClassName: "text-text-secondary",
  },
  NONE: {
    label: "No Signature",
    meta: "NONE",
    icon: Globe,
    iconClassName: "text-text-muted",
  },

  // System chips from 03 Badges & Status Pills
  REDIS_CACHE: {
    label: "Redis Cached",
    meta: "60s TTL",
    icon: DatabaseZap,
    iconClassName: "text-accent-agent",
  },
  RATE_LIMIT: {
    label: "Rate Limit",
    meta: "600 / 60s",
    icon: Gauge,
    iconClassName: "text-accent-primary",
  },
};

export interface ChannelBadgeProps
  extends Omit<React.ComponentProps<"span">, "children"> {
  channel: ChannelBadgeType;
  /** Override primary label */
  label?: string;
  /** Override secondary monospace meta text (e.g. "HTTP", "Mailgun", "t=,v1=") */
  meta?: string;
  /** Toggle meta display (defaults to true) */
  showMeta?: boolean;
  /** Visual density */
  size?: "default" | "sm";
}

export function ChannelBadge({
  channel,
  label,
  meta,
  showMeta = true,
  size = "default",
  className,
  ...props
}: ChannelBadgeProps) {
  const spec = CHANNEL_SPECS[channel];
  const Icon = spec.icon;
  const resolvedLabel = label ?? spec.label;
  const resolvedMeta = meta ?? spec.meta;

  return (
    <span
      data-slot="channel-badge"
      data-channel={channel}
      className={cn(
        "inline-flex w-fit shrink-0 items-center rounded-[6px] border border-border bg-bg-card whitespace-nowrap select-none",
        size === "default" ? "gap-2 px-3 py-[7px]" : "gap-1.5 px-2.5 py-[5px]",
        className
      )}
      {...props}
    >
      <Icon className={cn("size-3.5 shrink-0", spec.iconClassName)} />
      <span className="font-sans text-xs leading-none font-medium text-text-primary">
        {resolvedLabel}
      </span>
      {showMeta && resolvedMeta && (
        <span className="font-mono text-[11px] leading-none text-text-muted">
          {resolvedMeta}
        </span>
      )}
    </span>
  );
}
