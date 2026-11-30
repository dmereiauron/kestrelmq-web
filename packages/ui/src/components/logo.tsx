import Link from "next/link";
import { cn } from "../lib/utils";

export interface KestrelLogoProps {
  href?: string;
  crumb?: string;
  size?: "default" | "sm";
  className?: string;
  onClick?: () => void;
}

export function KestrelLogo({
  href = "/",
  crumb,
  size = "default",
  className,
  onClick,
}: KestrelLogoProps) {
  const isExternal = /^https?:\/\//i.test(href);
  const sharedClassName = cn(
    "group/logo inline-flex items-center gap-2.5 rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-ring",
    className
  );

  const content = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-[8.4px] border border-border bg-bg-elevated transition-colors group-hover/logo:border-accent-primary/40",
          size === "default" ? "size-7" : "size-[26px]"
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className={cn(
            "text-accent-primary",
            size === "default" ? "size-3.5" : "size-[13px]"
          )}
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2l10 10-10 10-10-10z m0 5l5 5-5 5-5-5z"
          />
        </svg>
      </span>
      <span
        className={cn(
          "font-sans font-semibold tracking-[-0.02em] text-text-primary",
          size === "default" ? "text-[16.5px]" : "text-[15px]"
        )}
      >
        KestrelMQ
      </span>
      {crumb && (
        <span className="font-sans text-[13px] font-normal text-text-muted">
          / {crumb}
        </span>
      )}
    </>
  );

  if (isExternal) {
    return (
      <a href={href} onClick={onClick} className={sharedClassName}>
        {content}
      </a>
    );
  }

  return (
    <Link href={href} onClick={onClick} className={sharedClassName}>
      {content}
    </Link>
  );
}
