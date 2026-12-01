"use client";

import * as React from "react";
import { OctagonAlert, TriangleAlert } from "lucide-react";
import { cn } from "@kestrelmq/ui/lib/utils";
import Link from "next/link";
import type { WorkspaceDetails } from "@kestrelmq/api-client";
import { isCloudMode } from "@/config/deployment";
import { useWorkspaceDetailsQuery } from "@/lib/queries/workspace-data";

const nf = new Intl.NumberFormat("en-US");

type QuotaSource = Pick<
  WorkspaceDetails,
  "quotaState" | "overageCount" | "monthlyDeliveries" | "monthlyDeliveriesUsed"
>;

interface QuotaBannerContent {
  tone: "warn" | "error";
  title: string;
  body: string;
}

function describeQuota(ws: QuotaSource): QuotaBannerContent | null {
  const limit = ws.monthlyDeliveries;
  switch (ws.quotaState) {
    case "WARNING": {
      const used = ws.monthlyDeliveriesUsed;
      if (used === undefined || !limit) {
        return {
          tone: "warn",
          title: "Monthly delivery quota almost used",
          body: "You have used 80% or more of your included monthly deliveries.",
        };
      }
      const percent = Math.min(100, Math.floor((used / limit) * 100));
      const remaining = Math.max(0, limit - used);
      return {
        tone: "warn",
        title: `${percent}% of monthly deliveries used`,
        body: `${nf.format(used)} of ${nf.format(limit)} used · ${nf.format(remaining)} included deliveries remaining this UTC month.`,
      };
    }
    case "OVERAGE": {
      const overage =
        ws.overageCount !== undefined
          ? ` ${nf.format(ws.overageCount)} additional deliveries so far`
          : " Additional deliveries";
      return {
        tone: "warn",
        title: "Included monthly deliveries reached",
        body: `The ${nf.format(limit || 500_000)} included monthly deliveries have been reached.${overage} continue uninterrupted under metered overage.`,
      };
    }
    case "EXCEEDED":
      return {
        tone: "error",
        title: "Monthly delivery quota exceeded",
        body: "New event ingestion is paused until the next UTC month reset or until you upgrade to PRO.",
      };
    default:
      return null;
  }
}

/** Amber/destructive banner for `WARNING`, `OVERAGE` and `EXCEEDED` quota states. */
export function QuotaBanner({ className }: { className?: string }) {
  const { data } = useWorkspaceDetailsQuery();
  const content = data ? describeQuota(data) : null;
  if (!content) return null;

  const isError = content.tone === "error";
  const Icon = isError ? OctagonAlert : TriangleAlert;

  return (
    <div
      role={isError ? "alert" : "status"}
      data-slot="quota-banner"
      data-quota-state={data?.quotaState}
      className={cn(
        "flex items-start gap-3 rounded-[8px] border p-4",
        isError
          ? "border-state-error-border bg-state-error-bg"
          : "border-state-warn-border bg-state-warn-bg",
        className
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 size-[18px] shrink-0",
          isError ? "text-state-error" : "text-state-warn"
        )}
      />
      <div className="flex min-w-0 flex-col gap-1">
        <span
          className={cn(
            "font-sans text-[14px] font-semibold",
            isError ? "text-state-error" : "text-state-warn"
          )}
        >
          {content.title}
        </span>
        <p className="font-sans text-[13px] leading-[1.55] text-text-secondary">
          {content.body}
        </p>
        {isCloudMode &&
          data?.plan === "FREE" &&
          (data.quotaState === "WARNING" || data.quotaState === "EXCEEDED") && (
            <Link
              href="/settings/billing"
              className="font-sans text-[13px] font-semibold text-accent-primary underline-offset-2 hover:underline"
            >
              Upgrade to Pro
            </Link>
          )}
      </div>
    </div>
  );
}
