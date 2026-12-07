import {
  CLOUD_ACCESS,
  DASHBOARD_URL,
  cloudStatus,
  SELFHOST_DOCS_PATH,
  WEB_URL,
} from "@kestrelmq/ui/config/site";
import { isCloudMode } from "@/config/deployment";

export const SHOW_CLOUD_BETA = isCloudMode && cloudStatus === "beta";

export function CloudBetaCard() {
  if (!SHOW_CLOUD_BETA) return null;

  return (
    <aside aria-label="Managed Cloud rollout status" className="flex flex-col gap-3 rounded-[8px] border border-border bg-bg-elevated p-3.5">
      <p className="font-sans text-[12.5px] leading-[1.55] text-text-secondary">
        <strong className="font-semibold text-text-primary">KestrelMQ Cloud is in limited beta.</strong>{" "}
        Managed provisioning is rolling out, so sign-up and sign-in may be temporarily unavailable. Explore the demo or contact us to request access.
      </p>
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium">
        <a href={CLOUD_ACCESS.href} className="rounded text-accent-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent-primary">{CLOUD_ACCESS.label}</a>
        <a href={`${DASHBOARD_URL}/dashboard/deliveries?demo=1`} className="rounded text-text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent-primary">Explore demo</a>
      </div>
      <a href={`${WEB_URL}${SELFHOST_DOCS_PATH}`} className="w-fit rounded text-xs text-text-muted outline-none hover:text-text-secondary focus-visible:ring-2 focus-visible:ring-accent-primary">Need your own infrastructure? Self-hosting guide →</a>
    </aside>
  );
}
