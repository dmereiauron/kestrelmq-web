"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";

type Phase = "idle" | "loading" | "done";

const SAFETY_TIMEOUT_MS = 10_000;

/**
 * Slim top progress bar. Starts on in-app link clicks / history navigation and
 * completes once the pathname or search params change.
 */
export function RouteProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;
  const [phase, setPhase] = React.useState<Phase>("idle");
  const currentKey = React.useRef(routeKey);
  const timers = React.useRef<number[]>([]);

  const clearTimers = React.useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);

  const finish = React.useCallback(() => {
    clearTimers();
    setPhase("done");
    timers.current.push(window.setTimeout(() => setPhase("idle"), 260));
  }, [clearTimers]);

  React.useEffect(() => {
    if (currentKey.current !== routeKey) {
      currentKey.current = routeKey;
      finish();
    }
  }, [routeKey, finish]);

  React.useEffect(() => {
    const start = () => {
      clearTimers();
      setPhase("loading");
      timers.current.push(window.setTimeout(finish, SAFETY_TIMEOUT_MS));
    };

    const onClick = (event: MouseEvent) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const anchor = (event.target as Element | null)?.closest?.("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) {
        return;
      }
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      ) {
        return;
      }
      start();
    };

    // Capture phase + no defaultPrevented check: next/link prevents default and handles the click itself.
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", start);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", start);
      clearTimers();
    };
  }, [clearTimers, finish]);

  return (
    <div
      aria-hidden="true"
      data-phase={phase}
      className="kmq-route-progress pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5"
    >
      <div className="kmq-route-progress-bar h-full bg-accent-primary shadow-[0_0_8px_var(--color-accent-primary)]" />
    </div>
  );
}
