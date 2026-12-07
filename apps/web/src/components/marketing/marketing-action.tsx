import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@kestrelmq/ui/lib/utils";

export function MarketingAction({
  href,
  children,
  variant = "text",
  className,
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "text";
  className?: string;
}) {
  const external = /^(https?:\/\/|mailto:)/.test(href);
  const Icon = external ? ArrowUpRight : ArrowRight;
  const styles = cn(
    "group inline-flex shrink-0 items-center justify-center gap-2 rounded-lg text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base",
    variant === "primary" && "min-h-11 bg-accent-primary px-5 text-[#09090B] hover:bg-[#FBBF24]",
    variant === "secondary" && "min-h-11 border border-border bg-bg-elevated/60 px-5 text-text-primary hover:border-text-muted/50 hover:bg-bg-hover",
    variant === "text" && "justify-start py-1 text-text-secondary hover:text-accent-primary",
    className,
  );
  const content = <>{children}<Icon aria-hidden="true" className="size-3.5 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5" /></>;
  return external ? <a href={href} className={styles}>{content}</a> : <Link href={href} className={styles}>{content}</Link>;
}
