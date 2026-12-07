import { cloudStatus } from "@kestrelmq/ui/config/site";
import { cn } from "@kestrelmq/ui/lib/utils";

export function CloudBetaNotice({ className }: { className?: string }) {
  if (cloudStatus !== "beta") return null;
  return (
    <aside aria-label="Managed Cloud rollout status" className={cn("border-l-2 border-accent-primary/50 pl-3 text-xs leading-6 text-text-muted", className)}>
      <span className="text-text-secondary">Cloud is in limited beta.</span>{" "}
      Managed provisioning is rolling out. Explore the demo or request access below.
    </aside>
  );
}
