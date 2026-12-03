import Link from "next/link";
import { SelfhostCommand } from "@kestrelmq/ui/components/kestrel/selfhost-command";
import {
  cloudStatus,
  SELFHOST_DOCS_PATH,
  SELFHOST_SCRIPT,
  siteConfig,
} from "@kestrelmq/ui/config/site";
import { cn } from "@kestrelmq/ui/lib/utils";

const LINK_CLASS =
  "text-accent-primary transition-colors hover:text-accent-primary-hover";

export function CloudBetaNotice({ className }: { className?: string }) {
  if (cloudStatus !== "beta") return null;

  return (
    <aside
      aria-label="Managed Cloud rollout status"
      className={cn(
        "flex w-full max-w-[680px] flex-col gap-2.5 rounded-[10px] border border-border bg-bg-elevated/80 p-4",
        className
      )}
    >
      <span className="inline-flex w-fit items-center gap-2 font-mono text-[10.5px] tracking-[0.06em] text-text-muted uppercase">
        <span
          aria-hidden="true"
          className="size-1.5 rounded-full bg-accent-primary"
        />
        Cloud beta · provisioning
      </span>
      <p className="font-sans text-[13px] leading-[1.6] text-text-secondary">
        Managed Cloud is currently in limited beta rollout while we complete
        infrastructure provisioning. The MIT Core engine is live today — run
        KestrelMQ locally or on your own server in 5 minutes via{" "}
        <code className="font-mono text-[12px] text-text-primary">
          {SELFHOST_SCRIPT}
        </code>
        .
      </p>
      <SelfhostCommand />
      <div className="flex flex-wrap gap-x-4 gap-y-1 font-sans text-[12.5px] font-medium">
        <Link href={SELFHOST_DOCS_PATH} className={LINK_CLASS}>
          Self-Hosted Quickstart &rarr;
        </Link>
        <a
          href={siteConfig.coreRepoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={LINK_CLASS}
        >
          GitHub ↗
        </a>
      </div>
    </aside>
  );
}
