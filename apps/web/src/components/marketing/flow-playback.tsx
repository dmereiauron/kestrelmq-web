"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "@kestrelmq/ui/hooks/use-reduced-motion";

export function FlowPlayback(
  {
    children,
  }: {
    children: ReactNode;
  },
) {
  const reduce = useReducedMotion();
  const [running, setRunning] = useState(false);
  const [complete, setComplete] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current)
      clearTimeout(timer.current);
  }, []);

  function route() {
    if (reduce) {
      setComplete(true);
      return;
    }

    setComplete(false);
    setRunning(true);

    timer.current = setTimeout(() => {
      setRunning(false);
      setComplete(true);
    }, 1400);
  }

  return (
    <div
      className="rounded-xl border border-border bg-bg-card p-4 sm:p-6"
      data-flow-running={running && !reduce}>
      {children}
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={route}
          disabled={running && !reduce}
          className="rounded-lg border border-accent-primary/40 px-4 py-2 text-sm text-accent-primary outline-none hover:bg-state-warn-bg focus-visible:ring-2 focus-visible:ring-accent-primary disabled:opacity-60">Route sample event</button>
        <span role="status" aria-live="polite" className="text-xs text-text-secondary">{complete || reduce ? "Example route: persisted → queued → delivered to Echo Sink." : running ? "Routing example event…" : "Local illustration · no network requests"}</span>
      </div>
    </div>
  );
}
