import * as React from "react";
import { cn } from "../../lib/utils";

export type DeliveryStatus =
  | "PENDING"
  | "PROCESSING"
  | "SCHEDULED"
  | "RETRYING"
  | "DELIVERED"
  | "FAILED"
  | "DLQ"
  | "CANCELED"
  | "PAUSED";

export type SourceStatus = "ACTIVE" | "PAUSED" | "REVOKED";

export type SchemaValidationMode = "DISABLED" | "WARN" | "STRICT";

export type WorkspacePlan = "FREE" | "PRO" | "ENTERPRISE";

export type WorkspaceMemberRoleBadge = "OWNER" | "ADMIN" | "VIEWER";

export type StatusBadgeValue =
  | DeliveryStatus
  | SourceStatus
  | SchemaValidationMode
  | WorkspacePlan
  | WorkspaceMemberRoleBadge;

export type StatusTone = "emerald" | "amber" | "rose" | "cyan" | "zinc";

const STATUS_TONE_MAP: Record<StatusBadgeValue, StatusTone> = {
  // Delivery statuses (deliveries.status)
  PENDING: "amber",
  PROCESSING: "amber",
  SCHEDULED: "cyan",
  RETRYING: "amber",
  DELIVERED: "emerald",
  FAILED: "rose",
  DLQ: "rose",
  CANCELED: "zinc",
  PAUSED: "amber",

  // Inbound source & key statuses
  ACTIVE: "emerald",
  REVOKED: "zinc",

  // Schema validation modes (event_schemas.validation_mode)
  DISABLED: "zinc",
  WARN: "amber",
  STRICT: "rose",

  // Workspace plans (workspaces.plan)
  FREE: "zinc",
  PRO: "cyan",
  ENTERPRISE: "amber",

  // RBAC member roles
  OWNER: "amber",
  ADMIN: "cyan",
  VIEWER: "zinc",
};

const TONE_CLASSES: Record<
  StatusTone,
  { pill: string; dot: string }
> = {
  emerald: {
    pill: "bg-state-success-bg border-state-success-border text-state-success",
    dot: "bg-state-success",
  },
  amber: {
    pill: "bg-state-warn-bg border-state-warn-border text-state-warn",
    dot: "bg-state-warn",
  },
  rose: {
    pill: "bg-state-error-bg border-state-error-border text-state-error",
    dot: "bg-state-error",
  },
  cyan: {
    pill: "bg-accent-agent-bg border-accent-agent-border text-accent-agent",
    dot: "bg-accent-agent",
  },
  zinc: {
    pill: "bg-state-neutral-bg border-state-neutral-border text-state-neutral",
    dot: "bg-state-neutral",
  },
};

export interface StatusBadgeProps
  extends Omit<React.ComponentProps<"span">, "children"> {
  status: StatusBadgeValue;
  /** Optional current retry attempt for RETRYING (e.g. 2 -> "RETRYING (2/5)") */
  attempt?: number;
  /** Optional max retry attempts for RETRYING (defaults to 5 when attempt is provided) */
  maxAttempts?: number;
  /** Optional buffered count for PAUSED inbound sources (e.g. 42 -> "PAUSED (Buffering: 42)") */
  bufferingCount?: number;
  /** Override rendered label text */
  label?: string;
  /** Show leading 7x7 status dot (defaults to true) */
  showDot?: boolean;
  /** Visual density */
  size?: "default" | "sm";
}

export function StatusBadge({
  status,
  attempt,
  maxAttempts = 5,
  bufferingCount,
  label,
  showDot = true,
  size = "default",
  className,
  ...props
}: StatusBadgeProps) {
  const tone = STATUS_TONE_MAP[status] ?? "zinc";
  const styles = TONE_CLASSES[tone];

  let computedLabel = label ?? status;
  if (!label) {
    if (status === "RETRYING" && typeof attempt === "number") {
      computedLabel = `RETRYING (${attempt}/${maxAttempts})`;
    } else if (status === "PAUSED" && typeof bufferingCount === "number") {
      computedLabel = `PAUSED (Buffering: ${bufferingCount})`;
    }
  }

  return (
    <span
      data-slot="status-badge"
      data-status={status}
      data-tone={tone}
      className={cn(
        "inline-flex w-fit shrink-0 items-center rounded-[6px] border font-mono text-[11px] leading-none tracking-[0.05em] whitespace-nowrap select-none",
        size === "default"
          ? "gap-[7px] px-[11px] py-[6px]"
          : "gap-[6px] px-[9px] py-[4px]",
        styles.pill,
        className
      )}
      {...props}
    >
      {showDot && (
        <span
          aria-hidden="true"
          className={cn("size-[7px] shrink-0 rounded-full", styles.dot)}
        />
      )}
      <span>{computedLabel}</span>
    </span>
  );
}
