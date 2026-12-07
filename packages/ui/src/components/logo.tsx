import Link from "next/link";
import { cn } from "../lib/utils";
import { KestrelMark } from "./mark";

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
      <KestrelMark
        aria-hidden="true"
        className={cn("shrink-0", size === "default" ? "size-7" : "size-[26px]")}
      />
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
