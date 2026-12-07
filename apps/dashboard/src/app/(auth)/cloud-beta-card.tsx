"use client";

import { DASHBOARD_URL, SELFHOST_DOCS_PATH, WEB_URL } from "@kestrelmq/ui/config/site";
import { SelfhostCommand } from "@kestrelmq/ui/components/kestrel/selfhost-command";
import { isCloudMode, isCloudAvailable } from "@/config/deployment";

export const SHOW_CLOUD_BETA = isCloudMode && !isCloudAvailable;

export function CloudBetaCard() {
  if (!SHOW_CLOUD_BETA) return null;
  return (
    <aside aria-label="Managed Cloud rollout status" className="flex flex-col gap-3 rounded-[8px] border border-border bg-bg-elevated p-3.5">
      <p className="font-sans text-[12.5px] leading-[1.55] text-text-secondary">
        <strong className="font-semibold text-text-primary">Managed Cloud is temporarily unavailable.</strong>{" "}
        Infrastructure is being provisioned. Sign-up and sign-in will return when Cloud is ready.
        In the meantime, self-host in 5 minutes or explore the demo.
      </p>
      <SelfhostCommand />
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium">
        <a href={`${WEB_URL}${SELFHOST_DOCS_PATH}`} className="rounded text-accent-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent-primary">5-minute Self-Hosted setup →</a>
        <a href={`${DASHBOARD_URL}/dashboard/deliveries?demo=1`} className="rounded text-text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent-primary">Explore demo</a>
      </div>
    </aside>
  );
}
