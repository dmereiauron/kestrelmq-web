import Link from "next/link";
import { cloudStatus, SELFHOST_DOCS_PATH } from "@kestrelmq/ui/config/site";
import { cn } from "@kestrelmq/ui/lib/utils";

export function CloudBetaNotice({ className }: { className?: string }) {
  if (cloudStatus !== "beta") return null;
  return (
    <aside aria-label="Managed Cloud rollout status" className={cn("max-w-[680px] rounded-lg border border-border bg-bg-elevated/60 px-4 py-3 text-[13px] leading-relaxed text-text-secondary", className)}>
      <span className="font-medium text-accent-primary">Cloud is in limited beta.</span>{" "}
      Self-host the MIT engine today; managed provisioning is rolling out.{" "}
      <Link className="text-text-primary underline underline-offset-4" href={SELFHOST_DOCS_PATH}>Self-hosting guide</Link>
    </aside>
  );
}
