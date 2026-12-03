import { SelfhostCommand } from "@kestrelmq/ui/components/kestrel/selfhost-command";
import {
  cloudStatus,
  SELFHOST_DOCS_PATH,
  WEB_URL,
} from "@kestrelmq/ui/config/site";
import { isCloudMode } from "@/config/deployment";

export const SHOW_CLOUD_BETA = isCloudMode && cloudStatus === "beta";

export function CloudBetaCard() {
  if (!SHOW_CLOUD_BETA) return null;

  return (
    <aside
      aria-label="Managed Cloud rollout status"
      className="flex flex-col gap-2.5 rounded-[8px] border border-border bg-bg-elevated p-3.5"
    >
      <p className="font-sans text-[12.5px] leading-[1.55] text-text-secondary">
        <strong className="font-semibold text-text-primary">
          KestrelMQ Managed Cloud
        </strong>{" "}
        is in staged beta rollout while the cloud API is being provisioned, so
        sign-up and sign-in may be temporarily unavailable. You can run
        KestrelMQ locally right now:
      </p>
      <SelfhostCommand />
      <a
        href={`${WEB_URL}${SELFHOST_DOCS_PATH}`}
        className="w-fit font-sans text-[12.5px] font-medium text-accent-primary transition-colors hover:text-accent-primary-hover"
      >
        Self-Hosted docs &rarr;
      </a>
    </aside>
  );
}
