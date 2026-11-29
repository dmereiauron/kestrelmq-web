import * as React from "react";
import { Inbox, Zap, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface EmptyStateCardProps
  extends Omit<React.ComponentProps<"div">, "title"> {
  /** Leading Lucide icon component (defaults to Inbox) */
  icon?: LucideIcon;
  /** Custom icon node override */
  iconNode?: React.ReactNode;
  /** Empty state heading */
  title?: React.ReactNode;
  /** Supporting body copy */
  description?: React.ReactNode;
  /** Primary CTA button label */
  actionLabel?: string;
  /** Leading icon for the CTA button (defaults to Zap) */
  actionIcon?: LucideIcon;
  /** Click handler for the CTA button */
  onAction?: () => void;
  /** Custom CTA slot replacing default button */
  action?: React.ReactNode;
}

export function EmptyStateCard({
  icon: Icon = Inbox,
  iconNode,
  title = "No deliveries yet",
  description = "Once an event matches a routing rule, every attempt appears here with its masked payload and response.",
  actionLabel = "Send Test Event",
  actionIcon: ActionIcon = Zap,
  onAction,
  action,
  className,
  ...props
}: EmptyStateCardProps) {
  return (
    <div
      data-slot="empty-state-card"
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-[8px] border border-dashed border-border bg-bg-card px-6 py-8 text-center",
        className
      )}
      {...props}
    >
      <div className="flex size-[42px] items-center justify-center rounded-[8px] border border-border bg-bg-base text-text-muted">
        {iconNode ?? <Icon className="size-[19px]" />}
      </div>

      <h3 className="font-sans text-[15px] font-semibold text-text-primary">
        {title}
      </h3>

      {description && (
        <p className="max-w-md font-sans text-[12.5px] leading-[1.65] text-text-muted">
          {description}
        </p>
      )}

      {action ??
        (actionLabel ? (
          <Button
            type="button"
            onClick={onAction}
            className="mt-1 h-9 gap-2 rounded-[6px] bg-accent-primary px-4 text-[13px] font-semibold text-[#09090B] hover:bg-accent-primary-hover"
          >
            <ActionIcon className="size-3.5" />
            <span>{actionLabel}</span>
          </Button>
        ) : null)}
    </div>
  );
}
