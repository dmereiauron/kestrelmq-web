import Link from "next/link";
import { cloudStatus, SELFHOST_DOCS_PATH, SELFHOST_SCRIPT } from "@kestrelmq/ui/config/site";
import { cn } from "@kestrelmq/ui/lib/utils";

export function CloudBetaNotice({ className }: { className?: string }) {
  if (cloudStatus !== "beta") return null;
  return (
    <aside aria-label="Managed Cloud rollout status" className={cn("border-l-2 border-accent-primary/50 pl-3 text-xs leading-6 text-text-muted", className)}>
      <span className="text-text-secondary">Managed Cloud is temporarily unavailable.</span>{" "}
      Infrastructure is being provisioned. <Link href={SELFHOST_DOCS_PATH} className="text-text-secondary underline">Self-host in 5 minutes</Link> with <code>{SELFHOST_SCRIPT}</code>, or explore the demo.
    </aside>
  );
}
